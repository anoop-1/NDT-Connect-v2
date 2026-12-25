#!/usr/bin/env python3
"""Manage NDT-Connect email campaigns. Run it from AWS CloudShell after deploy.sh.

  cli.py preview us-providers                        print the emails
  cli.py test us-providers --to me@example.com       send every step to one address
  cli.py load us-providers people.csv [--apply]      check a list, then store it
  cli.py status                                      counts for every campaign
  cli.py resume us-providers --confirm-people 60     start sending
  cli.py pause us-providers                          stop sending
  cli.py stop someone@example.com                    never email this person again
"""
import argparse
import collections
import csv
import functools
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))
import boto3

import core

STACK = os.environ.get("STACK", "ndt-email-campaigns")
# Shared inboxes that never reach someone who can act on the email.
WRONG_INBOX = {"hr", "careers", "jobs", "payables", "accounting", "billing", "noreply", "no-reply", "privacy"}
SAMPLE = {"company": "Example Inspection Co", "state": "Texas", "first_name": "Sam"}


def connect():
    outputs = boto3.client("cloudformation").describe_stacks(StackName=STACK)["Stacks"][0]["Outputs"]
    values = {o["OutputKey"]: o["OutputValue"] for o in outputs}
    os.environ.update(
        TABLE=values["Table"], CONFIG_SET=values["ConfigSet"],
        CONTACT_LIST=values["ContactList"], TOPIC=values["Topic"],
    )
    return core.table()


def accepts_mail(domain):
    """True if the domain publishes a mail server. Only the domain leaves this machine."""
    url = "https://dns.google/resolve?" + urllib.parse.urlencode({"name": domain, "type": "MX"})
    with urllib.request.urlopen(url, timeout=10) as response:
        answers = json.load(response).get("Answer", [])
    return any(a["type"] == 15 and a["data"].split()[-1] != "." for a in answers)


def check_rows(campaign, rows, already_known, mail_check):
    """Split rows into people to email and (email, reason) rejects."""
    good, rejected, seen, domain_ok = [], [], set(), functools.cache(mail_check)
    for row in rows:
        row = {k.strip(): (v or "").strip() for k, v in row.items() if k}
        email = core.normalise(row.pop("email", ""))
        if not email:
            rejected.append(("(blank or invalid)", "not a valid address"))
            continue
        local, domain = email.split("@")
        missing = [f for f in campaign["required"] if not row.get(f)]
        if email in seen:
            reason = "listed twice"
        elif local.split(".")[0] in WRONG_INBOX:
            reason = "HR, billing or no-reply inbox"
        elif missing:
            reason = "missing " + ", ".join(missing)
        elif already_known(email):
            reason = "opted out, bounced or already in a campaign"
        elif not domain_ok(domain):
            reason = "domain does not accept email"
        else:
            reason = None
        seen.add(email)
        if reason:
            rejected.append((email, reason))
        else:
            good.append({"email": email, **{f: row[f] for f in campaign["required"]}})
    return good, rejected


def load(tbl, campaign_id, path, apply, mail_check=accepts_mail):
    campaign = core.load_campaign(campaign_id)

    def known(email):
        return core.is_suppressed(tbl, email) or any(
            "Item" in tbl.get_item(Key={"pk": f"CAMPAIGN#{c}", "sk": f"CONTACT#{email}"})
            for c in core.campaign_ids()
        )

    with open(path, newline="", encoding="utf-8-sig") as handle:
        good, rejected = check_rows(campaign, csv.DictReader(handle), known, mail_check)
    print(f"{len(good)} people can be emailed, {len(rejected)} left out")
    for email, reason in rejected:
        print(f"  left out: {email} ({reason})")
    if not apply:
        print("Nothing stored. Add --apply to store them.")
        return good
    for person in good:
        email = person.pop("email")
        tbl.put_item(
            Item={
                "pk": f"CAMPAIGN#{campaign_id}", "sk": f"CONTACT#{email}", "status": "active",
                "step": 0, "next_due": core.iso(core.now()), "added": core.iso(core.now()), **person,
            },
            ConditionExpression="attribute_not_exists(pk)",
        )
    print("Stored. The campaign stays paused until you run resume.")
    return good


