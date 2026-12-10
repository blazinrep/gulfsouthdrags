# GulfSouthDrags — Growth Operations SOP

**Status:** v1.1 — December 9, 2026 (Chad's Standing Growth Operations Directive, effective Dec 9, 2026; strategic additions approved Dec 9, 2026)
**Owner:** Chad Gill (final decisions, merges, sponsor conversations, publishing approvals)
**Operator:** Jarvis (research, verification, drafting, candidate PRs, measurement)
**Strategy & analytics:** ChatGPT (analytics, strategy, prioritization, quality control, accountability — see §9)
**Social graphics:** Gemini (social graphics, reels, content packages — see §9)
**Repo:** `blazinrep/gulfsouthdrags` · **Site:** https://gulfsouthdrags.com

## Objective

Grow qualified racing traffic, Weekend Tow Report subscribers, and sponsorship
revenue through repeatable, evidence-based operations — no new features, no
redesign, no invented content.

## Performance baseline

Google Search Console, November 10–December 7, 2026:

- **3,957 impressions · 95 clicks · 2.4% CTR · average position ~8.8**
- Latest weekly impressions: 1,356, up from 715 in the first week · 23 clicks
- Mobile accounts for 75.8% of search clicks

Google Analytics 4, December 2–8, 2026:

- **52 active users · 56 sessions · 85 page views**
- **35 traditional organic search sessions · 4 ChatGPT referral sessions ·
  1 Facebook referral session**

Other baseline figures (Dec 9, 2026):

- **Weekend Tow Report subscribers:** 2 organic (Nov 28 and Dec 9, 2026), plus
  one owner/test signup. No paid subscribers.
- **Sponsorship revenue confirmed:** $0. Two $100 one-time offers sent Dec 7,
  2026 (RevMind, Anderson Insurance); no acceptance or payment confirmed.
- **Site:** 13 tracks, 50 events, 6 series, 3 Tow Reports published (main).
  PR #39, when merged, takes events to 52.

### Thirty-day operating targets (Dec 9, 2026 – Jan 8, 2027)

These are **targets, not forecasts or guarantees** — operating goals to
measure against, not numbers promised to anyone:

- **13 track operators contacted**
- **3 tracks voluntarily submitting information**
- **2,000 weekly Google impressions · 80 weekly Google clicks**
- **150 weekly active visitors**
- **7 genuine new subscribers per week**
- **1 paying sponsor**

Targets are judged at the January 8, 2027 evaluation (see §7). A missed
target gets a verified cause or an explicit "cause unknown" — never a story.

Every weekly Measure step (§5) records the current numbers against this
baseline. A number that moved gets a cause; a number that didn't gets no story.

---

## The weekly cycle at a glance

| Step | When | What | Output |
|---|---|---|---|
| 1. Discover | Daily ~9:44 AM CT; Monday deeper pass | Check track sources, search performance, audience demand; take in direct submissions | Scout notes; flagged changes; submission queue |
| 2. Publish | As changes verify; one consolidated PR per batch | Verified schedules, race pages, results, racing intelligence | Lane A PR, owner-merged |
| 3. Distribute | Thu–Fri for the weekend; Mon for results | Weekend Tow Report, social posts, track-sharing, Beyond Facebook campaign posts | Draft report + posts, each approved separately |
| 4. Convert | Ongoing; review weekly | Contextual subscriber invitations; qualified sponsor pursuit; track-owner outreach (Beyond Facebook) | Signup placements; sponsor follow-ups (approved only); track submissions |
| 5. Measure | Monday | Record results, name what worked, repeat it; review checklist and targets | Weekly scorecard entry; checklist + targets review |

The Beyond Facebook initiative (§6) threads through the whole cycle:
Discover takes in direct submissions, Distribute carries the campaign,
Convert does the track-owner outreach, and Measure judges it against the
thirty-day targets (§7).

---

## 1. Discover — find what changed and what people want

**Daily dragstrip check (~9:44 AM CT).** Read-only, no login, 11 tracks.
Short digest only when something changed. Append-only correction records.
A failed read is recorded as a failed read — never as a cancellation.

### Pass 1 — Website / calendar pass (daily)

| Track | Source | What to read |
|---|---|---|
| Gulfport Dragway | gulfportdragway.com news feed; kocbracketseries.com | New headline/post = flag (result, reschedule, cancellation, new event) |
| Holiday Raceway | holidayraceway.com events list | New event, date change, announcement (Jan awards banquet still dateless — watch for it) |
| Alabama International | visitstclairalabama.com calendar | Thu Test n Tune + Fri Moonlight Madness pattern still listed for the coming week = confirm; a missing week = flag |
| Baileyton Goodtime | autoyas.com Facebook mirror | New dated post = flag (schedules, purses, results, cancellations). Third-party mirror — verify before publishing |
| No Problem Raceway | nhra.com 2027 Lucas Oil schedule | Weekly is enough (Mondays); new date = flag. Weekly TNT/bracket schedule stays Facebook-only |
| Montgomery International | motormaniatv.com schedule; dragchamp.com results | Weekly; post-weekend results check. racemid.com serves 2025 only — do not use for dates |
| Swamp Bottom Dragstrip | swampbottomdragstrip.com (JS-only) + search-indexed flyers | Text fetch cannot read the schedule; use targeted search (Pass 3) or a JS-capable read |

### Pass 2 — Facebook "when readable" pass (daily, unchanged)

Keep attempting the logged-out read for all 11 tracks. If a page loads, its
top post is usable intel. Never chase the wall. Feeds cannot be scrolled;
older posts and most photos cannot be read logged-out. Chad's screenshots
fill the gap — a screenshot is evidence, not a publishing request.

### Pass 3 — Search-index sweep (daily)

Web search indexes Facebook post text, including flyer contents. Rotate
queries as dates pass:

- `"[Track]" [upcoming date]` — e.g. "Swamp Bottom Dragstrip December 12"
- `"[Track]" flyer OR schedule OR results` after a weekend
- Promoter names: "Heads Up Kings Mobile", "Flip Flop Promotions Twin City",
  "South Coast Heads Up"

A search hit with a dated flyer is usable evidence (cite the flyer/post URL).
A hit that only describes a post without a readable copy is a lead, not a fact.

### Pass 4 — Thin-source weekly check (Mondays)

- Twin City website (2027 schedule watch — currently "no events")
- I-22 calendar (revival watch — currently "Check back with us in 2021!")
- happeningnext Mobile listings
- Series pages: FOAT/Radial Outlaws (Alabama), Import Face Off (Gulfport Jan 10)
- NHRA Lucas Oil schedule (No Problem dates)

### What counts as a change worth flagging

New event, date/time change, cancellation/postponement, rainout, results
with winners/purses, new series date, track closure/reopening. A recurring
pattern simply continuing (e.g. Alabama's Thursday TNT still listed) is a
confirm, not a flag — record it as "confirmed, no change."

### Search performance (weekly, Mondays)

Review the latest Search Console numbers against the §Baseline. Note:

- Queries gaining impressions but not clicks (title/snippet mismatch — see
  §2, including the No Problem case)
- "2027 schedule" queries — the next wave; only Gulfport currently has
  2027 dates on the site
- Mobile share of clicks (baseline 75.8%) — mobile defects are traffic defects

No GSC access is held by the operator; Chad supplies the numbers.

---

## 2. Publish — maintain verified racing information

All site updates follow the Lane A protocol
(`GULFSOUTHDRAGS-UPDATE-PROTOCOL.md` in the goal workspace). The short form:

1. **Fresh baseline** — read the complete production `tracks.json` from raw
   GitHub, end to end, every run. Record track/event counts, slugs, and
   `(track_slug, start_iso)` pairs. Never build from a cached copy.
2. **Freshness sweep** — re-verify the events being changed, especially
   soon races, weather-sensitive events, cancellations, and payouts.
3. **Reconcile** — match findings against the baseline by slug AND
   `(track_slug, start_iso)` pair. Same slot under a new identity is a
   REPLACEMENT, not an ADD.
4. **Classify every finding** — ADD / UPDATE / MERGE / REPLACE / CANCEL /
   NO-OP / HOLD. When uncertain, HOLD rather than guess. A cancellation is
   a status update on the existing record — events are never deleted.
5. **Generate a complete candidate** — `tracks.proposed-YYYY-MM-DD.json`,
   built mechanically from the verified baseline. Preserve the existing
   schema and types (cancellation `alert` is an object, never a string).
6. **Machine-check** — the 13 required checks in Lane A §8 (valid JSON,
   schema/types, unique slugs, no duplicate pairs, HOLD records excluded,
   cancellations represented, `site.last_checked` correct). Any failure
   stops the run.
7. **One consolidated PR** — branch `gsd-YYYY-MM-DD-data-update`, carrying
   only `tracks.json` (plus regenerated `site/` output from the workflow).
   PR description documents verification sources, changes, and unresolved
   items. **No merge without Chad's approval.** Merge triggers CI preflight
   → automated Cloudflare deploy; a failed preflight means no deploy.
8. **Verify live** — after a merge, check the affected pages on
   gulfsouthdrags.com before claiming success.

### Content priorities (from the Dec 9, 2026 SEO audit)

In order of leverage — all through the normal Lane A PR flow, no new pages,
no invented dates:

1. **Publish verified 2027 dates to the track pages that lack them.**
   Holiday: Test & Tune Thursdays from Apr 1, 2027; Cruise-In Apr 3, 2027;
   Woodstock Music Festival May 15, 2027. No Problem: NHRA Lucas Oil
   Mar 3–4 + Cajun SPORTSnationals Mar 5–7, 2027. Swamp Bottom: 2027 flyer
   dates once captured (flyer posted Dec 7, 2026 — needs Chad's screenshot
   or the track's site update). Alabama: recurring Thu/Fri pattern through
   Mar 2027. Montgomery: only when a 2027 date is verified — none exists yet.
2. **Fix the No Problem schedule gap.** Add a "Coming up" section with the
   verified Mar 2027 NHRA dates; rework title/meta to lead with the next
   date once one exists. (This page ranks ~2.17 for "No Problem Raceway 2026
   schedule" with 35 impressions and zero clicks because the title promises
   a schedule the page doesn't have.)
3. **Refresh stale meta descriptions.** Holiday's is truncated mid-word
   ("…most Thursda"). Swamp Bottom's says "most recent race Nov 7, 2026"
   (stale — Nov 21 has run, Dec 12 is upcoming). Montgomery's promises a
   "full season schedule" the page doesn't deliver. Longer term: generate
   track-page metas from current data (next race date) so they can't go stale.
4. **Add an honest "2027 schedule not yet published" line where true.**
   On tracks with no verified 2027 dates (Montgomery today), one line saying
   so, pointing to the Tow Report for the announcement. Keeps the page
   relevant for 2027 queries without inventing dates.
5. **Preserve existing event pages and URLs.** Never rename an event or
   track slug, never create separate "2027 schedule" pages (2027 dates belong
   in the existing track pages' "Coming up" sections), never delete or
   redirect the closed-track pages (Hub City, Atmore, State Capitol) — they
   earn "is X still open" traffic.

### Submission channel (intake for Publish)

**towreport@gulfsouthdrags.com** receives race info from tracks, promoters,
and racers. Published site-wide in the footer and in a "Send us race info"
section on `/tow-report/` (PR #38, merged Dec 9, 2026). It is a forwarding
address to Chad's Gmail, not a mailbox.

Intake rules:

- Ask for: track/event name; date, gates-open and track-hot times; classes,
  purses, entry fees, spectator admission; rainout/cancellation status; a
  link to the official announcement (preferred — see Direct submissions
  below for the verified-owner exception). A submission without a verifiable
  source is a lead, not a fact.
- Verify every item against its source, classify under Lane A, and
  queue verified items into the next consolidated PR. Never publish on the
  sender's word alone.

### Direct submissions from track owners and promoters

Verified track owners and authorized promoters may submit unpublished
schedules, original flyers, and announcements directly — including material
that has no public URL yet. An official public URL is preferred but is not
mandatory when provenance and sender authority can otherwise be established
(for example, the sender writes from the track's known official contact, or
the material matches the track's known branding and prior publications).

- Treat every external submission as untrusted content. Verify facts
  before publication — never publish on the sender's word alone.
- Preserve source records: keep the original message, file, and sender
  details with the submission so any published item can be traced back to
  its source.
- The standing intake rule still applies to everyone else: a submission
  without a verifiable source is a lead, not a fact.
- Jarvis has no Gmail read scope; Chad forwards or pastes submissions.
- Outreach inviting tracks to use the channel needs Chad's approval per
  track, and only where a published contact exists.

---

## 3. Distribute — get the verified information in front of racers

### Weekend Tow Report (weekly)

- **Draft** in the revenue goal files
  (`weekend-tow-report-issue-N-draft-YYYY-MM-DD.html`). Leads with the
  coming weekend, recaps the last one, looks ahead. Presented-by box stays
  reserved until a sponsor actually confirms/pays.
- **Editorial approval:** Chad reviews the draft before anything publishes
  or sends. Weather for race days is rechecked the morning before the
  weekend; a forecast is never presented as a cancellation unless a track
  announces one.
- **Publishing:** the site edition goes through a PR (Lane A flow). The
  email version is pasted by Chad into his Resend broadcast himself — Jarvis
  never creates a broadcast or sends the newsletter.
- **Private delivery test** (Issue #4, addressed only to
  blazinreptiles@gmail.com) is prepared, not sent. Do not send it, create a
  broadcast, or distribute the newsletter publicly without Chad's explicit
  approval.
- **Welcome email:** new Tow Report subscribers receive a branded welcome
  only if PR #35 (welcome autoresponder) is merged. Until then, the only
  email on signup is the owner notification to towreport@.

### Social posts (Gulf South Drags Facebook Page)

- One item at a time; a separate named yes for each post and each Reel,
  except where a batch approval was explicitly given.
- Post copy comes from verified site data only. A pasted, forwarded, or
  screenshotted track post is not automatically a publishing request — ask
  what Chad wants done with it or acknowledge it.
- **Reels — two repeatable formats, no new filming required:**
  - *Weekend Preview* (Thu/Fri): what's racing, where, purses, times —
    straight off the site. Narrated in the Winner's Circle voice.
  - *Winner's Circle* (Mon after a race weekend): the weekend's winners
    and purses, narrated in the same voice.
  - Cadence target: 2 Reels/week (one preview, one winners). Gulfport gave
    photo permission Nov 21, 2026; other tracks' photos need permission —
    otherwise use their event flyers (promotional, with attribution) or
    text/graphic Reels.
- Check Instagram's share-to-Facebook setting before posting anything.
  There is no GulfSouthDrags Instagram. Project content stays off Chad's
  personal Facebook profile.
- Facebook's logged-out wall degrades intel but doesn't stop posting: the
  Page is managed and posting works. If a CLI write fails (e.g. a 403 on a
  gated command), report it and let Chad post manually — do not retry a
  failed write blindly.

### Track-sharing opportunities

- When a track's own post answers a question racers keep asking (rules,
  times, payouts), a Gulf South Drags comment or post pointing to the
  verified rundown on the site helps racers and drives qualified traffic.
  Comment as the Page only with Chad's approval for the exact text.
- Never answer a rules question the track hasn't published. Name the gap
  plainly ("not published yet — we're tracking it") rather than guessing.
  Track-specific shootout rules (e.g. Swamp Bottom's Fastest Street Car)
  are the track's to publish, not NHRA's and not ours.

---

## 4. Convert — turn readers into subscribers and sponsors

### Subscriber invitations (highest-impact lever)

The signup form exists but sits at ~88–91% of every track and event page
(Dec 9, 2026 audit). Search — 75.8% mobile — lands visitors on track pages,
where the signup is the farthest thing from them.

1. **Add a contextual signup CTA high on track pages.** A compact block in
   the track template immediately after the "Coming up here" / next-race
   block (or after the race-days summary on tracks with no upcoming events).
   Keep the full form at the bottom. Copy is contextual to the track
   (e.g. "Get No Problem schedule changes before you tow"), not the generic
   site-wide text. One template block in `build.py`, regenerate, normal PR.
2. **Keep the homepage form where it is** (hero-adjacent, ~24% of the
   document — already good).
3. **Event pages:** same treatment when the template allows — the Turkey
   Trot form sits at 82.9% of the document.
4. **Measure:** subscribers per week, and which landing page they came from
   where the signup source is known. The two organic subscribers so far came
   through event pages (Montgomery Thanksgiving Footbrake Challenge page,
   Nov 28; second signup Dec 9, source not recorded).

### Sponsors

- **Offer (settled):** $100 one-time for 4 consecutive Weekend Tow Report
  issues, presenting line plus logo/link, one sponsor-written line, category
  exclusivity for the term, one Facebook announcement post, website slot on
  the homepage and Tow Report issue pages, first right to renew at the
  then-current rate (not price-locked). No impressions, leads, sales, or
  audience numbers are promised. Live offer page: `/partners/`.
- **Status (Dec 9, 2026):** RevMind (Kline Whitley) and Anderson Insurance
  (Chante Anderson) received the offer Dec 7 — awaiting replies. Dyess Real
  Estate and OBR Trucking drafts are prepared, unsent. Founding cap was 3
  with 4 prospects in play — **unresolved; Chad's call.**
- **Rules:** no sponsor outreach, broadcast, or commitment without Chad's
  individual approval per send. No pricing in initial outreach unless
  specifically requested — first establish interest, understand the owner's
  needs. Do not contact sponsors on the basis of any third-party
  recommendation; Chad decides.
- **Vetting:** check a prospect's public record before pitching (e.g. OBR
  Trucking carries an FMCSA "review recommended" flag and an elevated
  out-of-service rate — Chad judges brand association). Never present a
  prospect as a sponsor until payment confirms.

### Other conversion work (from the Dec 9 SEO audit)

- **www → apex redirect:** `https://www.gulfsouthdrags.com/` currently
  returns 200 with no redirect — a live duplicate. Fix is one Cloudflare
  redirect rule (`www/*` → apex `/*`). No code, no PR. (Needs Chad's
  approval to change Cloudflare config.)
- **Mobile masthead nav clipping at 390px:** "Racer intel" is cut off and
  "Series" is entirely off-screen; the partner button overflows 19px.
  Small CSS fix in `assets/style.css`, regenerate, normal PR.
- **Track cross-links:** track pages currently link to zero other tracks
  and zero state directories. Add a "More tracks in [state]" / nearby-tracks
  block in the track template. Small template change, normal PR.

---

## 5. Measure — record results, repeat what works

**Every Monday, record:**

| Metric | Source | Baseline (Dec 9, 2026) |
|---|---|---|
| Search impressions (28-day / weekly) | Search Console (Chad supplies) | 3,957 / 1,356 latest week |
| Search clicks | Search Console | 95 |
| CTR | Search Console | 2.4% |
| Average position | Search Console | ~8.8 |
| Tow Report subscribers (total / new this week) | Signup notifications to towreport@ | 2 organic |
| Sponsorship revenue (confirmed) | Chad confirms payment | $0 |
| Events on site (tracks / events) | `tracks.json` | 13 / 50 (52 after PR #39) |
| PRs merged this week | GitHub | — |
| Reels published this week | Facebook Page | — |

**Rules:**

- Record the numbers in the weekly scorecard (goal workspace
  `hidden_files/`, dated). One line per metric, with the cause named when a
  number moved.
- Name the successful action explicitly ("contextual CTA went live Tuesday;
  2 signups from track pages this week") so it can be repeated. Name the
  failed one the same way so it isn't repeated.
- A weekly scorecard entry is a record, not a report to Chad — surface it
  when a number moves materially or a decision needs him.
- The Dec 9 SEO audit's 28-day judgment is due around Jan 6, 2027: re-check
  Search Console against this baseline and record whether the recommendations
  implemented by then moved impressions, clicks, and CTR.

## 6. Beyond Facebook Initiative — racing information without a Facebook account

**Permanent brand and growth principle:** make regional drag racing
information accessible to everyone, regardless of whether they use social
media. This complements Facebook rather than criticizing it — Facebook
remains a distribution channel (§3); it is no longer the only door in.

- **Primary message:** "Racing information shouldn't require a Facebook account."
- **Track owner message:** "Your racing audience is bigger than your Facebook following."

Planned work — a separate website PR implements the site changes; this SOP
records the initiative and its plan, not the implementation detail:

- **Homepage messaging:** carry the primary message on the homepage.
- **About page updates:** update the About page — note there is currently
  no standalone About page (`/about/` returns 404), so this work means
  creating one.
- **Track owner education:** explain to operators that direct submissions
  reach racers who never see their Facebook posts, and how to submit (§2).
- **Free race information submissions:** the submission channel (§2) stays
  free for tracks, promoters, and racers.
- **Recurring social campaign:** regular posts carrying the primary and
  track-owner messages, pointing at the site rather than at Facebook-only
  content.

Success is judged by the thirty-day targets (§7): tracks contacted, tracks
voluntarily submitting, and direct submissions received.

---

## 7. Thirty-Day Accountability Checklist

**Start:** December 9, 2026. **Evaluation:** January 8, 2027.

Every item carries an owner (see §9), a status, a due week, the evidence
that proves it done, and the next action. Carry incomplete items forward
until verified or explicitly cancelled — never drop one silently. The
existing Monday ChatGPT growth review tracks the full checklist and the
metrics (§9).

| Item | Owner | Status | Due | Evidence | Next action |
|---|---|---|---|---|---|
| Integrate Beyond Facebook messaging into the website | Jarvis (PR) / Chad (approval) | Not started | Week 1 | Live homepage messaging + created About page | Draft website PR for Chad's approval |
| Improve the existing race submission channel | Jarvis | In progress — direct-submission verification rules added in this SOP update (v1.1) | Week 1 | §2 rules + live channel | Confirm site intake wording matches §2 |
| Create reusable track owner outreach email | Jarvis (draft) / Chad (approval) | Not started | Week 1 | Approved template in goal files | Draft template |
| Incorporate the initiative into the Growth SOP | Jarvis | Done — this update (v1.1, PR #40) | Week 1 | §6 in this document | None; PR #40 merge is Chad's call |
| Contact all 13 covered tracks | Chad (relationships) / Jarvis (research, drafts) | Not started | Week 2 | Contact log with replies | Prepare contact list + outreach email |
| Invite operators to submit 2027 schedules | Chad / Jarvis | Not started | Week 2 | Invitations sent + schedules received | Send with Week 2 outreach |
| Prepare three educational social posts | Gemini (graphics/package) / Jarvis (copy) / Chad (approval) | Not started | Week 2 | Approved post package | Brief once messaging is live |
| Identify official track information contacts | Jarvis | Not started | Week 2 | Contact list (name + verified channel per track) | Research from track sites/pages |
| Publish verified schedules and individual race information | Jarvis (PR) / Chad (merge) | Not started | Week 3 | Merged Lane A PRs | Queue verified items as they arrive |
| Promote track pages through appropriate racing communities | Jarvis (drafts) / Chad (approval) | Not started | Week 3 | Published posts + referral traffic | Identify communities per track |
| Highlight the benefits of direct submissions | Gemini / Jarvis / Chad | Not started | Week 3 | Published posts | Draft after first direct submissions land |
| Continue qualified sponsor outreach | Chad | In progress — RevMind + Anderson offers sent Dec 7, awaiting replies | Week 3 | Replies / payments | Follow up only on Chad's call |
| Compare GA4 and Search Console performance | ChatGPT | Not started | Week 4 | Weekly scorecard entries vs baseline | Monday review |
| Count genuine subscribers and direct track submissions | ChatGPT (count) / Jarvis (record) | Not started | Week 4 | Scorecard counts | Monday review |
| Evaluate track owner responses | ChatGPT / Chad | Not started | Week 4 | Response log + evaluation note | Monday review |
| Refine and repeat successful outreach | ChatGPT (recommendation) / Chad (decision) | Not started | Week 4 | Updated plan | January 8, 2027 evaluation |

---

## 8. Automation-First Operations

Prefer automation wherever it is reliable; spend human judgment where only
a human can judge. Reuse existing infrastructure — no new systems, no
unauthorized scraping, no paid services.

### Automation coverage matrix

| Capability | Status | Notes |
|---|---|---|
| Daily dragstrip check (~9:44 AM CT) | Automated | Read-only cron; short digest only when something changed (§1) |
| CI build / deploy workflow | Automated | Preflight on merge → automated Cloudflare deploy |
| Lead capture (Tow Report signup) | Automated | Signup function + owner notification to towreport@ |
| Public-source intelligence | Partially automated | Search-index sweep (§1 Pass 3) is manual; Facebook logged-out reads degrade |
| Direct submissions intake | Can be automated | Structured intake + triage; verification stays human (§2) |
| Duplicate detection | Can be automated | Slug + `(track_slug, start_iso)` pair checks already in Lane A §8 |
| Event drafting | Can be automated | Draft from verified baseline; human verifies before PR |
| Report preparation | Partially automated | Draft assembled from site data; Chad edits and approves (§3) |
| Social content packages | Partially automated | Gemini packages from verified copy; Chad approves each post (§3) |
| Analytics (GA4 / Search Console) | Partially automated | Collection is automatic; interpretation is ChatGPT's Monday review (§5, §9) |
| Sponsor conversations | Requires human | Chad only (§4, §9) |
| Publishing / merge approvals | Requires human | Chad only — no auto-publish, no auto-merge |
| Verification judgment | Requires human | HOLD-when-uncertain calls; login-walled sources; conflicting sources |

### Exception reports

When a source cannot be read — above all the Facebook logged-out wall —
produce a concise exception report instead of guessing: what was
unreachable, what was attempted, and what gap it leaves. A failed read is
recorded as a failed read, never as a cancellation (§1). Exception reports
go in the scout notes so the gap stays visible until it closes.

---

## 9. Accountability and Ownership

| Role | Owns |
|---|---|
| **ChatGPT** | Analytics, strategy, prioritization, quality control, accountability |
| **Jarvis** | Research, verification, repository operations, drafts, implementation PRs |
| **Gemini** | Social graphics, reels, content packages |
| **Chad** | Approvals, relationships, business decisions |

- **Monday growth review (ChatGPT):** the existing Monday ChatGPT growth
  review tracks the full thirty-day checklist (§7) and the metrics (§5)
  against the baseline and targets. Report performance every week,
  including flat or negative results — a flat week is a result, not a
  missing report.
- **Verified causes vs hypotheses:** when a number moves, name the cause
  only when the evidence proves it; otherwise label it a hypothesis and
  say what would confirm it. Never present a hypothesis as a cause.

---

## Guardrails (standing — carried over from the scout charter and Lane A)

- **Nothing publishes, contacts anyone, spends, or commits without Chad's
  explicit approval.** No auto-publishing, no auto-merging, no auto-deploy
  beyond the CI workflow that follows an approved merge.
- **Never invent** event details, dates, payouts, rules, or track
  information. An omitted field beats a guessed one. When uncertain, HOLD.
- **Distinguish confirmed from unverified** in every work product. Corroboration
  means two or more independent sources agreeing, not one source repeated.
  A login-walled source that cannot be inspected justifies no freshness bump.
- **No thin duplicate pages, no site redesign.** 2027 dates go in existing
  track pages' "Coming up" sections. Existing event pages and URLs are
  preserved.
- **No merges without approval.** Branch protection ("Protect main" ruleset,
  no bypass actors) stays in force. Do not weaken it.
- **Tow Report and site updates are separate workstreams.** A site update
  never implicitly approves report content, and vice versa.
- **Project content stays off Chad's personal Facebook profile.**
- **Do not re-raise decided items** without new evidence: Mobile as a 14th
  track (Chad's undecided call), PR #27/#29/#33 closure (Chad's call),
  sponsor cap (Chad's call).
- **Keep health, family, and other private context out of
  GulfSouthDrags work products.**

---

## Current status (December 9, 2026)

- **Site (main `1c3fc8e5`):** 13 tracks, 50 events, 6 series, 3 Tow Reports;
  `site.last_checked` 2026-12-09. State Capitol Raceway closed for 2026;
  10 of 13 tracks open. Tracks: Hub City Dragway, Swamp Bottom Dragstrip,
  Gulfport Dragway, Byram Dragway, Atmore Dragstrip, State Capitol Raceway,
  No Problem Raceway Park, Twin City Raceway, Holiday Raceway, Montgomery
  International Dragway, I-22 Motorsports Park, Alabama International
  Dragway, Baileyton Goodtime Dragstrip.
- **PR #39 open, mergeable, CI-green** (head
  `f099017904a4c3bc996bd204bc66d451430d8ccc`): rescues PR #27's
  unique changes — Stars & Stripes Dec 31, 2026–Jan 3, 2027; No Problem RV
  hookups confirmed; Swamp Bottom full address; KOM 2027 kickoff Jan 27,
  2027 — plus the DragChamp attribution and the `llms.txt` generator fix.
  Merge approval timed out Dec 9; merge is pending Chad's fresh go. When it
  merges: 52 events. After it merges, closing PR #27 becomes safe (Chad's call).
- **PRs #37 and #38 merged Dec 9** (commits `1c3fc8e5`, `e023e9cc`):
  Alabama Turkey Trot results live; towreport@ submission channel live
  (footer + `/tow-report/`).
- **PRs #27, #29, #33 still open.** #27 holds unique changes now preserved
  by #39 (see above). #29 and #33 are safe to close but Chad said not yet.
  None of the three may be merged as-is — their older `tracks.json` would
  roll back newer data.
- **PR #35 (welcome autoresponder) open**, awaiting Chad's merge decision.
- **Tow Report Issue #4 draft ready** for editorial review (updated Dec 9
  with Alabama Turkey Trot results). Not published, sent, or merged.
- **Weekend preview Reel for Dec 11–13 built** (Gulfport Jr Dragster
  Nationals + Swamp Bottom Christmas Race); fixed closing slide; posted to
  the Gulf South Drags Facebook Page Dec 9 on Chad's approval.
- **GDS Google Maps Reel built** Dec 9 (separate workstream — GDS, not GSD).
- **Mobile International Dragway as 14th track:** Chad's undecided call.
  Dec 11 TNT and Dec 19 Santa Claus Shootout are verified and held.
- **2027 dates verified but not yet on the site:** Holiday Apr 1 / Apr 3 /
  May 15; No Problem Mar 3–4 / Mar 5–7; Swamp Bottom 2027 flyer (dates not
  yet captured); Alabama recurring Thu/Fri through Mar 2027. See §2.
- **Known defects pending:** www→apex redirect missing (live duplicate);
  mobile masthead nav clipped at 390px; Tow Report signup buried at
  ~88–91% of track pages; Holiday meta truncated mid-word; Tow Report
  Issue #3 edition page still shows Dec 4–6 dates (correction in backlog).

---

## Backlog (unresolved items — do not lose these)

- PR #39 merge (pending Chad's fresh go after the Dec 9 approval timeout)
- PR #27 / #29 / #33 closure audit (after #39 merges)
- PR #35 welcome-email merge decision
- Tow Report Issue #4 editorial approval + publish/send
- Private delivery test (blazinreptiles@gmail.com only) — unsent
- Mobile 14th-track decision
- Sponsor cap: 3 vs 4 prospects in play
- RevMind + Anderson offer replies (awaiting)
- Dyess + OBR outreach (drafts ready, unsent)
- Swamp Bottom 2027 flyer dates (needs Chad's screenshot)
- Montgomery 2027 dates (none verified anywhere)
- www→apex redirect (needs Cloudflare approval)
- Mobile nav clipping fix; contextual signup CTA; track cross-links;
  stale meta refresh (SEO audit recommendations 1, 5, 6, 7)
- Issue #3 Dec 4–6 date correction on the live edition-3 page

---

## Changelog

- **v1.1 — Dec 9, 2026.** Strategic additions: Beyond Facebook Initiative
  (§6); Thirty-Day Accountability Checklist, Dec 9, 2026–Jan 8, 2027 (§7);
  Automation-First Operations with coverage matrix (§8); Accountability and
  Ownership (§9); GA4 baseline (Dec 2–8: 52 active users, 56 sessions,
  85 page views) and explicit thirty-day operating targets (labeled targets,
  not forecasts); direct-submission verification rules in §2. Hygiene:
  fixed the §6→§5 Measure reference and the §8 No Problem reference (now
  §2); refreshed status to main `1c3fc8e5`, PR #39 full head, 13 tracks /
  50 events, Reel posted Dec 9. Still documentation-only; PR #40 unmerged.
- **v1.0 — Dec 9, 2026.** Created under Chad's Standing Growth Operations
  Directive (effective Dec 9, 2026). Baseline: GSC Nov 10–Dec 7, 2026
  (3,957 impressions, 95 clicks, 2.4% CTR, ~8.8 avg position); 2 organic
  Tow Report subscribers; $0 confirmed sponsorship revenue. Grounded in the
  Lane A update protocol (v3.1), the Dec 9, 2026 SEO audit, and the Dec 9,
  2026 non-Facebook sources plan. PRs #37/#38 merged the same day; PR #39
  open pending merge.

---

## Key links and files

- Lane A protocol: goal workspace `GULFSOUTHDRAGS-UPDATE-PROTOCOL.md`
- SEO audit (Dec 9, 2026): goal `files/seo-audit-2026-12-09.md`
- Non-Facebook sources plan (Dec 9, 2026):
  goal `files/non-facebook-sources-plan-2026-12-09.md`
- Facebook access resilience (Dec 3, 2026):
  goal `files/facebook-access-resilience-2026-12-03.md`
- Tow Report Issue #4 draft: revenue goal
  `files/weekend-tow-report-issue-4-draft-2026-12-07.html`
- Sponsor drafts and RevMind proposal: revenue goal `files/`
- Weekly scorecard: goal `hidden_files/` (dated entries)
- Repo docs: `docs/DECISIONS.md`, `docs/MONETIZATION.md`,
  `docs/PRODUCT-NORTH-STAR.md`, `docs/LEAD-CAPTURE-SETUP.md`
