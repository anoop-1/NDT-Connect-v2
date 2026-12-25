"""Shared logic for the NDT-Connect campaign system. All state is in one DynamoDB table.

pk                   sk               item
CAMPAIGN#<id>        META             status, counters since the last resume
CAMPAIGN#<id>        CONTACT#<email>  status, step, next_due, merge fields
SUPPRESS#<email>     SUPPRESS         never email again, any campaign
DAY#<yyyy-mm-dd>     GLOBAL           emails sent that day, all campaigns
LAST#<email>         LAST             when this person was last emailed, any campaign
INTAKE#crm           STATE            how far the CRM has been read
SIGNUP#<token>       SIGNUP           form filled in, address not confirmed yet
ASKED#<email>        ASKED            a confirmation email was sent in the last day
"""
import hashlib
import html
import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

CAMPAIGN_DIR = Path(__file__).parent / "campaigns"
EMAIL_RE = re.compile(r"^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)+$")

LINK_RE = re.compile(r"\[([^\[\]]+)\]\((https://[^)\s]+)\)")

# The owner's rules of 2026-12-25: one email per person in any 10 days, at most 3 follow-ups.
MIN_GAP_DAYS = 10
MAX_FOLLOWUPS = 3
# Limits promised to AWS when production access was requested.
MAX_BOUNCE_RATE = 0.02
MAX_COMPLAINT_RATE = 0.0008
# Below this many sends a rate means little, so a few bounces are tolerated.
SMALL_SAMPLE = 100
SMALL_SAMPLE_BOUNCES = 2

UNSUBSCRIBE = "{{amazonSESUnsubscribeUrl}}"  # replaced by SES
FOOTER = (
    "NDT-Connect is operated by Atlantis Engineering Consultants LLC (Atlantis NDT), "
    "3 Greenway Plaza #1320, Houston, TX 77046, USA."
)


# Statuses that end a person's sequence for good.
CLOSED = ("bounced", "complained", "unsubscribed", "stopped", "replied")


def table():
    return boto3.resource("dynamodb").Table(os.environ["TABLE"])


def now():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def normalise(email):
    email = (email or "").strip().lower()
    return email if EMAIL_RE.match(email) else None


def load_campaign(campaign_id):
    campaign = json.loads((CAMPAIGN_DIR / f"{campaign_id}.json").read_text(encoding="utf-8"))
    steps = campaign["steps"]
    if len(steps) - 1 > MAX_FOLLOWUPS:
        raise ValueError(f"{campaign_id}: at most {MAX_FOLLOWUPS} follow-ups are allowed")
    if any(s["wait_days"] < MIN_GAP_DAYS for s in steps[1:]):
        raise ValueError(f"{campaign_id}: follow-ups must be at least {MIN_GAP_DAYS} days apart")
    return campaign


def fingerprint(campaign_id):
    """Changes whenever the emails change, so approval covers exactly the approved text."""
    return hashlib.sha256((CAMPAIGN_DIR / f"{campaign_id}.json").read_bytes() + FOOTER.encode()).hexdigest()


def campaign_ids():
    return sorted(p.stem for p in CAMPAIGN_DIR.glob("*.json"))


def render(campaign, step_index, contact):
    """Return (subject, text, html). Raises KeyError if a merge field is missing."""
    step = campaign["steps"][step_index]
    fields = {k: v for k, v in contact.items() if isinstance(v, str)}

    def fill(template):
        def value(match):
            found = fields.get(match.group(1), "").strip()
            if not found:
                raise KeyError(match.group(1))
            return re.sub(r"\s+", " ", found)

        return re.sub(r"\[\[(\w+)\]\]", value, template)

    paragraphs = [fill(p) for p in step["body"]]
    why = contact.get("why") or campaign["why_you_get_this"]
    plain = [LINK_RE.sub(r"\1: \2", p) for p in paragraphs]
    text = "\n\n".join(plain + ["--", why, f"Unsubscribe: {UNSUBSCRIBE}", FOOTER]) + "\n"

    def block(paragraph):
        escaped = html.escape(paragraph)
        linked = LINK_RE.sub(r'<a href="\2">\1</a>', escaped)
        return '<p style="margin:0 0 16px">' + linked.replace("\n", "<br>") + "</p>"

    body = (
        '<div style="font:15px/1.5 Arial,sans-serif;color:#1e293b;max-width:600px">'
        + "".join(block(p) for p in paragraphs)
        + '<div style="border-top:1px solid #cbd5e1;padding-top:12px;font-size:12px;color:#64748b">'
        + f'{html.escape(why)}<br><a href="{UNSUBSCRIBE}">Unsubscribe</a><br>{html.escape(FOOTER)}</div></div>'
    )
    return fill(step["subject"]), text, body


