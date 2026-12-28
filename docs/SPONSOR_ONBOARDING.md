# Gulf South Drags — Sponsor Onboarding SOP

Permanent operating procedure for onboarding, verifying, maintaining, renewing, and expiring Founding Trackside Partners on **GulfSouthDrags.com** using the sponsorship infrastructure shipped in PRs #52, #53, #55, and #56.

> **Operating rule:** Sponsors buy clearly labeled exposure only. Nobody can buy the truth. Never publish sponsor announcements, contact sponsors, distribute PDFs, change pricing, or merge to `main` without Chad's explicit approval.

---

## 1. Architecture Audit & 3-Partner Scalability Verification

Audited against `main` (`0be98b5`, post-PRs #55 and #56).

### What Is Already Centrally Configurable & Multi-Sponsor Ready

| Component | Location | Status |
|---|---|---|
| Central sponsor registry | `sponsors.json` (`"sponsors": [...]`) | **Multi-sponsor ready.** Array supports N sponsor records. |
| Schema validation & category exclusivity | `build.py` (`load_sponsors`, lines 892–937) & `preflight.py` (`check_sponsors`, lines 293–370) | **Multi-sponsor ready.** Loops over all entries, enforces unique `slug`, blocks case-insensitive `category` conflicts across reserved/active sponsors, validates ISO dates (`expiry_date >= activation_date`), requires `assets_approved` + `chad_activation_approved`, and fails closed if `banner` or `banner_qr` files are missing on disk. |
| Central Time (`America/Chicago`) lifecycle gating | `build.py` (`sponsor_state`, lines 869–889) & `.github/workflows/daily-rebuild.yml` (`13:00 UTC` / `07:00 Central`) | **Multi-sponsor ready.** Evaluates each sponsor independently into `pending`, `active`, or `expired`; suppresses pending asset folders in `site/assets/` (`build.py`, lines 2733–2741); expires automatically the day after `expiry_date`. |
| Expected page-count & internal-link checks | `preflight.py` (`check_output`, lines 373–411) | **Multi-sponsor ready.** Dynamically computes `expected_urls` for every active sponsor profile (`/partners/<slug>/`) and fails if any inactive sponsor profile exists. |
| `/partners/` directory artwork cards | `build.py` (`founding_partners_recognition_html`, lines 1087–1149) & `assets/style.css` (`.founding-partner-card`, lines 1613–1739) | **Multi-sponsor ready.** Loops over `SPONSORS`, rendering a `.founding-partner-card` for every active sponsor and a `.founding-partner-retired` block for every expired sponsor without overwriting RevMind. |
| Consent-aware GA4 tracking | `build.py` (`SPONSOR_TRACKING_SCRIPT`, lines 949–1011) | **Multi-sponsor ready.** Deduplicates impressions by `data-sponsor\|data-placement`, binds click/observer handlers idempotently, queues async impressions until `gsd:analytics-ready`, and sends zero events when analytics consent is denied. |
| Tow Report web integration | `build.py` (`build_tow_report`, lines 2498–2501) | **Template-integrated.** Every existing and future edition in `tow_reports.json` renders `#share-tow-report` above the sponsor block automatically. |

### Scalability Verdict: Can Today's Code Run 3 Simultaneous Founding Partners Without Code Changes?

**No — not yet via `sponsors.json` alone.**

Adding a 2nd or 3rd active sponsor to `sponsors.json` today will **not** overwrite RevMind, **but it will fail `preflight.py`** and omit the new sponsor from the homepage, Tow Report web editions, and `/partners/<slug>/` because five spots in `build.py` are still hardcoded to RevMind / "two remaining":

| # | Gap | Exact Location | Behavior Today | Minimum Change Required (Pending Approval) |
|---|---|---|---|---|
| 1 | Dedicated profile page hardcoded to RevMind | `build.py` `build_revmind_profile()` (lines 1029–1063) & `main()` (lines 2753–2755) | Only builds `/partners/revmind/index.html` and hardcodes RevMind copy. `preflight.py` expects `/partners/<slug>/` for every active sponsor and will fail for Sponsor #2. | Replace with a generic `build_sponsor_profile(sp, data)` driven by `sponsors.json` fields, and loop `for sp in active_sponsors:` in `main()` to generate `/partners/<slug>/index.html` and add it to `sitemap.xml`. |
| 2 | Homepage & Tow Report placements hardcoded to `"revmind"` | `build.py` `build_index()` (line 1327) & `build_tow_report()` (line 2499) | Calls `sponsor_placement("revmind", ...)` directly; Sponsor #2 and #3 would not render on homepage or Tow Report web pages. | Add an `active_sponsor_placements(placement, utm_key)` helper that loops over all active sponsors enabled for that placement (emitting `SPONSOR_TRACKING_SCRIPT` once per page). |
| 3 | Banner alt text, dimensions & attributed copy hardcoded to RevMind | `build.py` `sponsor_placement()` (lines 1022–1024) & `_sponsor_attributed_copy()` (line 1075) | Hardcodes `width="1600" height="709"`, `"RevMind by Redstone Performance Nutrition"`, and `"focus supplement"` wording. | Read `banner_width`, `banner_height`, `banner_alt`, and `description` (with safe fallback to `name`/`company`/`preferred_language_attributed_to_sponsor`) from each sponsor record in `sponsors.json`. |
| 4 | Founding spot availability counter hardcoded to "one of three sold, two remaining" | `build.py` `founding_partner_slot()` (line 1157) & `build_partners()` (lines 2533, 2535) | Always displays "one of three sold, two remaining" regardless of how many spots are actually sold/reserved. | Compute `sold = count(reserved or active founding sponsors)` and `remaining = max(0, 3 - sold)` dynamically; switch copy cleanly for 2 remaining, 1 remaining, or 0 remaining (waitlist/sold-out state). |
| 5 | Multi-sponsor regression coverage | `tests/sponsors.test.mjs` | Tests single-sponsor lifecycle and category conflict, not 3 simultaneous active sponsors. | Add a multi-sponsor regression test verifying 3 active founding partners render simultaneously across `/`, `/partners/`, `/partners/<slug>/`, and `/tow-report/<slug>/` with distinct tracking/links and independent expiry. |

> **Scope note:** Per approval boundaries, **none of the architectural changes above have been implemented in this documentation PR.** Implement them in a single small, dedicated PR before onboarding Founding Partner #2.

---

## 2. Sponsor Configuration Template (`sponsors.json`)

All sponsor records live inside the `"sponsors"` array in `/sponsors.json`. **Never overwrite an existing sponsor entry** — append new objects to `"sponsors"`.

### Copy-Paste JSON Template

```json
{
  "slug": "example-partner",
  "name": "Example Partner",
  "company": "Example Performance LLC",
  "tier": "founding_trackside_partner",
  "category": "race fuel and additives",
  "payment_status": "paid",
  "reservation_status": "reserved",
  "branding_activation_status": "pending_final_approval",
  "term_months": 12,
  "activation_date": "2027-01-15",
  "expiry_date": "2028-01-15",
  "renewal_reminders_days_before_expiry": [60, 30],
  "assets_approved": false,
  "chad_activation_approved": false,
  "website": "https://examplepartner.com/",
  "logo": "/assets/example-partner/example-partner-logo.png",
  "banner": "/assets/example-partner/example-partner-banner.jpg",
  "banner_qr": "/assets/example-partner/example-partner-banner-qr.jpg",
  "banner_width": 1600,
  "banner_height": 709,
  "banner_alt": "Example Partner by Example Performance LLC — sponsored placement",
  "description": "Example Partner describes its offering as race fuel, methanol, and trackside delivery across the Gulf South.",
  "preferred_language_attributed_to_sponsor": [
    "Consistent race fuel",
    "Trackside delivery",
    "Built for bracket racers"
  ],
  "founding_note": "As a Founding Trackside Partner, Example Partner helps keep verified Gulf South race information free for racers.",
  "placements": [
    "homepage",
    "tow_report_web",
    "partner_profile",
    "partners_directory"
  ],
  "utm": {
    "website": "https://examplepartner.com/?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=example_partner_founding_partner&utm_content=homepage",
    "partner_profile": "https://examplepartner.com/?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=example_partner_founding_partner&utm_content=partner_profile",
    "tow_report_web": "https://examplepartner.com/?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=example_partner_founding_partner&utm_content=tow_report_web",
    "newsletter": "https://examplepartner.com/?utm_source=gulf_south_drags&utm_medium=email&utm_campaign=example_partner_founding_partner&utm_content=tow_report_email",
    "facebook": "https://examplepartner.com/?utm_source=gulf_south_drags&utm_medium=social&utm_campaign=example_partner_founding_partner&utm_content=facebook_announcement"
  }
}
```

### Field Reference

| Field | Required Today | Purpose & Rules |
|---|---|---|
| `slug` | **Yes** | Lowercase URL-safe ID (`a-z`, `0-9`, `-`). Drives `/partners/<slug>/`, `assets/<slug>/`, and `data-sponsor="<slug>"`. Must be unique across `sponsors.json`. |
| `name` / `company` | **Yes** | Public brand name (`RevMind`) and legal/parent company (`Redstone Performance Nutrition`). |
| `category` | **Yes** | Exclusive category string (normalized lowercase + trimmed). `build.py` and `preflight.py` fail closed if two reserved/active sponsors share the same category. |
| `payment_status` | **Yes** | `"unpaid"` or `"paid"`. Payment confirmation is recorded separately from public activation. |
| `reservation_status` | **Yes** | `"reserved"` once category is held/paid; locks category exclusivity even while `branding_activation_status` is still pending. |
| `branding_activation_status` | **Yes** | Lifecycle state: `"pending_final_approval"` (zero public output), `"active"` (renders within `[activation_date, expiry_date]`), or `"expired"` (paid placements off; permanent recognition kept on `/partners/`). |
| `term_months` | **Yes** | Contract duration (`12` for Founding Trackside Partner). |
| `activation_date` / `expiry_date` | **Yes** (when active) | ISO `YYYY-MM-DD`, evaluated inclusively in Central Time (`America/Chicago`). Build fails if `expiry_date < activation_date` or missing while active. |
| `renewal_reminders_days_before_expiry` | **Yes** | Standard `[60, 30]` schedule for renewal outreach. |
| `assets_approved` / `chad_activation_approved` | **Yes** | Both must be `true` before `branding_activation_status: "active"` will build. Fail-closed gate. |
| `website` | **Yes** | Clean base homepage URL (fallback only). |
| `banner` / `banner_qr` | **Yes** | Repo-relative paths under `/assets/<slug>/`. `banner` (no QR) is used on web placements; `banner_qr` (with QR) is used in email & Facebook. Both must exist on disk before activation (`preflight.py` fails closed if missing). Recommended JPEG size: `1600×709` (or matching aspect ratio), 50 KB–250 KB. |
| `preferred_language_attributed_to_sponsor` | **Yes** | Approved sponsor-attributed phrases only. Never add unapproved health, safety, or performance claims; always attribute claims to the sponsor, not Gulf South Drags. |
| `utm` (`website`, `partner_profile`, `tow_report_web`, `newsletter`, `facebook`) | **Yes** | Outbound promotional destination URLs. **If the sponsor supplies an official tracking URL (like RevMind), preserve every query parameter verbatim** across all outbound placement keys. Otherwise use distinct channel UTMs. |
| `tier`, `logo`, `banner_width`, `banner_height`, `banner_alt`, `description`, `founding_note`, `placements` | Optional today *(used once multi-sponsor refactor is approved)* | Forward-compatible fields for non-supplement partners and multi-sponsor rendering without touching `build.py`. |

---

## 3. Permanent Same-Day Onboarding SOP

### Exact Repository Paths

- Sponsor config: `sponsors.json`
- Sponsor artwork directory: `assets/<slug>/`
  - Web banner (no QR): `assets/<slug>/<slug>-banner.jpg`
  - Email / Facebook banner (with QR): `assets/<slug>/<slug>-banner-qr.jpg`
  - Optional logo: `assets/<slug>/<slug>-logo.png`
- Sponsor activation pack doc: `docs/sponsors/<slug>-activation.md` (use `docs/sponsors/revmind-activation.md` as the template for email HTML snippet, Facebook draft, and monthly report template)
- Site generator: `build.py`
- Stylesheet: `assets/style.css`
- Build & link validator: `preflight.py`
- Regression tests: `tests/sponsors.test.mjs`, `tests/lead.test.mjs`, `tests/share.test.mjs`
- Generated output (never edit by hand): `site/`
- CI / deploy workflows:
  - PR build check: `.github/workflows/build-site.yml`
  - Production deploy on `main`: `.github/workflows/main.yml`
  - Daily Central Time activation/expiry rebuild: `.github/workflows/daily-rebuild.yml`

### Step-by-Step Procedure

#### Phase A — Intake & Verification (Before Editing Repo)
1. Confirm with Chad:
   - Payment received (`$350` for 12-month Founding Trackside Partner, or agreed term).
   - Exclusive category agreed and does not overlap any existing `reserved`/`active` category in `sponsors.json`.
   - Start date (`activation_date`) and end date (`expiry_date`, Central Time).
   - Approved creative artwork (non-QR web banner + QR email/social banner) and approved attributed copy.
   - Official outbound destination / tracking URL.
2. **Verify the destination URL live (read-only)** before committing:
   - Confirm HTTP `200 OK`, final landed URL, and that all query parameters remain intact.
   - If the URL links to a product page with `variant` or `selling_plan` parameters, inspect the preselected variant and purchase option (e.g., flag if a recurring subscription is preselected by default) and report any storefront discrepancies to Chad.

#### Phase B — Prepare Branch, Assets & Config
```bash
# 1. Sync main and create a scoped branch
git fetch origin main
git checkout -b gsd-YYYY-MM-DD-<slug>-activation origin/main

# 2. Add approved, web-optimized banner JPEGs (50 KB–250 KB each; artwork preserved, resize/compress only)
mkdir -p assets/<slug>
# Copy <slug>-banner.jpg (no QR) and <slug>-banner-qr.jpg (QR) into assets/<slug>/
```
3. Append the new sponsor object to `sponsors.json` (do **not** alter existing sponsor entries):
   - Keep `branding_activation_status: "pending_final_approval"`, `assets_approved: false`, `chad_activation_approved: false` until Chad gives final go-live sign-off, **or** set `"active"` + `true`/`true` + confirmed `[activation_date, expiry_date]` once Chad approves activation.
   - Because activation is Central Time gated, you can merge an approved sponsor **before** `activation_date` safely — `daily-rebuild.yml` (`07:00 Central`) will publish it automatically on `activation_date`.
4. Create `docs/sponsors/<slug>-activation.md` modeled on `docs/sponsors/revmind-activation.md`, including:
   - Term, category exclusivity, approved assets, and attributed language rules
   - Ready-to-paste Tow Report email HTML snippet (using `https://gulfsouthdrags.com/assets/<slug>/<slug>-banner-qr.jpg`, `rel="sponsored noopener"`, exact tracking URL)
   - Draft Facebook announcement (**DO NOT POST without Chad approval**)
   - Monthly sponsor report template (verified metrics only; unknown is not zero)

#### Phase C — Build, Validate & Test Locally
```bash
# 1. Build and run preflight for today
python3 preflight.py --root .

# 2. Simulate pre-activation (day before start, Central Time), active start date, and post-expiry date
GSD_BUILD_NOW=YYYY-MM-DDT05:59:59Z python3 preflight.py --root .   # 23:59:59 CST day before -> must stay hidden
GSD_BUILD_DATE=YYYY-MM-DD python3 preflight.py --root .            # activation_date -> must render live
GSD_BUILD_DATE=YYYY-MM-DD python3 preflight.py --root .            # expiry_date + 1 -> must auto-expire cleanly

# 3. Restore build for current date
python3 preflight.py --root .

# 4. Run full regression suite
node --test tests/sponsors.test.mjs tests/lead.test.mjs tests/share.test.mjs

# 5. Preview locally on desktop (1280x900) and mobile (390x844)
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

#### Phase D — Open PR, Wait for Approval & Deploy
```bash
git add sponsors.json assets/<slug> docs/sponsors/<slug>-activation.md site tests/sponsors.test.mjs
git commit -m "Activate <Sponsor Name> Founding Trackside Partner (<activation_date>..<expiry_date>)"
git push -u origin gsd-YYYY-MM-DD-<slug>-activation

gh pr create \
  --repo blazinrep/gulfsouthdrags \
  --base main \
  --head gsd-YYYY-MM-DD-<slug>-activation \
  --title "Sponsor: <Sponsor Name> Founding Trackside Partner activation" \
  --body "Summary, QA results, and live URL verification..."
```
1. Wait for green CI (`Build generated site/build` + `Cloudflare Pages` preview).
2. Share preview URL and QA verification with Chad for approval. **Never merge without approval.**
3. After Chad approves and merges:
   ```bash
   gh run list --repo blazinrep/gulfsouthdrags --branch main --limit 3
   gh run watch <run-id> --repo blazinrep/gulfsouthdrags --exit-status
   ```
4. Verify live production (`https://gulfsouthdrags.com`) against the Reusable QA Checklist below.

---

## 4. Reusable Sponsor QA Checklist

Run this checklist for every new sponsor activation, update, or renewal before requesting merge approval, and repeat live production checks immediately after deploy.

### Promised Advertising Placements
- [ ] **Homepage (`/`)**: Sponsored label (`Sponsored · Founding Trackside Partner`), linked non-QR banner capped at `650px` on desktop, attributed disclaimer + `/partners/<slug>/` link.
- [ ] **Partners directory (`/partners/`)**: `.founding-partner-card` renders with non-QR artwork, exclusive category badge, attributed copy, **View sponsored partner profile →**, and **Visit \<Sponsor\>** CTA.
- [ ] **Dedicated partner profile (`/partners/<slug>/`)**: Live (HTTP `200`), listed in `site/sitemap.xml`, shows non-QR banner, attributed claims only, prominent CTA, founding recognition, and editorial independence note.
- [ ] **Weekend Tow Report web editions (`/tow-report/edition-1/` … latest)**: Non-QR banner renders on every edition immediately below `#share-tow-report` with no layout collision.
- [ ] **Weekend Tow Report email snippet**: Ready in `docs/sponsors/<slug>-activation.md` using the live hosted QR banner URL (`https://gulfsouthdrags.com/assets/<slug>/<slug>-banner-qr.jpg`) and exact tracking URL.
- [ ] **Facebook announcement draft**: Ready in `docs/sponsors/<slug>-activation.md` (marked draft-only; not posted without Chad approval).

### Existing Sponsor Preservation & Category Exclusivity
- [ ] **Existing sponsors untouched**: RevMind (and any other active/expired sponsors) still render on `/`, `/partners/`, `/partners/revmind/`, and `/tow-report/edition-*/` with unchanged artwork, copy, and tracking URLs.
- [ ] **Category exclusivity verified**: New sponsor's normalized `category` does not conflict with any reserved/active sponsor; `preflight.py` passes with zero category conflict errors.
- [ ] **Pricing & editorial independence preserved**: `$350 upfront for 12 months` pricing and editorial independence wording remain unchanged (unless explicitly approved by Chad).

### Tracking URLs, Sponsored Attributes & Live Destination
- [ ] **Exact URL preservation**: Every outbound promotional link matches the sponsor-supplied tracking URL verbatim (all query parameters intact, properly HTML-escaped as `&amp;` in attributes).
- [ ] **Sponsored attributes**: Every external sponsor link carries `rel="sponsored noopener" target="_blank"`.
- [ ] **Artwork separation**: Web pages use ONLY non-QR `banner`; email & Facebook snippets use QR `banner_qr`.
- [ ] **Live destination check (read-only)**: Destination returns HTTP `200 OK`, preserves query parameters, selects expected product/variant, and any default subscription (`selling_plan`) or storefront quirk is documented for Chad.

### Consent-Aware Analytics
- [ ] **Consent DENIED**: Zero Google scripts appended, `window.gtag` remains `undefined`, and zero `sponsor_impression` or `sponsor_click` events fire.
- [ ] **Consent GRANTED / NOT_APPLICABLE**: `sponsor_impression` fires once per banner on viewport intersection (including async Funding Choices race via `gsd:analytics-ready`) and never duplicates.
- [ ] **Click tracking**: `sponsor_click` fires with exact `sponsor`, distinct `placement` (`homepage`, `tow-report-web`, `partner-profile`, `partner-profile-cta`, `partners-directory`, `partners-directory-cta`), and exact `link_url`.

### Desktop & Mobile Presentation
- [ ] **Desktop (`1280×900`)**: Zero horizontal overflow (`scrollWidth <= innerWidth`), all sponsor images load (`HTTP 200`, `naturalWidth > 0`), 650px homepage/Tow Report banner cap preserved, `/partners/` card renders cleanly side-by-side.
- [ ] **Mobile (`390×844`)**: Zero horizontal overflow, `/partners/` card stacks cleanly into 1 column with full-width buttons, no button text clipping, Tow Report `#share-tow-report` and sponsor banner stack cleanly.

### Tow Report Integration & Automated Tests
- [ ] `python3 preflight.py --root .` prints `PREFLIGHT: PASS` with exact expected page count and `broken internal links: 0`.
- [ ] `node --test tests/sponsors.test.mjs tests/lead.test.mjs tests/share.test.mjs` passes 100%.
- [ ] Tow Report `#share-tow-report` controls and issue-specific `og:*` / `twitter:*` metadata remain intact on every edition.

### Production Deployment
- [ ] `Deploy GulfSouthDrags` workflow completes with `success` on `main`.
- [ ] Live HTTPS checks confirm HTTP `200`, exact tracking URLs, `rel="sponsored noopener"`, non-QR banners, and live `/assets/founding-trackside-partner.pdf` intact across `https://gulfsouthdrags.com`.

---

## 5. Sponsor Lifecycle Procedures

Every lifecycle change affects **only the target sponsor object** in `sponsors.json` (and its own `assets/<slug>/` folder). Never modify other entries in `"sponsors"`.

### A. Add a Sponsor (Pre-Staging / Reserved Before Launch)
1. Append the new sponsor to `sponsors.json` with:
   - `payment_status: "paid"` (once confirmed), `reservation_status: "reserved"`
   - `branding_activation_status: "pending_final_approval"`
   - `assets_approved: false`, `chad_activation_approved: false`
2. Run `python3 preflight.py --root .` — confirms category exclusivity is locked immediately while **zero** public banners, `/partners/<slug>/` page, `/partners/` naming, or `site/assets/<slug>/` files are published.
3. Open PR for review.

### B. Activate a Sponsor (Start of Term)
1. Commit approved `assets/<slug>/<slug>-banner.jpg` and `assets/<slug>/<slug>-banner-qr.jpg`.
2. Update the sponsor's record in `sponsors.json`:
   - `branding_activation_status: "active"`
   - `activation_date: "YYYY-MM-DD"`, `expiry_date: "YYYY-MM-DD"` (Central Time)
   - `assets_approved: true`, `chad_activation_approved: true`
   - Verified `utm` URLs.
3. Run `python3 preflight.py --root .` + `node --test tests/sponsors.test.mjs tests/lead.test.mjs tests/share.test.mjs`.
4. Open PR → get Chad approval → merge. If merged prior to `activation_date`, placements remain hidden until `00:00 Central` on `activation_date` and go live on the `07:00 Central` (`13:00 UTC`) daily rebuild.

### C. Update an Active Sponsor (URL, Creative, or Copy Change)
1. Create a branch off `origin/main` (`gsd-YYYY-MM-DD-<slug>-update`).
2. Update only the target sponsor's `utm` URLs, `assets/<slug>/*.jpg`, `preferred_language_attributed_to_sponsor`, or `docs/sponsors/<slug>-activation.md`.
3. Verify any new URL live (read-only), rebuild with `python3 preflight.py --root .`, run full regression tests, and confirm all other active sponsors remain unchanged.
4. Open PR → obtain approval → merge → verify live production.

### D. Renew a Sponsor
1. At `expiry_date - 60 days` and `expiry_date - 30 days`, Chad conducts priority renewal outreach (manual step).
2. Once renewal payment and terms are confirmed by Chad:
   - Update `expiry_date` in `sponsors.json` to the new end date (e.g., `+12 months`) and update `term_months` / `docs/sponsors/<slug>-activation.md` accordingly.
   - Keep `branding_activation_status: "active"` so paid placements continue with zero interruption.
3. Run `python3 preflight.py --root .` + regression tests → PR → approval → merge.

### E. Expire a Sponsor (End of Term — Automatic)
- **Automatic behavior:** On `expiry_date + 1 day` Central Time, `.github/workflows/daily-rebuild.yml` (`13:00 UTC` / `07:00 Central`) rebuilds and deploys `site/`:
  - Paid homepage and Tow Report banners stop automatically.
  - `/partners/<slug>/` is removed from `site/` and `sitemap.xml` with `broken internal links: 0`.
  - `/partners/` automatically switches that sponsor from `.founding-partner-card` to `.founding-partner-retired` (permanent founding recognition text only — no paid artwork, no external link, no profile link, no tracking script).
  - All other active sponsors remain completely unaffected.
- **Manual follow-up outside repo:** Remove the expired sponsor's email snippet from future Weekend Tow Report broadcasts and stop monthly Facebook spotlights. Note that `load_sponsors()` / `preflight.py` keep the sponsor's category held during priority renewal until `branding_activation_status` is set to `"expired"` and `reservation_status` is set to `"released"` in `sponsors.json`.

### F. Remove or Offboard a Sponsor (Cancellation / Early Termination)
1. Create a branch off `origin/main` (`gsd-YYYY-MM-DD-<slug>-offboard`).
2. Choose the approved offboarding mode:
   - **Keep permanent founding recognition (no paid ads):** Set `branding_activation_status: "expired"` and `reservation_status: "released"` (frees the exclusive category for a new sponsor while preserving historical recognition on `/partners/`).
   - **Complete removal (e.g., refund/cancellation before launch):** Delete the sponsor's object from `sponsors.json`, remove `assets/<slug>/` if creative should not remain in the repo, and update `docs/sponsors/<slug>-activation.md` with the cancellation note.
3. Run `python3 preflight.py --root .` (must report `broken internal links: 0`) and `node --test tests/sponsors.test.mjs tests/lead.test.mjs tests/share.test.mjs`.
4. Confirm all remaining active sponsors render untouched → open PR → approval → merge → verify production.

---

## 6. Remaining Manual Steps (Outside Automated Pipeline)

Even after the 3-partner architectural refactor in Section 1 is approved and completed, the following operational steps intentionally remain human-owned:

1. **Commercial & Payment Confirmation (Chad):** Confirming category fit, collecting payment, and granting explicit `chad_activation_approved` and PR merge approval.
2. **Creative Intake & Optimization:** Receiving sponsor artwork, ensuring non-QR (web) and QR (email/social) variants exist, resizing/compressing to 50 KB–250 KB JPEGs without altering artwork, and confirming sponsor sign-off (`assets_approved`).
3. **Sponsor Destination URL Review:** Live read-only check of any sponsor-supplied tracking URL (checking redirects, variants, `selling_plan` subscription defaults, and storefront copy).
4. **Weekend Tow Report Email Broadcast (Resend):** Manually inserting/removing the sponsor's HTML email snippet from `docs/sponsors/<slug>-activation.md` in each email issue sent during the active term.
5. **Monthly Facebook Spotlights:** Drafting and securing Chad's approval before publishing each monthly Facebook promotional post.
6. **Monthly Performance Reporting:** Pulling verified GA4 (`sponsor_impression`, `sponsor_click`), Tow Report send counts, and Meta Page metrics into the monthly report template.
7. **Renewal Outreach (`-60d` / `-30d`):** Tracking renewal dates (recorded in `sponsors.json` and `docs/sponsors/<slug>-activation.md`; not yet wired to automated calendar/email reminders).
