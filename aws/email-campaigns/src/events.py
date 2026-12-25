"""SNS Lambda: apply bounces, complaints and unsubscribes reported by Amazon SES."""
import json

import core


def handler(event, context):
    tbl = core.table()
    for record in event["Records"]:
        try:
            message = json.loads(record["Sns"]["Message"])
        except ValueError:
            print("Ignored a notification that is not JSON")
            continue
        apply(tbl, message)


def apply(tbl, message):
    kind = message.get("eventType") or message.get("notificationType")
    mail = message.get("mail", {})
    campaign_id = (mail.get("tags", {}).get("campaign") or [None])[0]

    if kind == "Bounce":
        bounce = message["bounce"]
        if bounce.get("bounceType") != "Permanent":
            return
        recipients = [r["emailAddress"] for r in bounce["bouncedRecipients"]]
        # SES reports a message to someone who opted out as a bounce. That is not a bad address.
        if "unsubscribe" in bounce.get("bounceSubType", "").lower():
            record(tbl, campaign_id, recipients, "unsubscribed", None)
        else:
            record(tbl, campaign_id, recipients, "bounced", "bounced")
    elif kind == "Complaint":
        recipients = [r["emailAddress"] for r in message["complaint"]["complainedRecipients"]]
        record(tbl, campaign_id, recipients, "complained", "complained")
    elif kind == "Subscription":
        preferences = message.get("subscription", {}).get("newTopicPreferences", {})
        topics = preferences.get("topicSubscriptionStatus", [])
        if preferences.get("unsubscribeAll") or any(
            t.get("subscriptionStatus", "").lower().replace("_", "") == "optout" for t in topics
        ):
            # Opt-outs are per topic and SES holds them, so only this campaign's contact is stopped.
            for email in filter(None, map(address, mail.get("destination", []))):
                if campaign_id:
                    core.set_contact_status(tbl, campaign_id, email, "unsubscribed", unless=("bounced", "complained"))


def address(raw):
    return core.normalise(raw.rsplit("<", 1)[-1].rstrip("> "))


def record(tbl, campaign_id, recipients, status, counter):
    for email in filter(None, map(address, recipients)):
        core.suppress(tbl, email, status)
        if not campaign_id:
            continue
        # SNS can deliver the same event twice, so count it only when the status changes.
        changed = core.set_contact_status(tbl, campaign_id, email, status, unless=(status,))
        if changed and counter:
            core.add_count(tbl, campaign_id, counter)
    if campaign_id and counter:
        reason = core.pause_reason(core.get_meta(tbl, campaign_id))
        if reason:
            core.pause(tbl, campaign_id, reason)