def resume(tbl, campaign_id, confirm_people):
    core.load_campaign(campaign_id)
    waiting = sum(c["status"] == "active" for c in core.contacts(tbl, campaign_id))
    if waiting != confirm_people:
        sys.exit(f"{waiting} people are waiting. Run again with --confirm-people {waiting} to start sending to them.")
    tbl.update_item(
        Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": "META"},
        UpdateExpression="SET #s = :r, sent = :z, bounced = :z, complained = :z, status_at = :t REMOVE pause_reason",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={":r": "running", ":z": 0, ":t": core.iso(core.now())},
    )
    print(f"{campaign_id} is running. {waiting} people are waiting.")


def status(tbl):
    for campaign_id in core.campaign_ids():
        meta = core.get_meta(tbl, campaign_id)
        counts = collections.Counter(c["status"] for c in core.contacts(tbl, campaign_id))
        print(f"{campaign_id}: {meta['status']} {meta.get('pause_reason', '')}")
        print("  people: " + (", ".join(f"{k} {v}" for k, v in sorted(counts.items())) or "none"))
        totals = {k: int(meta.get(f"total_{k}", 0)) for k in ("sent", "bounced", "complained")}
        print("  emails: " + ", ".join(f"{k} {v}" for k, v in totals.items()))


def stop(tbl, raw):
    email = core.normalise(raw)
    if not email:
        sys.exit("That is not a valid address.")
    core.suppress(tbl, email, "stopped by hand")
    for campaign_id in core.campaign_ids():
        core.set_contact_status(tbl, campaign_id, email, "stopped", unless=("bounced", "complained"))
    print(f"{email} will not be emailed again.")


def send_test(campaign_id, to):
    campaign, ses = core.load_campaign(campaign_id), boto3.client("sesv2")
    for step in range(len(campaign["steps"])):
        subject, text, body = core.render(campaign, step, SAMPLE)
        ses.send_email(
            FromEmailAddress=campaign["from"], ReplyToAddresses=[campaign["reply_to"]],
            Destination={"ToAddresses": [to]},
            Content={"Simple": {"Subject": {"Data": "[Test] " + subject},
                                "Body": {"Text": {"Data": text}, "Html": {"Data": body}}}},
            ConfigurationSetName=os.environ["CONFIG_SET"],
            ListManagementOptions={"ContactListName": os.environ["CONTACT_LIST"], "TopicName": os.environ["TOPIC"]},
        )
    print(f"Sent {len(campaign['steps'])} test emails to {to}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("preview", "test", "load", "resume", "pause"):
        command = commands.add_parser(name)
        command.add_argument("campaign", choices=core.campaign_ids())
        if name == "test":
            command.add_argument("--to", required=True)
        if name == "load":
            command.add_argument("csv")
            command.add_argument("--apply", action="store_true")
        if name == "resume":
            command.add_argument("--confirm-people", type=int, default=-1)
    commands.add_parser("status")
    commands.add_parser("stop").add_argument("email")
    args = parser.parse_args()

    if args.command == "preview":
        campaign = core.load_campaign(args.campaign)
        for step in range(len(campaign["steps"])):
            subject, text, _ = core.render(campaign, step, SAMPLE)
            print(f"=== Email {step + 1}, day {campaign['steps'][step]['wait_days']}\nSubject: {subject}\n\n{text}")
        return
    tbl = connect()
    if args.command == "test":
        send_test(args.campaign, args.to)
    elif args.command == "load":
        load(tbl, args.campaign, args.csv, args.apply)
    elif args.command == "resume":
        resume(tbl, args.campaign, args.confirm_people)
    elif args.command == "pause":
        tbl.update_item(
            Key={"pk": f"CAMPAIGN#{args.campaign}", "sk": "META"},
            UpdateExpression="SET #s = :p, pause_reason = :r",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={":p": "paused", ":r": "paused by hand"},
        )
        print(f"{args.campaign} is paused.")
    elif args.command == "status":
        status(tbl)
    elif args.command == "stop":
        stop(tbl, args.email)


if __name__ == "__main__":
    main()
