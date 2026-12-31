"""Offline tests for jobscan (synthetic pages, no network). Run: python3 test_jobscan.py"""
from datetime import datetime, timedelta, timezone
from jobscan import HERE, load_keywords, matches, relevant, ndt_org_listing, ndt_org_detail, adzuna_job, merge, decode

KW = load_keywords(HERE / "keywords.txt")
EXCLUDE = ["software", "medical", "radiologic"]


def test_keyword_list():
    assert len(KW) >= 100 and len({k.lower() for k, _ in KW}) == len(KW)


def test_word_boundaries():
    assert "UT technician" in matches("Senior UT Technician", KW)
    assert "NDT Level III" in matches("NDT Level III (ASNT)", KW)
    assert "NDT Level II" not in matches("NDT Level III", KW)
    assert matches("Scout Leader, Kindergarten", KW) == []


def test_relevance():
    assert relevant("NDT Technician", "", KW, EXCLUDE)
    assert relevant("Field Inspector", "non-destructive testing of welds", KW, EXCLUDE)
    assert not relevant("Software Engineer in Test", "NDT tooling", KW, EXCLUDE)
    assert not relevant("Radiologic Technologist", "digital radiography inspection", KW, EXCLUDE)
    assert not relevant("Warehouse Associate", "NDT Ltd is hiring", KW, EXCLUDE)


def test_ndt_org():
    page = '<a href="jobs.asp?ObjectID=1">CWI Inspector</a><a href="https://www.ndt.org:443/jobs.asp?ObjectID=2"><b>UT Tech</b></a><a href="jobs.asp">All</a>'
    assert ndt_org_listing(page) == {"1": "CWI Inspector", "2": "UT Tech"}
    d = ndt_org_detail('<div class="ndt-job-headline"><span itemprop="headline">CWI Inspector</span></div><table>'
                       "<tr><td>Posted:</td> <td>12/30/2026 7:03:32 PM</td></tr>"
                       "<tr><td>Company:</td><td>Acme</td></tr><tr><td>State:</td><td>KY Kentucky</td></tr>"
                       "<tr><td>Country:</td><td>United States</td></tr></table>")
    assert d == {"title": "CWI Inspector", "company": "Acme", "location": "Kentucky", "country": "United States", "posted": "12/30/2026"}, d


def test_ndt_org_non_posting():
    # The menu's "Jobs" link points at the board itself, which has no posting headline.
    assert ndt_org_detail('<a href="jobs.asp?ObjectID=4018">Jobs</a><p>Posted: 12/28/2026</p>')["title"] == ""


def test_ndt_org_headline_and_blank_field():
    d = ndt_org_detail('<span itemprop="headline">&#128680;Level III in North Carolina</span><p>Company:</p><p>State:</p><p>NC North Carolina</p>')
    assert d["title"] == "\U0001F6A8Level III in North Carolina" and d["company"] == "" and d["location"] == "North Carolina", d


def test_decode():
    assert decode(b"nearly\xa02,100", None) == "nearly\xa02,100"
    assert decode("Qu\u00e9bec".encode(), None) == "Qu\u00e9bec"


def test_adzuna():
    r = {"id": 9, "title": "<strong>NDT</strong> Inspector", "redirect_url": "https://www.adzuna.com/x", "created": "2026-12-30T01:00:00Z",
         "company": {"display_name": "Acme"}, "location": {"display_name": "Houston"}, "description": "secret text hr@acme.com"}
    j = adzuna_job(r, "United States", KW, EXCLUDE)
    assert j["title"] == "NDT Inspector" and j["posted"] == "2026-12-30"
    assert "hr@acme.com" not in str(j)
    assert adzuna_job({**r, "redirect_url": "javascript:alert(1)"}, "US", KW, EXCLUDE) is None


def test_merge():
    now = datetime(2027, 1, 10, tzinfo=timezone.utc)
    job = lambda i, **k: {"id": i, "source": "adzuna", "title": i, "company": "c", "location": "l", **k}
    old = [job("stale", first_seen="2026-12-01", last_seen=(now - timedelta(days=8)).isoformat()),
           job("kept", first_seen="2027-01-01", last_seen=(now - timedelta(days=2)).isoformat())]
    out = merge(old, [job("kept"), job("new"), job("dup", title="new")], {"adzuna": 7}, now)
    assert {j["id"] for j in out} <= {"kept", "new", "dup"} and len(out) == 2
    assert next(j for j in out if j["id"] == "kept")["first_seen"] == "2027-01-01"


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("PASS", n)
