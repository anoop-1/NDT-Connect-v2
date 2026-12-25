import json
import os
import sys
from pathlib import Path

os.environ.update(
    AWS_DEFAULT_REGION="us-east-2", AWS_ACCESS_KEY_ID="x", AWS_SECRET_ACCESS_KEY="x",
    TABLE="t", CONFIG_SET="outreach", CONTACT_LIST="list", TOPIC="ndtc", DAILY_CAP="20", PER_RUN="5",
)
ROOT = Path(__file__).parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "src")]

import boto3
import pytest
from botocore.exceptions import ClientError
from moto import mock_aws

import cli
import core
import events
import sender

CID = "us-providers"


class FakeSES:
    def __init__(self):
        self.sent, self.opted_out, self.error = [], set(), None

    def get_contact(self, ContactListName, EmailAddress):
        if EmailAddress in self.opted_out:
            return {"TopicPreferences": [{"TopicName": "ndtc", "SubscriptionStatus": "OPT_OUT"}]}
        raise ClientError({"Error": {"Code": "NotFoundException"}}, "GetContact")

    def send_email(self, **kw):
        if self.error:
            raise ClientError({"Error": {"Code": self.error}}, "SendEmail")
        self.sent.append(kw)
        return {"MessageId": str(len(self.sent))}


@pytest.fixture
def env(monkeypatch):
    with mock_aws():
        boto3.client("dynamodb").create_table(
            TableName="t", BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[{"AttributeName": n, "AttributeType": "S"} for n in ("pk", "sk")],
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
        )
        os.environ["ALERT_TOPIC"] = boto3.client("sns").create_topic(Name="a")["TopicArn"]
        ses, real = FakeSES(), boto3.client
        monkeypatch.setattr(sender.boto3, "client", lambda name, *a, **k: ses if name == "sesv2" else real(name, *a, **k))
        yield core.table(), ses


def add(tbl, tmp_path, count, start=True):
    path = tmp_path / "p.csv"
    path.write_text("email,company,state\n" + "".join(f"info@c{i}.com,Co {i},Texas\n" for i in range(count)))
    cli.load(tbl, CID, path, True, mail_check=lambda d: True)
    if start:
        cli.resume(tbl, CID, count)


def contact(tbl, i):
    return tbl.get_item(Key={"pk": f"CAMPAIGN#{CID}", "sk": f"CONTACT#info@c{i}.com"})["Item"]


def ses_event(kind, email, **detail):
    body = {"eventType": kind, "mail": {"tags": {"campaign": [CID]}, "destination": [email]}, **detail}
    events.handler({"Records": [{"Sns": {"Message": json.dumps(body)}}]}, None)


def bounce(email, kind="Permanent", sub="General"):
    ses_event("Bounce", email, bounce={"bounceType": kind, "bounceSubType": sub, "bouncedRecipients": [{"emailAddress": email}]})


def test_nothing_is_sent_until_resumed(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 3, start=False)
    sender.handler({}, None)
    assert ses.sent == []
    with pytest.raises(SystemExit):
        cli.resume(tbl, CID, 2)
    assert core.get_meta(tbl, CID)["status"] == "paused"


def test_one_email_then_follow_up_after_a_week_then_finished(env, tmp_path, monkeypatch):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    sender.handler({}, None)
    sender.handler({}, None)
    assert len(ses.sent) == 1
    base = core.now()
    monkeypatch.setattr(core, "now", lambda: base + core.timedelta(days=7))
    sender.handler({}, None)
    assert len(ses.sent) == 1
    monkeypatch.setattr(core, "now", lambda: base + core.timedelta(days=9))
    sender.handler({}, None)
    sender.handler({}, None)
    assert len(ses.sent) == 2
    assert contact(tbl, 0)["status"] == "finished"


