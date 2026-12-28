#!/usr/bin/env python3
"""GulfSouthDrags preflight check — one command, PASS/FAIL.

Proposed home: the gulfsouthdrags repo root, run from the repo root:
    python3 preflight.py [--root DIR]

Stdlib only. No network, no writes outside <root>/site (which build.py
regenerates), no deployment. Exit 0 on PASS, 1 on FAIL.

What it checks, in order:
  1. build.py compiles.
  2. tracks.json / tow_reports.json / articles.json parse and conform
     build.py actually consumes (field presence, types, unique slugs,
     unique (track_slug, start_iso) pairs, resolvable track refs,
     event `alert` MUST be an object — the 2026-10-30 lesson: a string
     alert crashes build.py at `x["alert"].get(...)`).
  3. functions/api/lead.js still exists with its signup contract intact.
  4. The real build runs: `python3 build.py` must exit 0.
  5. Generated output: expected page count and files, every data URL
     generated, sitemap/robots/llms.txt/404 present, no broken internal
     links, one <h1> + title + description per page, signup forms intact.

Warnings are reported but do not fail the run. Errors fail it.
A candidate is NOT "ready to deploy" unless this script prints PASS.
"""

import argparse
import html.parser
import json
import os
import re
import subprocess
import sys
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
TRACK_STATUSES = {"open", "closed", "at-risk", "likely-closed", "unconfirmed"}
EVENT_TYPES = {"drag", "road-course", "other"}


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def err(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)


def is_iso_date(s):
    return isinstance(s, str) and bool(ISO_DATE.match(s))


def is_pair_list(v):
    return (
        isinstance(v, list)
        and all(isinstance(p, list) and len(p) == 2
                and all(isinstance(x, str) for x in p) for p in v)
    )


