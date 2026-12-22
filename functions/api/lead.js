// GulfSouthDrags lead capture — Cloudflare Pages Function
// Requires:
//   D1 binding: GSD_LEADS_DB
//   Secret: RESEND_API_KEY
//
// D1 remains the source-of-truth. For Weekend Tow Report signups we also
// sync the contact into Resend. If Resend is temporarily unavailable, the
// signup is still saved in D1 and the visitor still reaches the thank-you page.

const RESEND_API = 'https://api.resend.com';
const TOW_SEGMENT_NAME = 'GulfSouthDrags — Weekend Tow Report';
const TOW_TOPIC_NAME = 'Weekend Tow Report';
const TOW_SUBSCRIBED_EVENT = 'gsd.towreport.subscribed';
const TOW_NOTIFY_TO = 'towreport@gulfsouthdrags.com';
const TOW_NOTIFY_FROM = 'Gulf South Drags <towreport@gulfsouthdrags.com>';

function clean(v, max = 500) {
  return String(v || '').trim().slice(0, max);
}

function validEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
}

function redirectFor(kind) {
  const suffix = kind === 'partner' ? 'partner' : 'tow-report';
  return `/thanks/?kind=${suffix}`;
}

async function resendRequest(apiKey, path, options = {}) {
  const response = await fetch(`${RESEND_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  return { response, data };
}

async function findResendResource(apiKey, path, wantedName) {
  const { response, data } = await resendRequest(apiKey, path);
  if (!response.ok) {
    throw new Error(`Resend ${path} lookup failed (${response.status})`);
  }

  const item = (data?.data || []).find((x) => x?.name === wantedName);
  if (!item?.id) {
    throw new Error(`Resend resource not found: ${wantedName}`);
  }
  return item;
}

async function syncExistingTowReportContact(apiKey, encodedEmail, segmentId, topicId, alreadyInTowSegment) {
  if (!alreadyInTowSegment) {
    const segmentResult = await resendRequest(
      apiKey,
      `/contacts/${encodedEmail}/segments/${segmentId}`,
      { method: 'POST' },
    );

    if (!segmentResult.response.ok && segmentResult.response.status !== 409) {
      throw new Error(
        `Resend segment sync failed (${segmentResult.response.status})`,
      );
    }
  }

  const topicResult = await resendRequest(
    apiKey,
    `/contacts/${encodedEmail}/topics`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        topics: [
          { id: topicId, subscription: 'opt_in' },
        ],
      }),
    },
  );

  if (!topicResult.response.ok) {
    throw new Error(
      `Resend topic sync failed (${topicResult.response.status})`,
    );
  }
}

async function handleExistingTowReportContact(
  apiKey,
  encodedEmail,
  existingContact,
  segmentId,
  topicId,
) {
  const contactId = existingContact?.id || null;

  // Respect global unsubscribe: never re-subscribe or trigger welcome automation.
  if (existingContact?.unsubscribed === true) {
    return {
      contactId,
      existedInResend: true,
      unsubscribed: true,
      topicOptedOut: false,
      alreadyInTowSegment: false,
      conflictFallback: false,
    };
  }

  const [topicsLookup, segmentsLookup] = await Promise.all([
    resendRequest(apiKey, `/contacts/${encodedEmail}/topics`),
    resendRequest(apiKey, `/contacts/${encodedEmail}/segments`),
  ]);

  if (!topicsLookup.response.ok) {
    throw new Error(
      `Resend contact topics lookup failed (${topicsLookup.response.status})`,
    );
  }
  if (!segmentsLookup.response.ok) {
    throw new Error(
      `Resend contact segments lookup failed (${segmentsLookup.response.status})`,
    );
  }

  const towTopic = (topicsLookup.data?.data || []).find((t) => t?.id === topicId);
  if (towTopic?.subscription === 'opt_out') {
    // Respect topic-level opt-out: do not overwrite back to opt_in or send welcome event.
    return {
      contactId,
      existedInResend: true,
      unsubscribed: false,
      topicOptedOut: true,
      alreadyInTowSegment: false,
      conflictFallback: false,
    };
  }

  const alreadyInTowSegment = (segmentsLookup.data?.data || []).some(
    (s) => s?.id === segmentId,
  );

  await syncExistingTowReportContact(
    apiKey,
    encodedEmail,
    segmentId,
    topicId,
    alreadyInTowSegment,
  );

  return {
    contactId,
    existedInResend: true,
    unsubscribed: false,
    topicOptedOut: false,
    alreadyInTowSegment,
    conflictFallback: false,
  };
}

async function syncTowReportContact(apiKey, email, firstName) {
  const encodedEmail = encodeURIComponent(email);
  const [segment, topic, existingLookup] = await Promise.all([
    findResendResource(apiKey, '/segments', TOW_SEGMENT_NAME),
    findResendResource(apiKey, '/topics', TOW_TOPIC_NAME),
    resendRequest(apiKey, `/contacts/${encodedEmail}`),
  ]);

  if (existingLookup.response.ok) {
    return handleExistingTowReportContact(
      apiKey,
      encodedEmail,
      existingLookup.data || {},
      segment.id,
      topic.id,
    );
  }

  if (existingLookup.response.status !== 404) {
    throw new Error(
      `Resend contact lookup failed (${existingLookup.response.status})`,
    );
  }

  const createBody = {
    email,
    unsubscribed: false,
    segments: [{ id: segment.id }],
    topics: [{ id: topic.id, subscription: 'opt_in' }],
  };
  if (firstName) createBody.first_name = firstName;

  const created = await resendRequest(apiKey, '/contacts', {
    method: 'POST',
    body: JSON.stringify(createBody),
  });

  if (created.response.ok) {
    return {
      contactId: created.data?.id || null,
      existedInResend: false,
      unsubscribed: false,
      topicOptedOut: false,
      alreadyInTowSegment: false,
      conflictFallback: false,
    };
  }

  if (created.response.status === 409) {
    // Concurrent creation race: re-fetch contact and topic/segment state before
    // any opt-in mutation so global unsubscribes and topic opt-outs are never overridden.
    const refetched = await resendRequest(apiKey, `/contacts/${encodedEmail}`);
    if (!refetched.response.ok) {
      throw new Error(
        `Resend contact conflict re-fetch failed (${refetched.response.status})`,
      );
    }
    const existingResult = await handleExistingTowReportContact(
      apiKey,
      encodedEmail,
      refetched.data || {},
      segment.id,
      topic.id,
    );
    return {
      ...existingResult,
      conflictFallback: true,
    };
  }

  throw new Error(`Resend contact create failed (${created.response.status})`);
}

async function welcomeEventIdempotencyKey(email) {
  const bytes = new TextEncoder().encode(`${TOW_SUBSCRIBED_EVENT}:${email}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `gsd-towreport-subscribed-${hex}`;
}

async function sendTowReportSubscribedEvent(
  apiKey,
  { contactId, email, firstName, source, idempotencyKey },
) {
  const key = idempotencyKey || (await welcomeEventIdempotencyKey(email));
  const payload = {
    source: source || 'unknown',
  };
  if (firstName) payload.first_name = firstName;

  // Resend POST /events/send requires exactly one of contact_id or email.
  const body = {
    event: TOW_SUBSCRIBED_EVENT,
    ...(contactId ? { contact_id: contactId } : { email }),
    payload,
  };

  const { response } = await resendRequest(apiKey, '/events/send', {
    method: 'POST',
    headers: {
      'Idempotency-Key': key,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = new Error(`Resend welcome event failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
}


function escapeHtml(v) {
  return String(v || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function sendTowReportSignupNotification(apiKey, email, firstName, source) {
  const safeEmail = escapeHtml(email);
  const safeName = escapeHtml(firstName || '');
  const safeSource = escapeHtml(source || 'unknown');
  const signedUpAt = new Date().toISOString();

  const response = await resendRequest(apiKey, '/emails', {
    method: 'POST',
    body: JSON.stringify({
      from: TOW_NOTIFY_FROM,
      to: [TOW_NOTIFY_TO],
      subject: 'New Weekend Tow Report subscriber',
      text:
        `New Weekend Tow Report subscriber\n\n` +
        `Email: ${email}\n` +
        (firstName ? `Name: ${firstName}\n` : '') +
        `Signup source: ${source || 'unknown'}\n` +
        `Received: ${signedUpAt}\n`,
      html:
        '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto">' +
        '<h2 style="margin-bottom:8px">New Weekend Tow Report subscriber</h2>' +
        '<p style="margin-top:0">A new person just joined Gulf South Drags.</p>' +
        '<table style="border-collapse:collapse;width:100%">' +
        `<tr><td style="padding:8px 0;font-weight:700">Email</td><td>${safeEmail}</td></tr>` +
        (safeName ? `<tr><td style="padding:8px 0;font-weight:700">Name</td><td>${safeName}</td></tr>` : '') +
        `<tr><td style="padding:8px 0;font-weight:700">Signup source</td><td>${safeSource}</td></tr>` +
        `<tr><td style="padding:8px 0;font-weight:700">Received</td><td>${signedUpAt}</td></tr>` +
        '</table>' +
        '<p style="margin-top:18px;color:#555">This alert is only sent for the first Tow Report signup for an email address.</p>' +
        '</div>',
    }),
  });

  if (!response.response.ok) {
    throw new Error(`Resend signup notification failed (${response.response.status})`);
  }
}

async function sendTowReportWelcomeEmail(apiKey, email) {
  const response = await resendRequest(apiKey, '/emails', {
    method: 'POST',
    body: JSON.stringify({
      from: TOW_NOTIFY_FROM,
      to: [email],
      subject: "You're in — Weekend Tow Report",
      text:
        `Welcome to the Weekend Tow Report.\n\n` +
        `You'll get one email a week — the race weekend ahead, verified before you tow, plus results from the weekend just run. Schedules change and tracks rain out, so we confirm before we publish.\n\n` +
        `Read the latest issue: https://gulfsouthdrags.com/tow-report/\n\n` +
        `Sponsors can buy exposure. Nobody can buy the truth.\n\n` +
        `— Gulf South Drags\n\n` +
        `You're getting this because you signed up at gulfsouthdrags.com. Unsubscribe anytime.\n`,
      html:
        '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto">' +
        '<h2 style="margin-bottom:8px">Welcome to the Weekend Tow Report.</h2>' +
        '<p>You\'ll get one email a week — the race weekend ahead, verified before you tow, plus results from the weekend just run. Schedules change and tracks rain out, so we confirm before we publish.</p>' +
        '<p>Read the latest issue: <a href="https://gulfsouthdrags.com/tow-report/">https://gulfsouthdrags.com/tow-report/</a></p>' +
        '<p>Sponsors can buy exposure. Nobody can buy the truth.</p>' +
        '<p style="color:#555">— Gulf South Drags</p>' +
        '<p style="color:#555;font-size:13px">You\'re getting this because you signed up at gulfsouthdrags.com. Unsubscribe anytime.</p>' +
        '</div>',
    }),
  });

  if (!response.response.ok) {
    throw new Error(`Resend welcome email failed (${response.response.status})`);
  }
}

export async function onRequestPost(context) {
  const form = await context.request.formData();
  const kind = clean(form.get('kind'), 40);
  const source = clean(form.get('source'), 160);
  const honeypot = clean(form.get('fax_number'), 100);

  if (!['tow_report', 'partner'].includes(kind)) {
    return new Response('Invalid submission.', { status: 400 });
  }

  if (honeypot) {
    return Response.redirect(
      new URL(redirectFor(kind), context.request.url).toString(),
      303,
    );
  }

  const email = clean(form.get('email'), 254).toLowerCase();
  if (!validEmail(email)) {
    return new Response('Please enter a valid email address.', { status: 400 });
  }

  if (!context.env.GSD_LEADS_DB) {
    return new Response(
      'Signup storage is not connected yet. Please try again shortly.',
      { status: 503 },
    );
  }

  const firstName = clean(form.get('first_name'), 120);
  const businessName = clean(form.get('business_name'), 160);
  const website = clean(form.get('website'), 500);
  const message = clean(form.get('message'), 1200);

  let alreadySubscribed = false;

  try {
    if (kind === 'tow_report') {
      const existing = await context.env.GSD_LEADS_DB.prepare(
        'SELECT 1 AS found FROM leads WHERE kind = ? AND email = ? LIMIT 1',
      )
        .bind(kind, email)
        .first();
      alreadySubscribed = Boolean(existing);
    }

    await context.env.GSD_LEADS_DB.prepare(`
      INSERT INTO leads (kind, email, first_name, business_name, website, message, source)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(kind, email) DO UPDATE SET
        first_name = excluded.first_name,
        business_name = excluded.business_name,
        website = excluded.website,
        message = excluded.message,
        source = excluded.source,
        updated_at = CURRENT_TIMESTAMP
    `)
      .bind(kind, email, firstName, businessName, website, message, source)
      .run();
  } catch (err) {
    console.error('lead insert failed', err);
    return new Response('We could not save that right now. Please try again.', {
      status: 500,
    });
  }

  if (kind === 'tow_report') {
    if (!context.env.RESEND_API_KEY) {
      console.error('Resend sync skipped: RESEND_API_KEY is not configured');
    } else {
      let contactSync = null;
      try {
        contactSync = await syncTowReportContact(
          context.env.RESEND_API_KEY,
          email,
          firstName,
        );
      } catch (err) {
        console.error('Resend contact sync failed', err);
      }

      const eligibleForWelcomeEvent =
        !alreadySubscribed &&
        contactSync !== null &&
        !contactSync.unsubscribed &&
        !contactSync.topicOptedOut &&
        !contactSync.alreadyInTowSegment &&
        !contactSync.conflictFallback;

      if (eligibleForWelcomeEvent) {
        let idempotencyKey = null;
        try {
          idempotencyKey = await welcomeEventIdempotencyKey(email);
          await sendTowReportSubscribedEvent(context.env.RESEND_API_KEY, {
            contactId: contactSync.contactId,
            email,
            firstName,
            source,
            idempotencyKey,
          });
        } catch (err) {
          console.error(
            JSON.stringify({
              event: 'tow_report_welcome_event_failed',
              resend_event: TOW_SUBSCRIBED_EVENT,
              contact_id: contactSync.contactId || null,
              idempotency_key: idempotencyKey,
              status: err?.status ?? null,
              error: err?.message || 'Unknown error',
            }),
          );
        }
      }

      if (!alreadySubscribed) {
        try {
          await sendTowReportSignupNotification(
            context.env.RESEND_API_KEY,
            email,
            firstName,
            source,
          );
        } catch (err) {
          console.error('Tow Report signup notification failed', err);
        }

        try {
          await sendTowReportWelcomeEmail(
            context.env.RESEND_API_KEY,
            email,
          );
        } catch (err) {
          console.error('Tow Report welcome email failed', err);
        }
      }
    }
  }

  return Response.redirect(
    new URL(redirectFor(kind), context.request.url).toString(),
    303,
  );
}

export function onRequestGet() {
  return new Response('Method not allowed', {
    status: 405,
    headers: { Allow: 'POST' },
  });
}
