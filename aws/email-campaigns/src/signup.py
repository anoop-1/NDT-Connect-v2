"""Public Lambda function URL behind the sign-up form on the NDT-Connect free tools.

POST /          the form (JSON). Emails a confirmation link; nobody joins a campaign yet.
GET  /confirm   a page with a button, so that mail scanners opening the link confirm nothing.
POST /confirm   the button. Adds the company to the providers campaign, with consent recorded.
"""
import base64
import html
import json
import os
import re
import secrets
import time
import urllib.parse

import boto3
from botocore.exceptions import ClientError

import core
import leads

CAMPAIGN = "providers"
SENDER = "NDT-Connect <hello@ndt-connect.com>"
VALID_DAYS = 7
DAILY_CONFIRMATIONS = 50  # a cap on what an abuser could make us send
WHY = "You are receiving this because you asked for NDT-Connect emails with the form on our free tools and confirmed your address."
SENT = "Check your inbox and click the link to confirm. If nothing arrives, the address may already be on our list."


class Refused(Exception):
    """A message that is safe to show to the visitor."""


def handler(event, context):
    method, path = event["requestContext"]["http"]["method"], event.get("rawPath", "/")
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8", "replace")
    if path == "/confirm":
        if method == "POST":
            token = urllib.parse.parse_qs(raw).get("token", [""])[0]
            return confirm(core.table(), token)
        return confirm_page((event.get("queryStringParameters") or {}).get("token", ""))
    if method != "POST":
        return reply(404, {"message": "Not found"})
    try:
        sign_up(core.table(), json.loads(raw), f"https://{event['requestContext']['domainName']}")
    except Refused as refusal:
        return reply(422, {"message": str(refusal)})
    except (ValueError, AttributeError):
        return reply(400, {"message": "Please check the form and try again."})
    return reply(200, {"message": SENT})


def reply(status, body):
    return {"statusCode": status, "headers": {"content-type": "application/json"}, "body": json.dumps(body)}


def page(status, title, body):
    return {
        "statusCode": status,
        "headers": {
            "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer",
            "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'",
        },
        "body": '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        f'<meta name="robots" content="noindex"><title>{title}</title>'
        '<body style="font:16px/1.5 Arial,sans-serif;color:#1e293b;max-width:480px;margin:15vh auto;padding:0 20px">'
        f'<h1 style="font-size:24px">{title}</h1>{body}<p><a href="https://ndt-connect.com">Back to NDT-Connect</a></p></body></html>',
    }


def text_field(form, name):
    value = re.sub(r"\s+", " ", str(form.get(name, ""))).strip()
    # These words end up in emails, so links and markup are not accepted.
    if not 2 <= len(value) <= 80 or re.search(r"[<>\[\]{}@]|://|www\.", value):
        raise Refused(f"Please enter a valid {name}.")
    return value