def check_data(root, rep):
    """Schema/type checks against what build.py consumes. Returns data or None."""
    try:
        with open(os.path.join(root, "tracks.json")) as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError) as exc:
        rep.err(f"tracks.json unreadable/invalid JSON: {exc}")
        return None
    try:
        with open(os.path.join(root, "tow_reports.json")) as f:
            tow = json.load(f)
    except (OSError, json.JSONDecodeError) as exc:
        rep.err(f"tow_reports.json unreadable/invalid JSON: {exc}")
        return None

    site = data.get("site")
    if not isinstance(site, dict):
        rep.err("tracks.json: missing 'site' object")
        return None
    for key in ("name", "domain", "last_checked"):
        if not site.get(key):
            rep.err(f"tracks.json: site.{key} missing/empty")
    if not is_iso_date(site.get("last_checked", "")):
        rep.err(f"tracks.json: site.last_checked not ISO date: {site.get('last_checked')!r}")
    else:
        # Stale-stamp guard (Dec 22, 2026): warn when site.last_checked is
        # more than 7 days older than the newest published article or Tow
        # Report date. Warning only — never auto-bump; the stamp is an
        # honest human claim that listings were checked.
        newest = []
        try:
            with open(os.path.join(root, "articles.json")) as f:
                for a in json.load(f).get("articles", []):
                    if a.get("published") and is_iso_date(a.get("date", "")):
                        newest.append(a["date"])
        except (OSError, json.JSONDecodeError, AttributeError):
            pass
        for r in tow.get("reports", []) if isinstance(tow, dict) else []:
            if isinstance(r, dict) and r.get("published") and is_iso_date(r.get("date", "")):
                newest.append(r["date"])
        if newest:
            latest = max(newest)
            gap = (date.fromisoformat(latest)
                   - date.fromisoformat(site["last_checked"])).days
            if gap > 7:
                rep.warn(
                    f"site.last_checked {site['last_checked']} is {gap} days "
                    f"older than newest article/Tow Report date {latest}; "
                    "bump it only after actually checking listings")

    tracks = data.get("tracks")
    events = data.get("events")
    series = data.get("series", [])
    if not isinstance(tracks, list) or not tracks:
        rep.err("tracks.json: 'tracks' must be a non-empty list")
        return None
    if not isinstance(events, list):
        rep.err("tracks.json: 'events' must be a list")
        return None
    if not isinstance(series, list):
        rep.err("tracks.json: 'series' must be a list")
        return None

    track_slugs = set()
    for i, t in enumerate(tracks):
        if not isinstance(t, dict):
            rep.err(f"tracks[{i}]: not an object")
            continue
        slug = t.get("slug")
        if not slug:
            rep.err(f"tracks[{i}]: missing slug")
        elif slug in track_slugs:
            rep.err(f"duplicate track slug: {slug}")
        track_slugs.add(slug)
        for key in ("name", "city", "state", "length", "surface", "sanction",
                    "race_days", "address", "notes", "verified", "status"):
            if t.get(key) in (None, ""):
                rep.err(f"track {slug}: missing/empty {key}")
        if t.get("status") not in TRACK_STATUSES:
            rep.err(f"track {slug}: unknown status {t.get('status')!r}")
        if not is_iso_date(t.get("verified", "")):
            rep.err(f"track {slug}: verified not ISO date: {t.get('verified')!r}")
        if not isinstance(t.get("lat"), (int, float)) or not isinstance(t.get("lon"), (int, float)):
            rep.err(f"track {slug}: lat/lon must be numbers")
        if not isinstance(t.get("miles"), (int, float)):
            rep.err(f"track {slug}: miles must be a number")

    event_slugs = set()
    pairs = set()
    for i, x in enumerate(events):
        if not isinstance(x, dict):
            rep.err(f"events[{i}]: not an object")
            continue
        slug = x.get("slug")
        if not slug:
            rep.err(f"events[{i}]: missing slug")
        elif slug in event_slugs:
            rep.err(f"duplicate event slug: {slug}")
        event_slugs.add(slug)
        pair = (x.get("track_slug"), x.get("start_iso"))
        if pair in pairs:
            rep.err(f"duplicate (track_slug, start_iso) pair: {pair}")
        pairs.add(pair)
        if x.get("track_slug") not in track_slugs:
            rep.err(f"event {slug}: track_slug {x.get('track_slug')!r} has no track")
        for key in ("name", "track_slug", "track_name", "dates", "start_iso",
                    "summary", "detail", "source", "verified"):
            if x.get(key) in (None, ""):
                rep.err(f"event {slug}: missing/empty {key}")
        if x.get("event_type", "drag") not in EVENT_TYPES:
            rep.err(f"event {slug}: unknown event_type {x.get('event_type')!r}")
        if not is_iso_date(x.get("start_iso", "")):
            rep.err(f"event {slug}: start_iso not ISO date: {x.get('start_iso')!r}")
        if x.get("end_iso") and not is_iso_date(x["end_iso"]):
            rep.err(f"event {slug}: end_iso not ISO date: {x.get('end_iso')!r}")
        if not is_iso_date(x.get("verified", "")):
            rep.err(f"event {slug}: verified not ISO date: {x.get('verified')!r}")
        if not is_pair_list(x.get("schedule", [])):
            rep.err(f"event {slug}: schedule must be a list of [label, text] pairs")
        if not is_pair_list(x.get("prices", [])):
            rep.err(f"event {slug}: prices must be a list of [label, text] pairs")
        deadlines = x.get("offer_deadlines")
        if deadlines is not None:
            price_labels = {label for label, _ in x.get("prices", [])}
            if not isinstance(deadlines, list):
                rep.err(f"event {slug}: offer_deadlines must be a list")
            else:
                for d in deadlines:
                    if not isinstance(d, dict):
                        rep.err(f"event {slug}: offer_deadlines entries must be objects")
                        continue
                    if not isinstance(d.get("label"), str) or not d["label"].strip():
                        rep.err(f"event {slug}: offer_deadlines entry missing label")
                    elif d["label"] not in price_labels:
                        rep.err(f"event {slug}: offer_deadlines label {d['label']!r} has no matching price row")
                    if not is_iso_date(d.get("deadline", "")):
                        rep.err(f"event {slug}: offer_deadlines deadline not ISO date: {d.get('deadline')!r}")
        alert = x.get("alert")
        if alert is not None:
            if not isinstance(alert, dict):
                # THE 2026-10-30 FAILURE: build_event calls alert.get(...).
                rep.err(f"event {slug}: alert must be an object, got {type(alert).__name__}")
            else:
                if not isinstance(alert.get("label"), str) or not alert["label"].strip():
                    rep.err(f"event {slug}: alert.label must be a non-empty string")
                if not alert.get("headline") and not alert.get("detail"):
                    rep.warn(f"event {slug}: alert has neither headline nor detail; "
                             "the alert box will render empty")

    series_slugs = set()
    for i, s in enumerate(series):
        if not isinstance(s, dict):
            rep.err(f"series[{i}]: not an object")
            continue
        slug = s.get("slug")
        if not slug:
            rep.err(f"series[{i}]: missing slug")
        elif slug in series_slugs:
            rep.err(f"duplicate series slug: {slug}")
        series_slugs.add(slug)
        for key in ("name", "region", "sanction", "answer", "notes", "verified"):
            if s.get(key) in (None, ""):
                rep.err(f"series {slug}: missing/empty {key}")
        for ts in s.get("tracks", []):
            if ts not in track_slugs:
                rep.err(f"series {slug}: unknown host track slug {ts!r}")

    reports = tow.get("reports", None)
    if not isinstance(reports, list):
        rep.err("tow_reports.json: 'reports' must be a list")
        return None
    report_slugs = set()
    for i, r in enumerate(reports):
        if not isinstance(r, dict):
            rep.err(f"reports[{i}]: not an object")
            continue
        slug = r.get("slug")
        if not slug:
            rep.err(f"reports[{i}]: missing slug")
        elif slug in report_slugs:
            rep.err(f"duplicate tow report slug: {slug}")
        report_slugs.add(slug)
        for key in ("number", "date", "title", "subject", "preview"):
            if r.get(key) in (None, ""):
                rep.err(f"tow report {slug}: missing/empty {key}")
        alert = r.get("alert")
        if not isinstance(alert, dict):
            rep.err(f"tow report {slug}: alert must be an object")
        else:
            for key in ("label", "headline", "body", "href"):
                if not alert.get(key):
                    rep.err(f"tow report {slug}: alert.{key} missing/empty")
            if not isinstance(alert.get("bullets", []), list):
                rep.err(f"tow report {slug}: alert.bullets must be a list")
        for key in ("feature", "worth"):
            block = r.get(key)
            if not isinstance(block, dict):
                rep.err(f"tow report {slug}: {key} must be an object")
        if not isinstance(r.get("questions", []), list):
            rep.err(f"tow report {slug}: questions must be a list")

    return {"site": site, "tracks": tracks, "events": events,
            "series": series, "reports": reports,
            "articles": check_articles(root, rep, track_slugs,
                                       {x.get("slug") for x in events}),
            "sponsors": check_sponsors(root, rep)}


