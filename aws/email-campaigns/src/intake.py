"""Daily Lambda: bring in new leads and stop people who replied. Runs before the first send of the day.

Sources, each independent of the others:
  1. CSV files in s3://$LEADS_BUCKET/new/<campaign>/   moved to done/ afterwards
  2. The CRM (Odoo), read only, if the parameter $CRM_PARAMETER exists
  3. The reply mailbox, read only, if the parameter $REPLIES_PARAMETER exists
"""
import collections
import csv
import datetime
import email.utils
import imaplib
import io
import json
import os
import re
import xmlrpc.client

import boto3
from botocore.exceptions import ClientError

import core
import leads

PROVIDER = re.compile(r"\b(ndt|nde|ndi|inspection|testing|weld\w*|non-?destructive|integrity|radiograph\w*|ultrasonic)\b", re.I)
CRM_CAMPAIGN = "providers"
CRM_PAGE = 200


def handler(event, context):
    tbl, result, failed = core.table(), {}, []
    for name, source in (("files", from_files), ("crm", from_crm), ("replies", stop_replies)):
        try:
            result[name] = source(tbl)
        except Exception as error:  # one broken source must not block the others
            # The message can hold an address or a login, so only the type is logged.
            print(f"{name} failed: {type(error).__name__}")
            failed.append(name)
    print(json.dumps(result))
    if failed:
        raise RuntimeError("Lead intake failed for: " + ", ".join(failed))  # raises the alarm
    return result


def add(tbl, campaign_id, rows):
    good, rejected = leads.check_rows(core.load_campaign(campaign_id), rows, lambda e: leads.known(tbl, e))
    leads.store(tbl, campaign_id, good)
    return {"added": len(good), "left_out": dict(collections.Counter(reason for _, reason in rejected))}


def from_files(tbl):
    s3, bucket, result = boto3.client("s3"), os.environ["LEADS_BUCKET"], {}
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket, Prefix="new/"):
        for item in page.get("Contents", []):
            key = item["Key"]
            campaign_id = key.split("/")[1]
            if not key.endswith(".csv") or campaign_id not in core.campaign_ids():
                continue
            text = s3.get_object(Bucket=bucket, Key=key)["Body"].read().decode("utf-8-sig")
            result[key] = add(tbl, campaign_id, csv.DictReader(io.StringIO(text)))
            done = f"done/{core.iso(core.now())}-{campaign_id}-{key.rsplit('/', 1)[-1]}"
            s3.copy_object(Bucket=bucket, Key=done, CopySource={"Bucket": bucket, "Key": key})
            s3.delete_object(Bucket=bucket, Key=key)
    return result


def secret(variable):
    try:
        found = boto3.client("ssm").get_parameter(Name=os.environ[variable], WithDecryption=True)
    except ClientError as error:
        if error.response["Error"]["Code"] == "ParameterNotFound":
            return None
        raise
    return json.loads(found["Parameter"]["Value"])


def crm_reader(login):
    """Return read(model, domain, fields, offset). Only Odoo's search_read is ever called."""
    base = login["url"].rstrip("/")
    if not base.startswith("https://"):
        raise ValueError("The CRM address must use https")
    uid = xmlrpc.client.ServerProxy(f"{base}/xmlrpc/2/common").authenticate(login["db"], login["user"], login["key"], {})
    if not uid:
        raise PermissionError("The CRM refused the login")
    models = xmlrpc.client.ServerProxy(f"{base}/xmlrpc/2/object", allow_none=True)

    def read(model, domain, fields, offset):
        return models.execute_kw(
            login["db"], uid, login["key"], model, "search_read", [domain],
            {"fields": fields, "offset": offset, "limit": CRM_PAGE, "order": "write_date, id"},
        )

    return read


def from_crm(tbl, reader=crm_reader):
    login = secret("CRM_PARAMETER")
    if not login:
        return "not connected"
    read, key = reader(login), {"pk": "INTAKE#crm", "sk": "STATE"}
    since = tbl.get_item(Key=key).get("Item", {}).get("since", "2000-01-01 00:00:00")
    started = core.now().strftime("%Y-%m-%d %H:%M:%S")
    tags = {}
    while page := read("res.partner.category", [], ["name"], len(tags)):
        tags.update({t["id"]: t["name"] for t in page})

    # People in a live deal with Atlantis NDT are left alone.
    in_deal, seen = set(), 0
    while page := read("crm.lead", [["type", "=", "opportunity"], ["email_from", "!=", False]], ["email_from"], seen):
        seen += len(page)
        in_deal.update(core.normalise(email.utils.parseaddr(lead["email_from"])[1]) for lead in page)

    fields = ["email", "name", "commercial_company_name", "is_company", "state_id", "country_id", "category_id",
              "industry_id", "is_blacklisted"]
    domain = [["email", "!=", False], ["write_date", ">=", since]]
    rows, skipped, offset = [], collections.Counter(), 0
    while page := read("res.partner", domain, fields, offset):
        offset += len(page)
        for partner in page:
            row = crm_row(partner, tags)
            if partner.get("is_blacklisted"):
                skipped["opted out in the CRM"] += 1
            elif core.normalise(row["email"]) in in_deal:
                skipped["in a deal in the CRM"] += 1
            elif not PROVIDER.search(f"{row['company']} {row['tags']} {row['sector']}"):
                skipped["not an inspection company"] += 1
            else:
                rows.append(row)
    result = add(tbl, CRM_CAMPAIGN, rows)
    result["left_out"].update(skipped)
    tbl.put_item(Item={**key, "since": started})
    return result


def crm_row(partner, tags):
    def label(field):
        return partner[field][1] if partner.get(field) else ""

    country = label("country_id")
    state = re.sub(r"\s*\([A-Z]{2}\)$", "", label("state_id"))
    return {
        "email": partner["email"],
        "company": partner.get("commercial_company_name") or (partner["name"] if partner.get("is_company") else ""),
        "area": state or country,
        "country": country,
        "sector": label("industry_id"),
        "tags": ", ".join(tags.get(t, "") for t in partner.get("category_id", [])),
        "source": "CRM",
    }


def stop_replies(tbl, connect=imaplib.IMAP4_SSL):
    """Anyone who wrote to the reply address in the last week gets no more follow-ups."""
    login = secret("REPLIES_PARAMETER")
    if not login:
        return "not connected"
    since = (core.now() - datetime.timedelta(days=7)).strftime("%d-%b-%Y")
    box, stopped = connect(login["host"], timeout=30), 0
    try:
        box.login(login["user"], login["password"])
        box.select("INBOX", readonly=True)
        _, found = box.search(None, "SINCE", since)
        for number in found[0].split():
            _, data = box.fetch(number, "(BODY.PEEK[HEADER.FIELDS (FROM)])")
            sender = core.normalise(email.utils.parseaddr(data[0][1].decode("utf-8", "replace").partition(":")[2])[1])
            if sender:
                stopped += any([core.set_contact_status(tbl, c, sender, "replied", unless=core.CLOSED)
                                for c in core.campaign_ids()])
    finally:
        box.logout()
    return {"stopped": stopped}