def sign_up(tbl, form, base):
    if form.get("website"):  # hidden from people, filled in by bots
        return
    if form.get("consent") is not True:
        raise Refused("Please tick the box to agree to receive the emails.")
    person = {
        "email": core.normalise(str(form.get("email", ""))) or "",
        "company": text_field(form, "company"),
        "area": text_field({"state or country": form.get("area", "")}, "state or country"),
        "consent": "yes",
    }
    campaign = core.load_campaign(CAMPAIGN)
    _, rejected = leads.check_rows(campaign, [person], lambda e: False)
    if rejected:
        reason = rejected[0][1]
        if reason == "maritime":
            raise Refused("These emails are for inspection companies outside the maritime sector.")
        raise Refused("Please use a working company email address.")
    if leads.known(tbl, person["email"]):
        return  # the visitor sees the same answer, so nobody can test who is on the list

    now = int(time.time())
    if not once_a_day(tbl, person["email"], now) or not under_daily_cap(tbl, now):
        return
    token = secrets.token_urlsafe(32)
    tool = re.sub(r"[^a-z0-9-]", "", str(form.get("tool", "")))[:60]
    tbl.put_item(Item={
        "pk": f"SIGNUP#{token}", "sk": "SIGNUP", "expires": now + VALID_DAYS * 86400, "tool": tool, **person,
    })
    link = f"{base}/confirm?token={token}"
    boto3.client("sesv2").send_email(
        FromEmailAddress=SENDER,
        ReplyToAddresses=["info@ndt-connect.com"],
        Destination={"ToAddresses": [person["email"]]},
        Content={"Simple": {
            "Subject": {"Data": "Confirm your email for NDT-Connect", "Charset": "UTF-8"},
            "Body": {
                "Text": {"Data": f"{INTRO}\n\nConfirm: {link}\n\n{IGNORE}\n\n{core.FOOTER}\n", "Charset": "UTF-8"},
                "Html": {"Data": f'<div style="font:15px/1.5 Arial,sans-serif;color:#1e293b;max-width:600px"><p>{INTRO}</p>'
                         f'<p><a href="{html.escape(link)}">Confirm my email address</a></p><p>{IGNORE}</p>'
                         f'<p style="font-size:12px;color:#64748b">{html.escape(core.FOOTER)}</p></div>', "Charset": "UTF-8"},
            },
        }},
        ConfigurationSetName=os.environ["CONFIG_SET"],
    )


INTRO = ("Someone used the form on NDT-Connect to ask for emails about free tools for inspection companies. "
         "If it was you, confirm your address. You will get up to four emails, at least 10 days apart.")
IGNORE = f"If it was not you, ignore this email and you will not hear from us. The link works for {VALID_DAYS} days."


def guarded(tbl, **update):
    try:
        tbl.update_item(**update)
        return True
    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise


def once_a_day(tbl, email, now):
    return guarded(
        tbl, Key={"pk": f"ASKED#{email}", "sk": "ASKED"},
        UpdateExpression="SET expires = :e",
        ConditionExpression="attribute_not_exists(pk) OR expires < :now",
        ExpressionAttributeValues={":e": now + 86400, ":now": now},
    )


def under_daily_cap(tbl, now):
    return guarded(
        tbl, Key={"pk": f"DAY#{core.iso(core.now())[:10]}", "sk": "SIGNUPS"},
        UpdateExpression="SET expires = :e ADD sent :one",
        ConditionExpression="attribute_not_exists(sent) OR sent < :cap",
        ExpressionAttributeValues={":e": now + 3 * 86400, ":one": 1, ":cap": DAILY_CONFIRMATIONS},
    )


def confirm_page(token):
    if not re.fullmatch(r"[\w-]{20,100}", token):
        return page(400, "This link is not valid", "<p>Please use the form again to get a new one.</p>")
    return page(200, "Confirm your email", (
        "<p>You will get up to four emails about free tools for inspection companies, at least 10 days apart. "
        "Every email has an unsubscribe link.</p>"
        f'<form method="post" action="/confirm"><input type="hidden" name="token" value="{token}">'
        '<button style="font:inherit;padding:10px 18px;border:0;border-radius:8px;background:#1d4ed8;color:#fff">'
        "Confirm</button></form>"))


def confirm(tbl, token):
    key = {"pk": f"SIGNUP#{token}", "sk": "SIGNUP"}
    found = tbl.get_item(Key=key, ConsistentRead=True).get("Item") if token else None
    if not found or found["expires"] < time.time():
        return page(400, "This link has expired", "<p>Please use the form again to get a new one.</p>")
    if not leads.known(tbl, found["email"]):
        leads.store(tbl, CAMPAIGN, [{
            **{k: found[k] for k in ("email", "company", "area", "consent")}, "why": WHY,
            "source": "sign-up form", "source_url": f"https://ndt-connect.com/tools/{found['tool']}",
            "source_date": core.iso(core.now()),
        }])
    # The record stays until it expires, so a second click shows the same page.
    return page(200, "You are on the list", "<p>Thank you. Your email address is confirmed.</p>")
