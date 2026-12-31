"""Decide which leads may be emailed, and store them. Used by the daily intake and by cli.py."""
import functools
import json
import re
import urllib.parse
import urllib.request

import core

# Shared inboxes that never reach someone who can act on the email.
WRONG_INBOX = {"hr", "careers", "jobs", "payables", "accounting", "billing", "noreply", "no-reply", "privacy"}
GENERIC_INBOX = {
    "info", "sales", "contact", "office", "admin", "enquiries", "enquiry", "inquiries", "inquiry", "quotes",
    "service", "services", "ndt", "inspection", "hello", "marketing", "business", "mail", "support", "operations",
}
MARITIME = re.compile(
    r"\b(maritime|marine|ships?|shipping|shipyards?|shipbuild\w*|ship ?repair\w*|vessel (owner|operator|manage)\w*|"
    r"dry ?docks?|naval|navy|tankers?|tugs?|towage|ferr(y|ies)|cruise|ports? (authority|operator)|"
    r"classification society|subsea|hull)\b",
    re.I,
)
SCRAPED = re.compile(r"scrap(e|ed|ing)|purchased|bought list|rented", re.I)

# Where a first business email without prior consent is allowed, checked 2026-12-25.
# "any": every business address. "generic": company inboxes such as info@ only, never a named person.
# "published": the lead must also record the page and date the address was published on (Canada, CASL).
# Everything else is held, not emailed. Add a country here only after checking its law.
# Singapore's bulk rules start at 100 a day or 1,000 a month: check them before raising DailyCap.
COUNTRIES = {
    "US": "any", "GB": "generic", "CA": "published", "IN": "generic", "SG": "generic", "HK": "generic",
    "MY": "generic", "MX": "generic", "KW": "generic",
}
NAMES = {
    "united states": "US", "usa": "US", "united states of america": "US", "united kingdom": "GB", "uk": "GB",
    "canada": "CA", "india": "IN", "singapore": "SG", "hong kong": "HK", "malaysia": "MY", "mexico": "MX",
    "kuwait": "KW",
}


def country_code(raw):
    raw = (raw or "").strip()
    return NAMES.get(raw.lower(), raw.upper())


@functools.cache
def accepts_mail(domain):
    """True if the domain publishes a mail server. Only the domain leaves this system."""
    url = "https://dns.google/resolve?" + urllib.parse.urlencode({"name": domain, "type": "MX"})
    with urllib.request.urlopen(url, timeout=10) as response:
        answers = json.load(response).get("Answer", [])
    return any(a["type"] == 15 and a["data"].split()[-1] != "." for a in answers)


def hold_reason(row, email):
    """Why the law or our own rules keep this lead out, or None."""
    described = " ".join(row.get(k, "") for k in ("company", "sector", "tags"))
    if SCRAPED.search(row.get("tags", "") + " " + row.get("source", "")):
        return "scraped or bought list"
    if MARITIME.search(described):
        return "maritime"
    if row.get("consent", "").lower() in ("yes", "true"):
        return None  # they contacted us or signed up
    country = country_code(row.get("country"))
    if not country:
        return "no country"
    rule = COUNTRIES.get(country)
    if not rule:
        return f"{country} needs consent first, or has not been checked"
    generic = re.split(r"[._\-+]", email.split("@")[0])[0] in GENERIC_INBOX
    if rule == "generic" and not generic:
        return f"{country}: named person, not a company inbox"
    if rule == "published" and not (row.get("source_url") and row.get("source_date")):
        return f"{country}: no record of where the address was published"
    return None


def check_rows(campaign, rows, already_known, mail_check=accepts_mail):
    """Split rows into people to email and (email, reason) rejects."""
    good, rejected, seen = [], [], set()
    for row in rows:
        row = {k.strip().lower(): str(v or "").strip() for k, v in row.items() if k}
        email = core.normalise(row.get("email"))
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
        else:
            reason = hold_reason(row, email) or (None if mail_check(domain) else "domain does not accept email")
        seen.add(email)
        if reason:
            rejected.append((email, reason))
        else:
            kept = {f: row[f] for f in ("country", "consent", "source", "source_url", "source_date") if row.get(f)}
            good.append({"email": email, **kept, **{f: row[f] for f in campaign["required"]}})
    return good, rejected


def known(tbl, email):
    return core.is_suppressed(tbl, email) or any(
        "Item" in tbl.get_item(Key={"pk": f"CAMPAIGN#{c}", "sk": f"CONTACT#{email}"}) for c in core.campaign_ids()
    )


def store(tbl, campaign_id, people, start=None):
    """start: ISO time of the first email. Default: now."""
    for person in people:
        fields = {k: v for k, v in person.items() if k != "email"}
        tbl.put_item(
            Item={
                "pk": f"CAMPAIGN#{campaign_id}", "sk": f"CONTACT#{person['email']}", "status": "active",
                "step": 0, "next_due": start or core.iso(core.now()), "added": core.iso(core.now()), **fields,
            },
            ConditionExpression="attribute_not_exists(pk)",
        )
