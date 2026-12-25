#!/usr/bin/env python3
"""Manage NDT-Connect email campaigns. Run it from AWS CloudShell after deploy.sh.

  cli.py preview providers                        print the emails
  cli.py test providers --to me@example.com       send every step to one address
  cli.py load providers people.csv [--apply] [--start 2026-12-28]   check a list, then store it
  cli.py status                                      counts for every campaign
  cli.py resume providers --confirm-people 60        approve the emails, start sending
  cli.py pause providers                          stop sending
  cli.py stop someone@example.com                    never email this person again
"""
import argparse
import collections
import csv
import datetime as dt
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))
import boto3

import core
import leads

STACK = os.environ.get("STACK", "ndt-email-campaigns")
SAMPLE = {"company": "Example Inspection Co", "area": "Texas", "first_name": "Sam"}


def connect():
    outputs = boto3.client("cloudformation").describe_stacks(StackName=STACK)["Stacks"][0]["Outputs"]
    values = {o["OutputKey"]: o["OutputValue"] for o in outputs}
    os.environ.update(
        TABLE=values["Table"], CONFIG_SET=values["ConfigSet"],
        CONTACT_LIST=values["ContactList"], TOPIC=values["Topic"],
    )
    return core.table()


def start_time(raw):
    return core.iso(dt.datetime.strptime(raw, "%Y-%m-%d").replace(tzinfo=dt.timezone.utc))


def load(tbl, campaign_id, path, apply, mail_check=leads.accepts_mail, start=None):
    with open(path, newline="", encoding="utf-8-sig") as handle:
        good, rejected = leads.check_rows(
            core.load_campaign(campaign_id), csv.DictReader(handle), lambda e: leads.known(tbl, e), mail_check
        )
    print(f"{len(good)} people can be emailed, {len(rejected)} left out")
    for email, reason in rejected:
        print(f"  left out: {email} ({reason})")
    if not apply:
        print("Nothing stored. Add --apply to store them.")
        return good
    leads.store(tbl, campaign_id, good, start)
    print("Stored. A paused campaign stays paused. A running one starts emailing them.")
    return good


def resume(tbl, campaign_id, confirm_people):
    core.load_campaign(campaign_id)
    waiting = sum(c["status"] == "active" for c in core.contacts(tbl, campaign_id))
    if waiting != confirm_people:
        sys.exit(f"{waiting} people are waiting. Run again with --confirm-people {waiting} to start sending to them.")
    tbl.update_item(
        Key={"pk": f"CAMPAIGN#{campaign_id}", "sk": "META"},
        UpdateExpression="SET #s = :r, approved = :a, sent = :z, bounced = :z, complained = :z, status_at = :t REMOVE pause_reason",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={":r": "running", ":a": core.fingerprint(campaign_id), ":z": 0, ":t": core.iso(core.now())},
    )
    print(f"{campaign_id} is running. {waiting} people are waiting, and new leads join as the daily intake finds them.")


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
            command.add_argument("--start", type=start_time, help="date of the first email, YYYY-MM-DD")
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
        load(tbl, args.campaign, args.csv, args.apply, start=args.start)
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
