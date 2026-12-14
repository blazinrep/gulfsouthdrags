# RevMind Founding Trackside Partner — activation pack (pending Chad final approval)

Status: PAID ($350, 12 months), category RESERVED (focus/performance nutrition
supplements, exclusive for term). Branding activation: PENDING Chad final
approval of previews. Activation date: **TBD — agree with Kline**; expiry =
activation + 12 months; renewal reminders at expiry−60d and expiry−30d
(set in sponsors.json once dates are recorded; build fails if a sponsor is
marked active without dates, approved assets, and Chad approval).
Permanent founding recognition is separate from paid advertising; recognition
does not mean permanent advertising after expiration.

Assets (Kline-supplied/approved, artwork preserved; web copies resized/
compressed only): `assets/revmind/revmind-banner.jpg` (no QR — homepage,
profile), `assets/revmind/revmind-banner-qr.jpg` (QR — Tow Report email,
Facebook). Preferred language, attributed to RevMind: "composure under
pressure", "mental clarity", "pharmacist formulated". No additional health,
safety, or performance claims; claims are RevMind's, not GSD-verified.

## Placements in this PR
1. Homepage sponsor placement (sponsored label, linked, UTM website).
2. Weekend Tow Report web-edition placement (every edition template; email
   snippet below for every issue published during term, UTM newsletter).
3. Dedicated profile `/partners/revmind/` (sponsored label, editorial
   independence, attributed claims only).
4. Facebook announcement draft below (draft only — Chad approves each post).
5. Tracking: consent-gated GA4 `sponsor_impression` / `sponsor_click`
   (fires only when gtag loaded after analytics consent / not applicable),
   params sponsor/placement/link_url. Distinct UTMs per channel in
   sponsors.json (website, partner-profile, email, social).
6. Expiration/renewal: sponsors.json fields + reminders above; monthly
   Facebook feature and monthly report logged in fulfillment checklist.

## Tow Report email snippet (insert in every issue during term)
Replace the reserved presented-by block. Image must be hosted at the live
asset URL after activation deploy.

```html
<tr><td style="padding:0 24px 0 24px;">
<p style="font-size:11px;letter-spacing:2px;color:#666666;margin:0 0 4px 0;">SPONSORED &middot; FOUNDING TRACKSIDE PARTNER</p>
<a href="https://redstoneperformancenutrition.com/?utm_source=gulfsouthdrags&utm_medium=email&utm_campaign=founding_trackside_partner&utm_content=tow-report-revmind" rel="sponsored noopener">
<img src="https://gulfsouthdrags.com/assets/revmind/revmind-banner-qr.jpg" width="600" alt="RevMind by Redstone Performance Nutrition — sponsored placement" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
</a>
<p style="font-size:13px;color:#666666;line-height:1.5;margin:6px 0 0 0;">RevMind describes its focus supplement as &ldquo;composure under pressure,&rdquo; &ldquo;mental clarity,&rdquo; and &ldquo;pharmacist formulated.&rdquo; Product claims are RevMind&rsquo;s, not independently verified by Gulf South Drags.</p>
</td></tr>
```

## Facebook announcement draft (DO NOT POST without Chad approval)
Graphic: `assets/revmind/revmind-banner-qr.jpg` (QR variant).
Link: https://redstoneperformancenutrition.com/?utm_source=gulfsouthdrags&utm_medium=social&utm_campaign=founding_trackside_partner&utm_content=facebook-announcement-revmind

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