def check_articles(root, rep, track_slugs, event_slugs):
    """Validate articles.json (Race Spotlight /news/). Returns
    {"published": [...], "unpublished": [...]}. Unpublished articles must
    be excluded from build/sitemap/llms (checked in check_output);
    published ones must carry verified title/dek/date/checked/body."""
    res = {"published": [], "unpublished": []}
    path = os.path.join(root, "articles.json")
    if not os.path.isfile(path):
        return res
    try:
        raw = json.load(open(path))
    except (OSError, json.JSONDecodeError) as exc:
        rep.err(f"articles.json unreadable/invalid JSON: {exc}")
        return res
    articles = raw.get("articles", [])
    if not isinstance(articles, list):
        rep.err("articles.json: 'articles' must be a list")
        return res
    seen = set()
    for a in articles:
        slug = a.get("slug") if isinstance(a, dict) else None
        if not slug or not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", slug):
            rep.err(f"article invalid slug: {slug!r}")
            continue
        if slug in seen:
            rep.err(f"duplicate article slug: {slug}")
        seen.add(slug)
        if not isinstance(a.get("published"), bool):
            rep.err(f"article {slug}: 'published' must be true or false")
            continue
        if a.get("related_event_slug") and a["related_event_slug"] not in event_slugs:
            rep.err(f"article {slug}: unknown related_event_slug {a['related_event_slug']!r}")
        if a.get("related_track_slug") and a["related_track_slug"] not in track_slugs:
            rep.err(f"article {slug}: unknown related_track_slug {a['related_track_slug']!r}")
        if a["published"]:
            for key in ("title", "dek", "date", "checked"):
                if not (a.get(key) or "").strip():
                    rep.err(f"article {slug} published but missing {key}")
            for key in ("date", "checked"):
                if a.get(key) and not is_iso_date(a[key]):
                    rep.err(f"article {slug}: {key} not ISO date: {a[key]!r}")
            sections = a.get("sections") or []
            if not sections or not any((sec.get("paragraphs") or []) for sec in sections if isinstance(sec, dict)):
                rep.err(f"article {slug} published but has no body sections")
            if a.get("faqs") is not None and not is_pair_list(a.get("faqs")):
                rep.err(f"article {slug}: faqs must be a list of [question, answer] pairs")
            hero = a.get("hero") or {}
            img = (hero.get("image") or "").strip()
            if img and not img.startswith(("http://", "https://")):
                if not os.path.isfile(os.path.join(root, img.lstrip("/"))):
                    rep.err(f"article {slug}: hero image missing locally: {img}")
                if not (hero.get("alt") or "").strip():
                    rep.err(f"article {slug}: hero image needs alt text")
            res["published"].append(slug)
        else:
            res["unpublished"].append(slug)
    homepage = raw.get("homepage_article") or {}
    if homepage.get("expires") and not is_iso_date(homepage["expires"]):
        rep.err(f"homepage_article.expires not ISO date: {homepage['expires']!r}")
    if homepage.get("slug") and homepage["slug"] not in res["published"]:
        rep.warn(f"homepage_article.slug {homepage['slug']!r} is not a published "
                 "article — homepage slot stays off until it is published")
    return res


class LinkParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.forms = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "a" and d.get("href"):
            self.links.append(d["href"])
        if tag == "form":
            self.forms.append(d)


def _central_tz():
    try:
        return ZoneInfo("America/Chicago")
    except Exception:
        return timezone(timedelta(hours=-6))


def sponsor_today(rep):
    override = (os.environ.get("GSD_BUILD_DATE") or "").strip()
    if override:
        if not is_iso_date(override):
            rep.err(f"GSD_BUILD_DATE is not an ISO date: {override!r}")
            return datetime.now(_central_tz()).date().isoformat()
        try:
            date.fromisoformat(override)
        except ValueError as exc:
            rep.err(f"GSD_BUILD_DATE invalid: {exc}")
            return datetime.now(_central_tz()).date().isoformat()
        return override
    override_now = (os.environ.get("GSD_BUILD_NOW") or "").strip()
    if override_now:
        try:
            dt = datetime.fromisoformat(override_now.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(_central_tz()).date().isoformat()
        except ValueError as exc:
            rep.err(f"GSD_BUILD_NOW invalid: {exc}")
            return datetime.now(_central_tz()).date().isoformat()
    return datetime.now(_central_tz()).date().isoformat()


def check_sponsors(root, rep):
    """Validate sponsors.json and classify pending/active/expired slugs."""
    res = {"active": [], "pending": [], "expired": []}
    path = os.path.join(root, "sponsors.json")
    if not os.path.isfile(path):
        return res
    try:
        raw = json.load(open(path))
    except (OSError, json.JSONDecodeError) as exc:
        rep.err(f"sponsors.json unreadable/invalid JSON: {exc}")
        return res
    sponsors = raw.get("sponsors", [])
    if not isinstance(sponsors, list):
        rep.err("sponsors.json: 'sponsors' must be a list")
        return res
    today_iso = sponsor_today(rep)
    seen_slugs = set()
    seen_cats = {}
    for i, sp in enumerate(sponsors):
        if not isinstance(sp, dict):
            rep.err(f"sponsors[{i}]: not an object")
            continue
        slug = sp.get("slug")
        if not slug:
            rep.err(f"sponsors[{i}]: missing slug")
            continue
        if slug in seen_slugs:
            rep.err(f"duplicate sponsor slug: {slug}")
        seen_slugs.add(slug)
        cat = (sp.get("category") or "").strip().lower()
        status = sp.get("branding_activation_status")
        if cat and (sp.get("reservation_status") == "reserved" or status == "active"):
            if cat in seen_cats:
                rep.err(f"sponsor category conflict: {cat} reserved by {seen_cats[cat]} and {slug}")
            seen_cats[cat] = slug
        act = sp.get("activation_date")
        exp = sp.get("expiry_date")
        act_d = exp_d = None
        if act is not None:
            if not is_iso_date(act):
                rep.err(f"sponsor {slug}: activation_date not ISO date: {act!r}")
            else:
                try:
                    act_d = date.fromisoformat(act)
                except ValueError as exc:
                    rep.err(f"sponsor {slug}: invalid activation_date: {exc}")
        if exp is not None:
            if not is_iso_date(exp):
                rep.err(f"sponsor {slug}: expiry_date not ISO date: {exp!r}")
            else:
                try:
                    exp_d = date.fromisoformat(exp)
                except ValueError as exc:
                    rep.err(f"sponsor {slug}: invalid expiry_date: {exc}")
        if act_d and exp_d and exp_d < act_d:
            rep.err(f"sponsor {slug}: expiry_date ({exp}) precedes activation_date ({act})")
        if status == "expired":
            res["expired"].append(slug)
        elif status == "active":
            missing = [k for k in ("activation_date", "expiry_date") if not sp.get(k)]
            if missing or not sp.get("assets_approved") or not sp.get("chad_activation_approved"):
                rep.err(f"sponsor {slug} marked active without dates/assets/Chad approval: {missing}")
                res["pending"].append(slug)
                continue
            if exp and today_iso <= exp:
                for asset_key in ("banner", "banner_qr"):
                    rel = (sp.get(asset_key) or "").lstrip("/")
                    if not rel or not os.path.isfile(os.path.join(root, rel)):
                        rep.err(f"sponsor {slug} marked active with missing asset {asset_key}: {sp.get(asset_key)!r}")
            if act and today_iso < act:
                res["pending"].append(slug)
            elif exp and today_iso > exp:
                res["expired"].append(slug)
            else:
                res["active"].append(slug)
        else:
            res["pending"].append(slug)
    return res


def check_output(root, data, rep):
    """Checks against the generated site/ directory."""
    out = os.path.join(root, "site")
    sp_state = data["sponsors"]
    active_sponsors = sp_state["active"]
    inactive_sponsors = sp_state["pending"] + sp_state["expired"]
    published_articles = data.get("articles", {}).get("published", [])
    unpublished_articles = data.get("articles", {}).get("unpublished", [])
    news_archive = len(published_articles) >= 1
    n_expected = (9 + len(active_sponsors) + len(data["reports"]) + len(data["tracks"])
                  + len(data["events"]) + len(data["series"])
                  + len(published_articles) + (1 if news_archive else 0))  # 9 base + sponsor profiles + reports + tracks + events + series + published articles (+ /news/ index at >=1)
    expected_urls = {"/", "/drag-strips/mississippi/", "/drag-strips/alabama/",
                     "/drag-strips/louisiana/", "/partners/", "/privacy/",
                     "/tow-report/", "/winners-circle/"}
    expected_urls |= {f"/partners/{slug}/" for slug in active_sponsors}
    expected_urls |= {f"/tow-report/{r['slug']}/" for r in data["reports"]}
    expected_urls |= {f"/news/{slug}/" for slug in published_articles}
    if news_archive:
        expected_urls.add("/news/")
    expected_urls |= {f"/tracks/{t['slug']}/" for t in data["tracks"]}
    expected_urls |= {f"/events/{x['slug']}/" for x in data["events"]}
    expected_urls |= {f"/series/{s['slug']}/" for s in data["series"]}

    pages = []
    for dirpath, _dirs, files in os.walk(out):
        for fn in files:
            if fn == "index.html":
                pages.append(os.path.join(dirpath, fn))
    if len(pages) != n_expected:
        rep.err(f"page count {len(pages)} != expected {n_expected} "
                f"(9 + {len(active_sponsors)} active sponsors + reports + tracks + events + series + published articles)")

    for rel in ("index.html", "sitemap.xml", "robots.txt", "llms.txt", "404.html"):
        if not os.path.isfile(os.path.join(out, rel)):
            rep.err(f"missing generated file: site/{rel}")
    for url in sorted(expected_urls):
        path = os.path.join(out, url.strip("/"), "index.html") if url != "/" \
            else os.path.join(out, "index.html")
        if not os.path.isfile(path):
            rep.err(f"missing generated page for {url}")
    for slug in unpublished_articles:
        unexpected = os.path.join(out, "news", slug, "index.html")
        if os.path.isfile(unexpected):
            rep.err(f"unpublished article page should not exist: /news/{slug}/")
    if not published_articles and os.path.isfile(os.path.join(out, "news", "index.html")):
        rep.err("/news/ index should not exist with no published articles")
    for slug in inactive_sponsors:
        unexpected = os.path.join(out, "partners", slug, "index.html")
        if os.path.isfile(unexpected):
            rep.err(f"inactive sponsor profile page should not exist: /partners/{slug}/")

    # _redirects is generated only when some track has former_slugs.
    former = [t for t in data["tracks"] if t.get("former_slugs")]
    redirects_path = os.path.join(out, "_redirects")
    if former and not os.path.isfile(redirects_path):
        rep.err("missing site/_redirects (tracks carry former_slugs)")
    redirect_sources = set()
    if os.path.isfile(redirects_path):
        with open(redirects_path) as f:
            for line in f:
                parts = line.split()
                if len(parts) >= 2:
                    redirect_sources.add(parts[0])

    with open(os.path.join(out, "sitemap.xml")) as f:
        sitemap = f.read()
    base = f"https://{data['site']['domain']}"
    sitemap_urls = set(re.findall(r"<loc>(.*?)</loc>", sitemap))
    expected_sitemap = {base + u for u in expected_urls}
    missing = expected_sitemap - sitemap_urls
    if missing:
        rep.err(f"sitemap missing {len(missing)} URLs, e.g. {sorted(missing)[:3]}")
    extra = sitemap_urls - expected_sitemap
    if extra:
        rep.err(f"sitemap has {len(extra)} unexpected URLs, e.g. {sorted(extra)[:3]}")
    with open(os.path.join(out, "robots.txt")) as f:
        robots = f.read()
    if "Sitemap:" not in robots:
        rep.err("robots.txt has no Sitemap line")
    with open(os.path.join(out, "llms.txt")) as f:
        llms = f.read()
    if "Last checked:" not in llms:
        rep.err("llms.txt has no Last checked line")
    for slug in unpublished_articles:
        if f"/news/{slug}/" in llms:
            rep.err(f"unpublished article leaked into llms.txt: /news/{slug}/")
    for slug in published_articles:
        if f"/news/{slug}/" not in llms:
            rep.err(f"published article missing from llms.txt: /news/{slug}/")
    thanks_path = os.path.join(out, "thanks", "index.html")
    if os.path.isfile(thanks_path):
        with open(thanks_path) as f:
            thanks_html = f.read()
        if "generate_lead" not in thanks_html or "gsd:analytics-ready" not in thanks_html:
            rep.err("thanks page missing consent-gated generate_lead event")
    with open(os.path.join(out, "index.html")) as f:
        home_html = f.read()
    if 'property="og:image:width"' not in home_html:
        rep.err("homepage missing og:image:width")

    # Internal links + per-page basics + signup forms.
    valid_targets = set()
    for dirpath, _dirs, files in os.walk(out):
        for fn in files:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, out).replace(os.sep, "/")
            if rel.endswith("/index.html"):
                valid_targets.add("/" + rel[: -len("index.html")])
            else:
                valid_targets.add("/" + rel)
    valid_targets |= redirect_sources
    valid_targets.add("/404.html")

    broken = set()
    forms_found = {"home": 0, "track": 0, "event": 0}
    for page in pages:
        with open(page, errors="replace") as f:
            html_text = f.read()
        rel = os.path.relpath(page, out).replace(os.sep, "/")
        parser = LinkParser()
        parser.feed(html_text)
        for href in parser.links:
            if href.startswith(("http://", "https://", "mailto:", "#", "javascript:")):
                continue
            target = href.split("#")[0].split("?")[0]
            if not target.startswith("/"):
                continue
            if target == "/":
                continue
            if target.endswith("/"):
                if target not in valid_targets:
                    broken.add((rel, href))
            elif target not in valid_targets:
                broken.add((rel, href))
        title = re.search(r"<title>(.*?)</title>", html_text, re.S)
        if not title or not title.group(1).strip():
            rep.err(f"{rel}: missing/empty <title>")
        if '<meta name="description" content=""' in html_text or \
                'name="description" content="' not in html_text:
            rep.err(f"{rel}: missing/empty meta description")
        if html_text.count("<h1") != 1:
            rep.err(f"{rel}: expected exactly 1 <h1>, found {html_text.count('<h1')}")
        if "googletagmanager.com" not in html_text:
            rep.warn(f"{rel}: no analytics snippet found")
        lead_forms = [fm for fm in parser.forms
                      if fm.get("action") == "/api/lead"]
        if lead_forms:
            bucket = ("home" if rel == "index.html" else
                      "track" if rel.startswith("tracks/") else
                      "event" if rel.startswith("events/") else None)
            if bucket:
                forms_found[bucket] += len(lead_forms)
            if 'name="fax_number"' not in html_text:
                rep.err(f"{rel}: lead form missing honeypot field fax_number")
            if 'name="kind"' not in html_text or 'name="source"' not in html_text:
                rep.err(f"{rel}: lead form missing hidden kind/source fields")
    for link_rel, href in sorted(broken):
        rep.err(f"broken internal link: {link_rel} -> {href}")
    if forms_found["home"] < 1:
        rep.err("homepage has no /api/lead signup form")
    if forms_found["track"] < 1:
        rep.err("no track page carries an /api/lead signup form")
    if forms_found["event"] < 1:
        rep.err("no event page carries an /api/lead signup form")
    return {"pages": len(pages), "expected": n_expected,
            "broken_links": len(broken)}


