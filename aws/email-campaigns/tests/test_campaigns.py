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
import intake
import leads
import sender
import signup

CID = "providers"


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
    path.write_text("email,company,area,country\n" + "".join(f"info@c{i}.com,Co {i},Texas,US\n" for i in range(count)))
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


def test_three_follow_ups_ten_days_apart_then_finished(env, tmp_path, monkeypatch):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    base, days = core.now(), []
    for day in range(60):
        monkeypatch.setattr(core, "now", lambda: base + core.timedelta(days=day))
        before = len(ses.sent)
        sender.handler({}, None)
        sender.handler({}, None)
        days += [day] * (len(ses.sent) - before)
    assert days == [0, 10, 20, 30]
    assert contact(tbl, 0)["status"] == "finished"


def test_ten_day_gap_holds_across_campaigns(env, tmp_path, monkeypatch):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    base = core.now()
    tbl.put_item(Item={"pk": "LAST#info@c0.com", "sk": "LAST", "last_sent": core.due_after(-4)})
    sender.handler({}, None)
    assert ses.sent == [] and contact(tbl, 0)["status"] == "active"
    assert tbl.get_item(Key=sender.day_key())["Item"]["sent"] == 0
    monkeypatch.setattr(core, "now", lambda: base + core.timedelta(days=6, minutes=1))
    sender.handler({}, None)
    assert len(ses.sent) == 1


def test_changed_emails_need_a_new_approval(env, tmp_path, monkeypatch):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    monkeypatch.setattr(core, "fingerprint", lambda c: "different")
    sender.handler({}, None)
    assert ses.sent == [] and "approved" in core.get_meta(tbl, CID)["pause_reason"]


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


def lead(email, **extra):
    return {"email": email, "company": "Good Inspection", "area": "Texas", "country": "United States", **extra}


@pytest.mark.parametrize("row,reason", [
    (lead("Jo@good.com"), None),
    (lead("hr.general@big.com"), "HR"),
    (lead("a@noarea.com", area=""), "missing"),
    (lead("a@dead.com"), "does not accept"),
    (lead("nonsense"), "not a valid"),
    (lead("info@x.com", company="Gulf Marine Inspection"), "maritime"),
    (lead("info@x.com", tags="Shipyard"), "maritime"),
    (lead("info@pv.com", company="Pressure Vessel Inspection Co"), None),
    (lead("info@x.com", tags="Mega Scrape Mar 2026"), "scraped"),
    (lead("info@x.com", country=""), "no country"),
    (lead("info@x.de", country="Germany"), "needs consent"),
    (lead("info@x.de", country="Germany", consent="yes"), None),
    (lead("info@x.co.uk", country="UK"), None),
    (lead("jane.doe@x.co.uk", country="UK"), "named person"),
    (lead("info@x.ca", country="Canada"), "no record"),
    (lead("info@x.ca", country="Canada", source_url="https://x.ca/contact", source_date="2026-12-25"), None),
])
def test_lead_rules(row, reason):
    good, bad = leads.check_rows(core.load_campaign(CID), [row], lambda e: False, lambda d: d != "dead.com")
    assert (bool(good) and not bad) if reason is None else reason in bad[0][1]


def test_new_leads_join_a_running_campaign_from_files_and_crm(env, tmp_path, monkeypatch):
    tbl, ses = env
    monkeypatch.setattr(leads.check_rows, "__defaults__", (lambda d: True,))
    add(tbl, tmp_path, 0)
    s3, ssm = boto3.client("s3"), boto3.client("ssm")
    s3.create_bucket(Bucket="leads-test", CreateBucketConfiguration={"LocationConstraint": "us-east-2"})
    monkeypatch.setenv("LEADS_BUCKET", "leads-test")
    monkeypatch.setenv("CRM_PARAMETER", "/crm")
    monkeypatch.setenv("REPLIES_PARAMETER", "/replies")
    s3.put_object(Bucket="leads-test", Key="new/providers/a.csv", Body="email,company,area,country\ninfo@file.com,File NDT,Texas,US\n")
    assert intake.handler({}, None)["crm"] == "not connected"
    assert [o["Key"].split("/")[0] for o in s3.list_objects_v2(Bucket="leads-test")["Contents"]] == ["done"]

    ssm.put_parameter(Name="/crm", Type="SecureString", Value='{"url": "x"}')
    people = [
        {"email": "info@crm.com", "name": "CRM Inspection", "is_company": True, "commercial_company_name": "CRM Inspection",
         "state_id": [1, "Texas (US)"], "country_id": [1, "United States"], "category_id": [], "industry_id": False},
        {"email": "info@sea.com", "name": "Sea Inspection", "is_company": True, "commercial_company_name": "Sea Inspection",
         "state_id": False, "country_id": [1, "United States"], "category_id": [7], "industry_id": False},
        {"email": "info@deal.com", "name": "Deal NDT", "is_company": True, "commercial_company_name": "Deal NDT",
         "state_id": False, "country_id": [1, "United States"], "category_id": [], "industry_id": False},
        {"email": "info@bakery.com", "name": "Bakery", "is_company": True, "commercial_company_name": "Bakery",
         "state_id": False, "country_id": [1, "United States"], "category_id": [], "industry_id": False},
    ]
    data = {"res.partner.category": [{"id": 7, "name": "Maritime"}], "res.partner": people,
            "crm.lead": [{"email_from": "Deal <info@deal.com>"}]}
    result = intake.from_crm(tbl, reader=lambda login: lambda model, domain, fields, offset: data[model][offset:])
    assert result == {"added": 1, "left_out": {"maritime": 1, "not an inspection company": 1, "in a deal in the CRM": 1}}
    sender.handler({}, None)
    assert sorted(m["Destination"]["ToAddresses"][0] for m in ses.sent) == ["info@crm.com", "info@file.com"]


