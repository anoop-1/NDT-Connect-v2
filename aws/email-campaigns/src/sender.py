"""Scheduled Lambda: send a few due emails for each running campaign through Amazon SES."""
import os

import boto3
from botocore.exceptions import ClientError

import core

RETRYABLE = {"TooManyRequestsException", "ThrottlingException", "LimitExceededException"}
STOP_EVERYTHING = {
    "AccountSuspendedException",
    "SendingPausedException",
    "MailFromDomainNotVerifiedException",
    "AccessDeniedException",
    "NotFoundException",
}


def handler(event, context):
    tbl, ses = core.table(), boto3.client("sesv2")
    result = {}
    for campaign_id in core.campaign_ids():
        meta = core.get_meta(tbl, campaign_id)
        if meta["status"] != "running":
            continue
        reason = core.pause_reason(meta)
        if meta.get("approved") != core.fingerprint(campaign_id):
            reason = "the emails changed after they were approved"
        if reason:
            core.pause(tbl, campaign_id, reason)
            continue
        result[campaign_id] = run_campaign(tbl, ses, core.load_campaign(campaign_id))
    print(result)
    return result


def run_campaign(tbl, ses, campaign):
    today = core.iso(core.now())
    due = [c for c in core.contacts(tbl, campaign["id"]) if c["status"] == "active" and c["next_due"] <= today]
    # Follow-ups first, so people already contacted keep to their schedule.
    due.sort(key=lambda c: (-int(c["step"]), c["next_due"], c["sk"]))
    sent = 0
    for contact in due:
        if sent >= int(os.environ["PER_RUN"]):
            break
        email = contact["sk"].removeprefix("CONTACT#")
        if core.is_suppressed(tbl, email) or opted_out(ses, campaign, email):
            core.set_contact_status(tbl, campaign["id"], email, "unsubscribed", unless=core.CLOSED)
            continue
        if not reserve_daily_slot(tbl):
            break
        outcome = send_one(tbl, ses, campaign, contact, email)
        if outcome == "sent":
            sent += 1
        else:
            release_daily_slot(tbl)
            if outcome == "stop":
                break
    return sent


def opted_out(ses, campaign, email):
    try:
        contact = ses.get_contact(ContactListName=os.environ["CONTACT_LIST"], EmailAddress=email)
    except ClientError as error:
        if error.response["Error"]["Code"] == "NotFoundException":
            return False  # SES adds the contact on the first send
        raise
    if contact.get("UnsubscribeAll"):
        return True
    preferences = contact.get("TopicPreferences", [])
    return any(
        p["TopicName"] == os.environ["TOPIC"] and p["SubscriptionStatus"] == "OPT_OUT" for p in preferences
    )


def day_key():
    return {"pk": f"DAY#{core.iso(core.now())[:10]}", "sk": "GLOBAL"}


def reserve_daily_slot(tbl):
    try:
        tbl.update_item(
            Key=day_key(),
            UpdateExpression="ADD sent :one",
            ConditionExpression="attribute_not_exists(sent) OR sent < :cap",
            ExpressionAttributeValues={":one": 1, ":cap": int(os.environ["DAILY_CAP"])},
        )
        return True
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise


def release_daily_slot(tbl):
    tbl.update_item(
        Key=day_key(), UpdateExpression="ADD sent :minus", ExpressionAttributeValues={":minus": -1}
    )


def send_one(tbl, ses, campaign, contact, email):
    step = int(contact["step"])
    key = {"pk": contact["pk"], "sk": contact["sk"]}
    allowed, previous = core.reserve_person(tbl, email)
    if not allowed:
        # Emailed less than 10 days ago by another campaign: wait until the gap has passed.
        tbl.update_item(
            Key=key,
            UpdateExpression="SET next_due = :d",
            ExpressionAttributeValues={":d": core.after(previous, core.MIN_GAP_DAYS)},
        )
        return "skipped"
    outcome = "failed"
    try:
        outcome = deliver(tbl, ses, campaign, contact, email, step, key)
        return outcome
    finally:
        if outcome in ("skipped", "stop"):
            core.release_person(tbl, email, previous)


def deliver(tbl, ses, campaign, contact, email, step, key):
    try:
        subject, text, body = core.render(campaign, step, contact)
    except KeyError as missing:
        print(f"{campaign['id']}: a contact has no value for {missing}")
        core.set_contact_status(tbl, campaign["id"], email, "error")
        return "skipped"

    # Claim the step before sending. If the function dies in between, this person
    # gets one email too few instead of the same email twice.
    try:
        tbl.update_item(
            Key=key,
            UpdateExpression="SET #s = :sending, status_at = :t",
            ConditionExpression="#s = :active AND step = :step",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={
                ":sending": "sending", ":active": "active", ":step": step, ":t": core.iso(core.now()),
            },
        )
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return "skipped"
        raise

    try:
        response = ses.send_email(
            FromEmailAddress=campaign["from"],
            ReplyToAddresses=[campaign["reply_to"]],
            Destination={"ToAddresses": [email]},
            Content={
                "Simple": {
                    "Subject": {"Data": subject, "Charset": "UTF-8"},
                    "Body": {
                        "Text": {"Data": text, "Charset": "UTF-8"},
                        "Html": {"Data": body, "Charset": "UTF-8"},
                    },
                }
            },
            ConfigurationSetName=os.environ["CONFIG_SET"],
            ListManagementOptions={"ContactListName": os.environ["CONTACT_LIST"], "TopicName": os.environ["TOPIC"]},
            EmailTags=[{"Name": "campaign", "Value": campaign["id"]}, {"Name": "step", "Value": str(step)}],
        )
    except ClientError as error:
        code = error.response["Error"]["Code"]
        if code in RETRYABLE or code in STOP_EVERYTHING:
            core.set_contact_status(tbl, campaign["id"], email, "active", unless=core.CLOSED)
            if code in STOP_EVERYTHING:
                core.pause(tbl, campaign["id"], f"Amazon SES refused to send ({code})")
            return "stop"
        print(f"{campaign['id']}: SES rejected one message ({code})")
        core.set_contact_status(tbl, campaign["id"], email, "error")
        return "skipped"

    core.add_count(tbl, campaign["id"], "sent")
    more = step + 1 < len(campaign["steps"])
    values = {
        ":sending": "sending",
        ":s": "active" if more else "finished",
        ":n": step + 1,
        ":d": core.due_after(campaign["steps"][step + 1]["wait_days"]) if more else "-",
        ":t": core.iso(core.now()),
        ":m": response["MessageId"],
    }
    try:
        tbl.update_item(
            Key=key,
            UpdateExpression="SET #s = :s, step = :n, next_due = :d, last_sent = :t, status_at = :t, message_id = :m",
            ConditionExpression="#s = :sending",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues=values,
        )
    except ClientError as error:
        # A bounce or complaint already arrived for this message. Keep that status.
        if error.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
    return "sent"