def test_every_email_has_unsubscribe_address_and_tracking(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    sender.handler({}, None)
    message = ses.sent[0]
    for part in ("Text", "Html"):
        data = message["Content"]["Simple"]["Body"][part]["Data"]
        assert data.count(core.UNSUBSCRIBE) == 1 and "3 Greenway Plaza" in data and "[[" not in data
    assert message["ConfigurationSetName"] == "outreach"
    assert message["ListManagementOptions"] == {"ContactListName": "list", "TopicName": "ndtc"}


def test_daily_cap_covers_all_runs(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 30)
    for _ in range(8):
        sender.handler({}, None)
    assert len(ses.sent) == 20


def test_opted_out_and_suppressed_people_are_skipped(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 3)
    ses.opted_out.add("info@c0.com")
    cli.stop(tbl, "INFO@c1.com")
    sender.handler({}, None)
    assert [m["Destination"]["ToAddresses"] for m in ses.sent] == [["info@c2.com"]]


def test_bounce_stops_person_once_and_third_bounce_pauses(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 6)
    sender.handler({}, None)
    bounce("info@c0.com", kind="Transient")
    assert contact(tbl, 0)["status"] == "active"
    for _ in range(3):
        bounce("info@c0.com")
    assert core.get_meta(tbl, CID)["bounced"] == 1 and core.is_suppressed(tbl, "info@c0.com")
    bounce("info@c1.com")
    assert core.get_meta(tbl, CID)["status"] == "running"
    bounce("info@c2.com")
    assert core.get_meta(tbl, CID)["status"] == "paused"
    sender.handler({}, None)
    assert len(ses.sent) == 5


def test_opt_out_bounce_is_not_a_bad_address(env, tmp_path):
    tbl, _ = env
    add(tbl, tmp_path, 1)
    bounce("info@c0.com", sub="UnsubscribedRecipient")
    assert contact(tbl, 0)["status"] == "unsubscribed"
    assert core.get_meta(tbl, CID)["bounced"] == 0


def test_complaint_pauses(env, tmp_path):
    tbl, _ = env
    add(tbl, tmp_path, 2)
    sender.handler({}, None)
    ses_event("Complaint", "info@c0.com", complaint={"complainedRecipients": [{"emailAddress": "info@c0.com"}]})
    assert core.get_meta(tbl, CID)["status"] == "paused"


def test_unsubscribe_click_stops_follow_up(env, tmp_path):
    tbl, _ = env
    add(tbl, tmp_path, 1)
    ses_event("Subscription", "info@c0.com", subscription={
        "newTopicPreferences": {"unsubscribeAll": False, "topicSubscriptionStatus": [{"topicName": "ndtc", "subscriptionStatus": "OptOut"}]}})
    assert contact(tbl, 0)["status"] == "unsubscribed"


def test_ses_refusal_pauses_and_keeps_the_person(env, tmp_path):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    ses.error = "SendingPausedException"
    sender.handler({}, None)
    assert core.get_meta(tbl, CID)["status"] == "paused" and contact(tbl, 0)["status"] == "active"
    assert tbl.get_item(Key=sender.day_key())["Item"]["sent"] == 0


def test_rates_match_what_aws_was_promised():
    assert core.pause_reason({"sent": 1000, "bounced": 20}) is None
    assert core.pause_reason({"sent": 1000, "bounced": 21})
    assert core.pause_reason({"sent": 1000, "complained": 1})
    assert core.pause_reason({"sent": 2000, "complained": 1}) is None


def test_list_check_leaves_out_bad_rows():
    rows = [
        {"email": "Info@Good.com", "company": "Good", "state": "Texas"},
        {"email": "info@good.com", "company": "Good", "state": "Texas"},
        {"email": "hr.general@big.com", "company": "Big", "state": "Texas"},
        {"email": "a@nostate.com", "company": "X", "state": ""},
        {"email": "a@dead.com", "company": "Dead", "state": "Texas"},
        {"email": "nonsense", "company": "N", "state": "Texas"},
    ]
    good, bad = cli.check_rows(core.load_campaign(CID), rows, lambda e: False, lambda d: d != "dead.com")
    assert [g["email"] for g in good] == ["info@good.com"] and len(bad) == 5


@pytest.mark.parametrize("campaign_id", core.campaign_ids())
def test_campaign_files_follow_the_rules(campaign_id):
    campaign = core.load_campaign(campaign_id)
    assert campaign["id"] == campaign_id
    for step in range(len(campaign["steps"])):
        subject, text, body = core.render(campaign, step, {f: "Value" for f in campaign["required"]})
        assert "](" not in text + body