def main():
    ap = argparse.ArgumentParser(description="GulfSouthDrags preflight check")
    ap.add_argument("--root", default=os.getcwd(),
                    help="repo root (default: current directory)")
    args = ap.parse_args()
    root = os.path.abspath(args.root)
    rep = Report()

    build_py = os.path.join(root, "build.py")
    if not os.path.isfile(build_py):
        rep.err(f"build.py not found under {root}")
        print("PREFLIGHT: FAIL")
        for msg in rep.errors:
            print(f"  ERROR: {msg}")
        return 1
    rc = subprocess.run([sys.executable, "-m", "py_compile", build_py],
                        capture_output=True, text=True)
    if rc.returncode != 0:
        rep.err(f"build.py does not compile:\n{rc.stderr.strip()}")

    lead_js = os.path.join(root, "functions", "api", "lead.js")
    if not os.path.isfile(lead_js):
        rep.err("missing functions/api/lead.js (signup endpoint)")
    else:
        with open(lead_js) as f:
            js = f.read()
        for marker in ("onRequestPost", "GSD_LEADS_DB", "tow_report", "/thanks/"):
            if marker not in js:
                rep.err(f"functions/api/lead.js missing contract marker: {marker}")
    if not os.path.isfile(os.path.join(root, "assets", "style.css")):
        rep.err("missing assets/style.css")
    if not os.path.isfile(os.path.join(
            root, "assets", "gulfsouthdrags-homepage-banner.png")):
        rep.err("missing homepage banner asset")

    data = check_data(root, rep)
    if data is None or rep.errors:
        print("PREFLIGHT: FAIL (data/schema checks)")
        for msg in rep.errors:
            print(f"  ERROR: {msg}")
        for msg in rep.warnings:
            print(f"  WARNING: {msg}")
        return 1

    rc = subprocess.run([sys.executable, "build.py"], cwd=root,
                        capture_output=True, text=True, timeout=120)
    if rc.returncode != 0:
        rep.err(f"build.py failed (exit {rc.returncode}):\n{rc.stderr.strip()[-800:]}")
        print("PREFLIGHT: FAIL (build)")
        for msg in rep.errors:
            print(f"  ERROR: {msg}")
        return 1
    built = re.search(r"Built (\d+) pages", rc.stdout)
    if not built:
        rep.err(f"build.py output unexpected: {rc.stdout.strip()[:200]}")

    stats = check_output(root, data, rep)
    status = "FAIL" if rep.errors else "PASS"
    print(f"PREFLIGHT: {status}")
    print(f"  pages: {stats['pages']} (expected {stats['expected']})")
    print(f"  broken internal links: {stats['broken_links']}")
    print(f"  tracks: {len(data['tracks'])}  events: {len(data['events'])}  "
          f"series: {len(data['series'])}  tow reports: {len(data['reports'])}  "
          f"articles published/unpublished: {len(data.get('articles', {}).get('published', []))}/"
          f"{len(data.get('articles', {}).get('unpublished', []))}")
    for msg in rep.errors:
        print(f"  ERROR: {msg}")
    for msg in rep.warnings:
        print(f"  WARNING: {msg}")
    return 1 if rep.errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
