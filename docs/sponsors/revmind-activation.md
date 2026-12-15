# RevMind Founding Trackside Partner — activation pack

Status: PAID ($350, 12 months), category RESERVED (focus/performance nutrition
supplements, exclusive for term). Kline confirmed the **2026-12-15** start
date; full 12-month term runs **2026-12-15** through **2027-12-15** (Central
Time, `America/Chicago`). Public placements remain suppressed before
`2026-12-15 00:00` Central Time and stop automatically on the `2027-12-16`
daily rebuild; renewal reminders at expiry−60d (`2027-10-16`) and expiry−30d
(`2027-11-15`). Build fails if a sponsor is marked active without dates,
approved assets, and Chad approval.
Permanent founding recognition is separate from paid advertising; recognition
does not mean permanent advertising after expiration.

Assets (Kline-supplied/approved, artwork preserved; web copies resized/
compressed only): `assets/revmind/revmind-banner.jpg` (no QR — homepage,
Tow Report web editions, partner profile), `assets/revmind/revmind-banner-qr.jpg`
(QR — Tow Report email, Facebook). Preferred language, attributed to RevMind:
"composure under pressure", "mental clarity", "pharmacist formulated". No
additional health, safety, or performance claims; claims are RevMind's, not
GSD-verified.

## Placements in this PR
Official sponsor-provided tracking URL (all query parameters preserved verbatim):
`https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=revmind_founding_partner&utm_content=partner_link&selling_plan=1245478961&variant=40914412044337`

1. Homepage sponsor placement (sponsored label, linked, non-QR artwork,
   official sponsor tracking URL, GA4 `placement=homepage`).
2. Weekend Tow Report web-edition placement (every web edition template,
   non-QR artwork, official sponsor tracking URL, GA4 `placement=tow-report-web`).
   Separate email snippet below uses QR artwork and the official sponsor
   tracking URL for every email issue sent during term.
3. Dedicated profile `/partners/revmind/` and `/partners/` sponsor artwork card
   (sponsored label, non-QR artwork, official sponsor tracking URL, GA4
   `placement=partner-profile` / `partner-profile-cta` / `partners-directory` /
   `partners-directory-cta`, editorial independence, attributed claims only).
4. Facebook announcement draft below (draft only — Chad approves each post;
   QR artwork, official sponsor tracking URL).
5. Tracking: consent-gated GA4 `sponsor_impression` (banner only, queued in
   memory until `gsd:analytics-ready` if analytics initializes asynchronously;
   never bypasses consent) and `sponsor_click` (banners + profile/directory CTAs),
   params `sponsor`/`placement`/`link_url`. Official sponsor tracking URL stored
   verbatim in `sponsors.json` across `website`, `partner_profile`,
   `tow_report_web`, `newsletter`, and `facebook`.
6. Activation & automatic expiration: pending sponsors are never rendered
   publicly (zero paid banners, zero `/partners/revmind/` page, zero public
   naming on `/partners/`). Once activated (`branding_activation_status: "active"`,
   approved dates & assets, `chad_activation_approved: true`), paid placements
   run strictly within `[activation_date, expiry_date]` and stop automatically
   after `expiry_date` via the scheduled daily rebuild workflow
   (`.github/workflows/daily-rebuild.yml`, `13:00 UTC` / `07:00 Central`).
   Permanent founding recognition remains on `/partners/` separately after
   expiration (recognition only, no paid ads or broken profile links).

## Tow Report email snippet (insert in every issue during term)
Replace the reserved presented-by block. Image must be hosted at the live
asset URL after activation deploy.

```html
<tr><td style="padding:0 24px 0 24px;">
<p style="font-size:11px;letter-spacing:2px;color:#666666;margin:0 0 4px 0;">SPONSORED &middot; FOUNDING TRACKSIDE PARTNER</p>
<a href="https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&amp;utm_medium=sponsorship&amp;utm_campaign=revmind_founding_partner&amp;utm_content=partner_link&amp;selling_plan=1245478961&amp;variant=40914412044337" rel="sponsored noopener">
<img src="https://gulfsouthdrags.com/assets/revmind/revmind-banner-qr.jpg" width="600" alt="RevMind by Redstone Performance Nutrition — sponsored placement" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
</a>
<p style="font-size:13px;color:#666666;line-height:1.5;margin:6px 0 0 0;">RevMind describes its focus supplement as &ldquo;composure under pressure,&rdquo; &ldquo;mental clarity,&rdquo; and &ldquo;pharmacist formulated.&rdquo; Product claims are RevMind&rsquo;s, not independently verified by Gulf South Drags.</p>
</td></tr>
```

## Facebook announcement draft (DO NOT POST without Chad approval)
Graphic: `assets/revmind/revmind-banner-qr.jpg` (QR variant).
Link: https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=revmind_founding_partner&utm_content=partner_link&selling_plan=1245478961&variant=40914412044337

> Welcome our first Founding Trackside Partner: RevMind by Redstone
> Performance Nutrition. 🏁
>
> RevMind describes its focus supplement as "composure under pressure,"
> "mental clarity," and "pharmacist formulated."
>
> Founding partners help keep verified Gulf South race information free for
> racers. Sponsors can buy exposure. Nobody can buy the truth.
>
> Partner profile: https://gulfsouthdrags.com/partners/revmind/
> [sponsored]

## Monthly sponsor report template (verified metrics only)
Month: ____  Sponsor: RevMind  Term month: __ of 12
- Website sponsor impressions (GA4 sponsor_impression, homepage): __
- Website outbound clicks by placement (GA4 sponsor_click): homepage __,
  partner profile __, Tow Report web __
- Tow Report issues published in month (dates): __; subscribers at send: __
- Facebook feature date/link: __; Page reach/engagement (Meta, as shown): __
- Notes / next month: __
No audience or results guaranteed; report only available verified metrics,
state the window and source for every number, unknown is not zero.
