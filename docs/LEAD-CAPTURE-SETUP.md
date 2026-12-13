# GulfSouthDrags lead capture setup

The site now contains two forms:

- Weekend Tow Report signup
- Founding Trackside Partner interest

Both POST to `/api/lead`, a Cloudflare Pages Function. The function stores submissions in a Cloudflare D1 database binding named `GSD_LEADS_DB`.

## Important

Do not deploy the new forms until the D1 database is created, the schema is applied, and the Pages project has the `GSD_LEADS_DB` D1 binding. Otherwise the public form will return a 503 message.

The normal site deployment remains Wrangler Direct Upload. Cloudflare Pages uploads a root-level `functions/` directory when deployment is run with Wrangler from the project directory.

## Data collected

Tow Report: email + source page.
Partner interest: email, name, business, website, message + source page.

A hidden honeypot field suppresses basic form bots. No visitor IP address is stored by this code.

## Resend subscriber sync and welcome event (`gsd.towreport.subscribed`)

For `tow_report` signups, `functions/api/lead.js` writes to D1 first, then syncs the contact to Resend server-side using `RESEND_API_KEY`:

1. Existing Resend contact status is checked (`GET /contacts/{email}`, plus `/topics` and `/segments` when present) before any mutation so global unsubscribes (`unsubscribed: true`) and topic opt-outs (`subscription: "opt_out"`) are never overridden—including during concurrent `409` contact-creation races.
2. Only eligible first-time subscribers (not previously in D1, not globally unsubscribed, not topic opted-out, not already in the Weekend Tow Report segment, and not a `409` conflict race loser) trigger `POST https://api.resend.com/events/send` with `event: "gsd.towreport.subscribed"` and a deterministic SHA-256 `Idempotency-Key` (`gsd-towreport-subscribed-<sha256>`).
3. Welcome event failures are isolated: a failed `/events/send` call never rolls back D1 storage, never blocks the admin notification email, and never prevents the visitor from reaching `/thanks/?kind=tow-report`.

### Failure/retry limitation and safe recovery

Because D1 records the subscriber immediately on signup, a transient `/events/send` failure (e.g., Resend `429` or `5xx`) will **not** automatically retry if the visitor submits the form a second time (D1 marks them `alreadySubscribed`).

To keep failed welcome events identifiable without logging raw email addresses:

- `functions/api/lead.js` logs a structured JSON error record to Cloudflare Pages Function logs:
  ```json
  {"event":"tow_report_welcome_event_failed","resend_event":"gsd.towreport.subscribed","contact_id":"<resend-contact-uuid>","idempotency_key":"gsd-towreport-subscribed-<sha256>","status":500,"error":"..."}
  ```
- **Safe manual recovery without duplicate sends:**
  1. Confirm the contact in Resend (`contact_id`) is still subscribed (`unsubscribed: false` and not opted out of `Weekend Tow Report`).
  2. Confirm no welcome automation run already succeeded for that `contact_id` in Resend.
  3. Replay `POST https://api.resend.com/events/send` with `event: "gsd.towreport.subscribed"`, that `contact_id`, and the logged `Idempotency-Key` (Resend does not cache failed requests under an idempotency key and deduplicates successful replays within 24 hours).