def get_meta(tbl, campaign_id):
    return tbl.get_item(
        Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": "META"}, ConsistentRead=True
    ).get("Item", {"status": "paused"})


def contacts(tbl, campaign_id):
    query = {
        "KeyConditionExpression": Key("pk").eq(f"CAMPAIGN#{campaign_id}") & Key("sk").begins_with("CONTACT#"),
        "ConsistentRead": True,
    }
    while True:
        page = tbl.query(**query)
        yield from page["Items"]
        if "LastEvaluatedKey" not in page:
            return
        query["ExclusiveStartKey"] = page["LastEvaluatedKey"]


def is_suppressed(tbl, email):
    key = {"pk": f"SUPPRESS#{email}", "sk": "SUPPRESS"}
    return "Item" in tbl.get_item(Key=key, ConsistentRead=True)


def suppress(tbl, email, reason):
    tbl.put_item(Item={"pk": f"SUPPRESS#{email}", "sk": "SUPPRESS", "reason": reason, "at": iso(now())})


def reserve_person(tbl, email):
    """Record that this person is being emailed now. Returns (allowed, previous time or None)."""
    key = {"pk": f"LAST#{email}", "sk": "LAST"}
    try:
        old = tbl.update_item(
            Key=key,
            UpdateExpression="SET last_sent = :now",
            ConditionExpression="attribute_not_exists(last_sent) OR last_sent <= :limit",
            ExpressionAttributeValues={":now": iso(now()), ":limit": due_after(-MIN_GAP_DAYS)},
            ReturnValues="UPDATED_OLD",
        )
        return True, old.get("Attributes", {}).get("last_sent")
    except ClientError as error:
        if error.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        return False, tbl.get_item(Key=key, ConsistentRead=True)["Item"]["last_sent"]


def release_person(tbl, email, previous):
    """Undo reserve_person after an email that was not sent."""
    key = {"pk": f"LAST#{email}", "sk": "LAST"}
    if previous:
        tbl.put_item(Item={**key, "last_sent": previous})
    else:
        tbl.delete_item(Key=key)


def set_contact_status(tbl, campaign_id, email, status, unless=()):
    """Set a contact's status. Returns False if it is unknown or already in `unless`."""
    names, values = {"#s": "status"}, {":s": status, ":t": iso(now())}
    condition = "attribute_exists(pk)"
    for i, blocked in enumerate(unless):
        values[f":u{i}"] = blocked
        condition += f" AND #s <> :u{i}"
    try:
        tbl.update_item(
            Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": f"CONTACT#{email}"},
            UpdateExpression="SET #s = :s, status_at = :t",
            ConditionExpression=condition,
            ExpressionAttributeNames=names,
            ExpressionAttributeValues=values,
        )
        return True
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise


def add_count(tbl, campaign_id, counter, amount=1):
    tbl.update_item(
        Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": "META"},
        UpdateExpression="ADD #c :n, #t :n",
        ExpressionAttributeNames={"#c": counter, "#t": f"total_{counter}"},
        ExpressionAttributeValues={":n": amount},
    )


def pause_reason(meta):
    """Why this campaign must stop, or None. Counters run from the last resume."""
    sent, bounced, complained = (int(meta.get(k, 0)) for k in ("sent", "bounced", "complained"))
    if complained and complained > sent * MAX_COMPLAINT_RATE:
        return f"{complained} spam complaint(s) from {sent} emails"
    if sent < SMALL_SAMPLE:
        too_many = bounced > SMALL_SAMPLE_BOUNCES
    else:
        too_many = bounced > sent * MAX_BOUNCE_RATE
    return f"{bounced} bounces from {sent} emails" if too_many else None


def pause(tbl, campaign_id, reason):
    """Pause a running campaign and send one alert."""
    try:
        tbl.update_item(
            Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": "META"},
            UpdateExpression="SET #s = :p, pause_reason = :r, status_at = :t",
            ConditionExpression="#s = :running",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={":p": "paused", ":running": "running", ":r": reason, ":t": iso(now())},
        )
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return
        raise
    boto3.client("sns").publish(
        TopicArn=os.environ["ALERT_TOPIC"],
        Subject=f"Email campaign paused: {campaign_id}"[:100],
        Message=f"The campaign '{campaign_id}' was paused automatically: {reason}. "
        "Nothing more will be sent until someone resumes it.",
    )


def due_after(days):
    return iso(now() + timedelta(days=days))


def after(stamp, days):
    return iso(datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ") + timedelta(days=days))
