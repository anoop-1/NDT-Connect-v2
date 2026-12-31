#!/usr/bin/env python3
"""Scheduled NDT job collector. Plain Python (no AI, no third-party packages).

Every run reads the public NDT.org job board (robots.txt obeyed) and, when
ADZUNA_APP_ID / ADZUNA_APP_KEY are set, the official Adzuna job-search API,
matches titles against keywords.txt, and rewrites one JSON file that the
/ndt-jobs page displays. It stores facts and a link to the original posting:
no description text, no contact details.

  python3 jobscan.py --out /var/lib/ndt-jobs/jobs.json

LinkedIn is deliberately not a source: its User Agreement forbids automated
collection. Adzuna's terms forbid using its data for sales lead generation.
"""
from __future__ import annotations
import argparse, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib import robotparser

HERE = Path(__file__).resolve().parent
UA = "NDT-Connect-JobBot/1.0 (+https://ndt-connect.com; info@ndt-connect.com)"


def http_get(url: str, delay: float) -> str:
    time.sleep(delay)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return decode(r.read(3_000_000), r.headers.get_content_charset())


def decode(raw: bytes, charset: str | None) -> str:
    """NDT.org declares no charset and mixes in Windows-1252 bytes, so fall back to that."""
    try:
        return raw.decode(charset or "utf-8")
    except (UnicodeDecodeError, LookupError):
        return raw.decode("cp1252", "replace")


def load_keywords(path: Path) -> list[tuple[str, re.Pattern]]:
    out = []
    for line in path.read_text(encoding="utf-8").splitlines():
        k = line.strip()
        if k and not k.startswith("#"):
            words = [re.escape(w) for w in re.split(r"[\s\-]+", k)]
            out.append((k, re.compile(r"(?<![A-Za-z0-9])" + r"[\s\-]*".join(words) + r"(?![A-Za-z0-9])", re.I)))
    return out


def matches(text: str, keywords) -> list[str]:
    return [k for k, rx in keywords if rx.search(text)]


def relevant(title: str, snippet: str, keywords, exclude: list[str]) -> list[str]:
    """Keywords for an aggregator result, or [] when it is not an NDT job."""
    if any(x in title.lower() for x in exclude):
        return []
    found = matches(title, keywords)
    if found:
        return found
    if re.search(r"(?i)technician|inspector|engineer|radiographer|level (i|1|2|3)", title) \
            and re.search(r"(?i)non[\s-]?destructive|(?<![A-Za-z])(NDT|NDE)(?![A-Za-z])", snippet):
        return matches(snippet, keywords)
    return []


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


# ------------------------------------------------------------------ NDT.org
def ndt_org_listing(page: str) -> dict[str, str]:
    """{ObjectID: anchor text} for every posting linked from the listing page."""
    out: dict[str, str] = {}
    for m in re.finditer(r"""(?is)<a\b[^>]*href\s*=\s*["']?[^"'>\s]*jobs\.asp\?ObjectID=(\d+)[^>]*>(.*?)</a>""", page):
        text = clean(m.group(2))
        if len(text) > len(out.get(m.group(1), "")):
            out[m.group(1)] = text
    return out