def test_a_reply_stops_the_follow_ups(env, tmp_path, monkeypatch):
    tbl, ses = env
    add(tbl, tmp_path, 1)
    sender.handler({}, None)
    monkeypatch.setenv("REPLIES_PARAMETER", "/replies")
    boto3.client("ssm").put_parameter(
        Name="/replies", Type="SecureString", Value='{"host": "h", "user": "u", "password": "p"}')

    class Box:
        def __init__(self, host, timeout): pass
        def login(self, user, password): pass
        def select(self, name, readonly): assert readonly
        def search(self, *a): return "OK", [b"1"]
        def fetch(self, *a): return "OK", [(b"1", b"From: Co <INFO@c0.com>\r\n\r\n"), b")"]
        def logout(self): pass

    assert intake.stop_replies(tbl, connect=Box) == {"stopped": 1}
    assert contact(tbl, 0)["status"] == "replied"


FORM = {"email": "Jo@acme.de", "company": "Acme Inspection", "area": "Germany", "consent": True, "tool": "ndt-job-quote-builder"}


def call(method, path, body="", query=None):
    return signup.handler({
        "requestContext": {"http": {"method": method}, "domainName": "x.on.aws"}, "rawPath": path,
        "body": body if isinstance(body, str) else json.dumps(body), "queryStringParameters": query,
    }, None)


def test_sign_up_joins_only_after_the_button_is_clicked(env, tmp_path, monkeypatch):
    tbl, ses = env
    monkeypatch.setattr(leads.check_rows, "__defaults__", (lambda d: True,))
    add(tbl, tmp_path, 0)
    assert call("POST", "/", FORM)["statusCode"] == 200
    assert call("POST", "/", FORM)["statusCode"] == 200  # asked twice, emailed once
    assert len(ses.sent) == 1 and ses.sent[0]["Destination"]["ToAddresses"] == ["jo@acme.de"]
    text = ses.sent[0]["Content"]["Simple"]["Body"]["Text"]["Data"]
    token = text.split("token=")[1].split()[0]
    assert token in call("GET", "/confirm", query={"token": token})["body"]
    sender.handler({}, None)
    assert len(ses.sent) == 1
    for _ in range(2):
        assert "on the list" in call("POST", "/confirm", "token=" + token)["body"]
    sender.handler({}, None)
    assert len(ses.sent) == 2
    assert signup.WHY in ses.sent[1]["Content"]["Simple"]["Body"]["Text"]["Data"]
    assert "not valid" in call("GET", "/confirm", query={"token": '"><script>'})["body"]
    assert call("POST", "/confirm", "token=unknown")["statusCode"] == 400


@pytest.mark.parametrize("change,status", [
    ({"consent": False}, 422), ({"email": "x"}, 422), ({"company": "Win http://bad.com"}, 422),
    ({"company": "Gulf Shipyard"}, 422), ({"area": ""}, 422), ({"website": "bot"}, 200),
])
def test_bad_sign_ups_send_nothing(env, monkeypatch, change, status):
    _, ses = env
    monkeypatch.setattr(leads.check_rows, "__defaults__", (lambda d: True,))
    assert call("POST", "/", {**FORM, **change})["statusCode"] == status
    assert ses.sent == []


def test_confirmation_emails_are_capped(env, monkeypatch):
    _, ses = env
    monkeypatch.setattr(leads.check_rows, "__defaults__", (lambda d: True,))
    monkeypatch.setattr(signup, "DAILY_CONFIRMATIONS", 2)
    for i in range(4):
        call("POST", "/", {**FORM, "email": f"a{i}@acme.de"})
    assert len(ses.sent) == 2
    assert call("POST", "/", "[]")["statusCode"] == 400


@pytest.mark.parametrize("campaign_id", core.campaign_ids())
def test_campaign_files_follow_the_rules(campaign_id):
    campaign = core.load_campaign(campaign_id)
    assert campaign["id"] == campaign_id
    for step in range(len(campaign["steps"])):
        subject, text, body = core.render(campaign, step, {f: "Value" for f in campaign["required"]})
        assert "](" not in text + body


def test_load_with_a_start_date_holds_the_first_email(env, tmp_path):
    tbl, ses = env
    path = tmp_path / "p.csv"
    path.write_text("email,company,area,country\ninfo@c0.com,Co 0,Texas,US\n")
    cli.load(tbl, CID, path, True, mail_check=lambda d: True, start=cli.start_time("2999-01-01"))
    cli.resume(tbl, CID, 1)
    sender.handler({}, None)
    assert ses.sent == []