def ndt_org_detail(page: str) -> dict[str, str]:
    body = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", page)
    body = re.sub(r"(?i)<(br|/p|/tr|/div|/li|/h\d)\b[^>]*>", "\n", body)
    text = re.sub(r"[ \t\xa0]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body)))

    def field(label: str) -> str:
        m = re.search(label + r"\s*:\s*\n?\s*([^\n]{1,100})", text, re.I)
        value = m.group(1).strip() if m else ""
        return "" if value.endswith(":") else value  # blank field: the next label is not its value

    # Only a real posting has a headline; the board's own menu link does not.
    title = re.search(r"""(?is)<span[^>]*itemprop=["']headline["'][^>]*>(.*?)</span>""", page)
    state = re.sub(r"^[A-Z]{2} ", "", field("State"))
    return {"title": clean(title.group(1)) if title else "", "company": field("Company"),
            "location": state, "country": field("Country"), "posted": field("Posted").split(" ")[0]}


def scan_ndt_org(cfg: dict, keywords, known: dict, delay: float) -> list[dict]:
    list_url = cfg["ndt_org_list"]
    robots = robotparser.RobotFileParser()
    try:
        robots.parse(http_get(urllib.parse.urljoin(list_url, "/robots.txt"), 0).splitlines())
    except urllib.error.HTTPError as e:
        if e.code >= 500:
            raise
        robots.parse([])
    if not robots.can_fetch(UA, list_url):
        raise RuntimeError("robots.txt disallows the job list")
    listing = ndt_org_listing(http_get(list_url, delay))
    if not listing:
        raise RuntimeError("no postings found on the list page (layout changed?)")
    jobs = []
    for oid, anchor in listing.items():
        url = f"{list_url}?ObjectID={oid}"
        job_id = f"ndt_org:{oid}"
        if job_id in known:
            jobs.append(known[job_id])
            continue
        if not robots.can_fetch(UA, url):
            continue
        try:
            d = ndt_org_detail(http_get(url, delay))
        except OSError as e:
            print(f"ndt_org {oid}: {e}", file=sys.stderr)
            continue
        title = d.pop("title")  # the list page's link text is cut off, so only the headline is used
        if not title:
            continue
        # NDT.org is an NDT-only board, so every posting is kept; keywords only tag it.
        jobs.append({"id": job_id, "source": "ndt_org", "url": url, "title": title[:200],
                     **{k: v[:120] for k, v in d.items()}, "keywords": matches(title, keywords)})
    if not jobs:
        raise RuntimeError("no posting could be read (layout changed?)")
    return jobs


# ------------------------------------------------------------------ Adzuna
def adzuna_job(r: dict, country: str, keywords, exclude) -> dict | None:
    title, url = clean(r.get("title", "")), r.get("redirect_url", "")
    found = relevant(title, clean(r.get("description", "")), keywords, exclude)
    if not found or not url.startswith("https://") or not r.get("id"):
        return None
    return {"id": f"adzuna:{r['id']}", "source": "adzuna", "url": url, "title": title[:200],
            "company": clean((r.get("company") or {}).get("display_name", ""))[:120],
            "location": clean((r.get("location") or {}).get("display_name", ""))[:120],
            "country": country, "posted": str(r.get("created", ""))[:10], "keywords": found}


def scan_adzuna(cfg: dict, keywords, app_id: str, app_key: str, delay: float) -> list[dict]:
    jobs, ok, total = {}, 0, 0
    for cc, country in cfg["adzuna_countries"].items():
        for param, value in cfg["adzuna_queries"]:
            total += 1
            query = urllib.parse.urlencode({"app_id": app_id, "app_key": app_key, "results_per_page": 50,
                                            param: value, "max_days_old": 30, "sort_by": "date"})
            try:
                data = json.loads(http_get(f"https://api.adzuna.com/v1/api/jobs/{cc}/search/1?{query}", delay))
            except (OSError, ValueError) as e:
                # never print the URL: it carries the API key
                print(f"adzuna {cc} '{value}': {type(e).__name__} {getattr(e, 'code', '')}", file=sys.stderr)
                continue
            ok += 1
            for r in data.get("results", []):
                j = adzuna_job(r, country, keywords, cfg["exclude_title"])
                if j:
                    jobs[j["id"]] = j
    if not ok:
        raise RuntimeError(f"all {total} requests failed")
    return list(jobs.values())


# ------------------------------------------------------------------ merge
def merge(old: list[dict], found: list[dict], keep_days: dict, now: datetime) -> list[dict]:
    """Keep first_seen; drop a job once its source has not listed it for keep_days."""
    stamp = now.isoformat(timespec="seconds")
    jobs = {j["id"]: j for j in old}
    for j in found:
        first = jobs.get(j["id"], {}).get("first_seen", stamp)
        jobs[j["id"]] = {**j, "first_seen": first, "last_seen": stamp}
    cutoff = {s: (now - timedelta(days=d)).isoformat(timespec="seconds") for s, d in keep_days.items()}
    live = [j for j in jobs.values() if j["last_seen"] >= cutoff.get(j["source"], "")]
    seen, out = set(), []
    for j in sorted(live, key=lambda j: (j.get("first_seen", ""), j["id"]), reverse=True):
        key = tuple(re.sub(r"\W+", "", j.get(k, "")).lower() for k in ("title", "company", "location"))
        if key not in seen:
            seen.add(key)
            out.append(j)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=str(HERE / "out" / "jobs.json"))
    ap.add_argument("--delay", type=float, default=4.0, help="seconds between requests")
    a = ap.parse_args()
    cfg = json.loads((HERE / "scan-config.json").read_text(encoding="utf-8"))
    keywords = load_keywords(HERE / "keywords.txt")
    out = Path(a.out)
    previous = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {"jobs": [], "sources": {}}
    known = {j["id"]: j for j in previous["jobs"]}
    now = datetime.now(timezone.utc)

    scans = {"ndt_org": lambda: scan_ndt_org(cfg, keywords, known, a.delay)}
    app_id, app_key = os.environ.get("ADZUNA_APP_ID"), os.environ.get("ADZUNA_APP_KEY")
    if app_id and app_key:
        scans["adzuna"] = lambda: scan_adzuna(cfg, keywords, app_id, app_key, a.delay)
    else:
        print("adzuna: skipped (ADZUNA_APP_ID / ADZUNA_APP_KEY not set)")

    found, sources, ok = [], dict(previous.get("sources", {})), 0
    for name, scan in scans.items():
        try:
            got = scan()
        except Exception as e:  # one broken source must not stop the others
            print(f"{name}: FAILED: {e}", file=sys.stderr)
            continue
        ok += 1
        found += got
        sources[name] = now.isoformat(timespec="seconds")
        print(f"{name}: {len(got)} jobs")
    if not ok:
        print("every source failed; jobs file left unchanged", file=sys.stderr)
        return 1

    jobs = merge(previous["jobs"], found, cfg["keep_days"], now)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp")
    tmp.write_text(json.dumps({"updated": now.isoformat(timespec="seconds"), "sources": sources, "jobs": jobs}, ensure_ascii=False), encoding="utf-8")
    tmp.chmod(0o644)
    os.replace(tmp, out)
    print(f"{len(jobs)} jobs written to {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
