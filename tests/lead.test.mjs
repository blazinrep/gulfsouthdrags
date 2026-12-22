/**
 * Automated tests for GulfSouthDrags /api/lead Cloudflare Pages Function.
 *
 * Run with: node --test tests/lead.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet, onRequestPost } from '../functions/api/lead.js';

const SEGMENT_ID = 'seg-tow-report-001';
const TOPIC_ID = 'top-tow-report-001';
const SEGMENT_NAME = 'GulfSouthDrags — Weekend Tow Report';
const TOPIC_NAME = 'Weekend Tow Report';
const API_KEY = 're_test_server_only_key';

function makeD1(initialRows = []) {
  const rows = new Map();
  for (const row of initialRows) {
    rows.set(`${row.kind}:${row.email}`, { ...row });
  }
  const queries = [];

  return {
    rows,
    queries,
    prepare(sql) {
      return {
        bind(...params) {
          return {
            async first() {
              queries.push({ op: 'first', sql, params });
              if (sql.includes('SELECT 1 AS found FROM leads')) {
                const [kind, email] = params;
                return rows.has(`${kind}:${email}`) ? { found: 1 } : null;
              }
              return null;
            },
            async run() {
              queries.push({ op: 'run', sql, params });
              if (sql.includes('INSERT INTO leads')) {
                const [kind, email, firstName, businessName, website, message, source] = params;
                if (rows.has(kind + ':' + email)) return { success: true, meta: { changes: 0 } };
                rows.set(`${kind}:${email}`, {
                  kind,
                  email,
                  first_name: firstName,
                  business_name: businessName,
                  website,
                  message,
                  source,
                });
                return { success: true, meta: { changes: 1 } };
              }
              return { success: true };
            },
          };
        },
      };
    },
  };
}

function makeFormRequest(fields) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    form.set(k, v);
  }
  return new Request('https://gulfsouthdrags.com/api/lead', {
    method: 'POST',
    body: form,
  });
}

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

async function withMockFetch(handler, fn) {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const parsedUrl = new URL(String(url));
    const method = (init.method || 'GET').toUpperCase();
    const bodyText = init.body ? String(init.body) : null;
    const body = bodyText ? JSON.parse(bodyText) : null;
    const call = {
      url: String(url),
      path: parsedUrl.pathname,
      method,
      headers: init.headers || {},
      body,
    };
    calls.push(call);
    return handler(call, calls);
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function baseResendMock(overrides = {}) {
  return async (call) => {
    if (call.method === 'GET' && call.path === '/segments') {
      return jsonResponse({ data: [{ id: SEGMENT_ID, name: SEGMENT_NAME }] });
    }
    if (call.method === 'GET' && call.path === '/topics') {
      return jsonResponse({ data: [{ id: TOPIC_ID, name: TOPIC_NAME }] });
    }
    if (overrides.handle) {
      const custom = await overrides.handle(call);
      if (custom) return custom;
    }
    if (call.method === 'GET' && call.path.startsWith('/contacts/')) {
      if (call.path.endsWith('/topics')) {
        return jsonResponse({ object: 'list', data: overrides.contactTopics || [] });
      }
      if (call.path.endsWith('/segments')) {
        return jsonResponse({ object: 'list', data: overrides.contactSegments || [] });
      }
      if (overrides.existingContact) {
        return jsonResponse(overrides.existingContact, 200);
      }
      return jsonResponse({ name: 'not_found', message: 'Contact not found' }, 404);
    }
    if (call.method === 'POST' && call.path === '/contacts') {
      return jsonResponse(
        { object: 'contact', id: overrides.createdContactId || 'ct_new_12345' },
        201,
      );
    }
    if (call.method === 'POST' && call.path.includes('/segments/')) {
      return jsonResponse({ id: SEGMENT_ID }, 200);
    }
    if (call.method === 'PATCH' && call.path.endsWith('/topics')) {
      return jsonResponse({ object: 'contact_topics', id: TOPIC_ID }, 200);
    }
    if (call.method === 'POST' && call.path === '/events/send') {
      return jsonResponse({ object: 'event', event: 'gsd.towreport.subscribed' }, 202);
    }
    if (call.method === 'POST' && call.path === '/emails') {
      return jsonResponse({ id: 'email_notify_001' }, 200);
    }
    throw new Error(`Unexpected fetch call: ${call.method} ${call.path}`);
  };
}

test('1. First-time Tow Report signup saves D1, syncs Resend, sends gsd.towreport.subscribed event, notifies admin, and redirects 303', async () => {
  const db = makeD1();
  await withMockFetch(baseResendMock({ createdContactId: 'ct_racer_001' }), async (calls) => {
    const res = await onRequestPost({
      request: makeFormRequest({
        kind: 'tow_report',
        email: '  Racer@Example.COM  ',
        first_name: 'Dale',
        source: '/tracks/gulfport-dragway/',
      }),
      env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
    });

    assert.equal(res.status, 303);
    assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
    assert.equal(res.headers.get('Location'), 'https://gulfsouthdrags.com/thanks/?kind=tow-report');

    // D1 persisted normalized lowercase email
    assert.equal(db.rows.has('tow_report:racer@example.com'), true);
    assert.equal(db.rows.get('tow_report:racer@example.com').first_name, 'Dale');

    // Resend contact created with segment & opt_in topic
    const createCall = calls.find((c) => c.method === 'POST' && c.path === '/contacts');
    assert.ok(createCall);
    assert.equal(createCall.headers.Authorization, `Bearer ${API_KEY}`);
    assert.equal(createCall.body.email, 'racer@example.com');
    assert.equal(createCall.body.unsubscribed, false);
    assert.deepEqual(createCall.body.segments, [{ id: SEGMENT_ID }]);
    assert.deepEqual(createCall.body.topics, [{ id: TOPIC_ID, subscription: 'opt_in' }]);

    // Custom event fired exactly once with contact_id (NOT both contact_id and email) and Idempotency-Key
    const eventCalls = calls.filter((c) => c.method === 'POST' && c.path === '/events/send');
    assert.equal(eventCalls.length, 1);
    const ev = eventCalls[0];
    assert.equal(ev.headers.Authorization, `Bearer ${API_KEY}`);
    assert.equal(ev.headers['Content-Type'], 'application/json');
    assert.match(ev.headers['Idempotency-Key'], /^gsd-towreport-subscribed-[0-9a-f]{64}$/);
    assert.ok(ev.headers['Idempotency-Key'].length <= 256);
    assert.equal(ev.body.event, 'gsd.towreport.subscribed');
    assert.equal(ev.body.contact_id, 'ct_racer_001');
    assert.equal('email' in ev.body, false, 'Must not send both contact_id and email');
    assert.deepEqual(ev.body.payload, {
      source: '/tracks/gulfport-dragway/',
      first_name: 'Dale',
    });

    // Admin notification preserved
    const emailCalls = calls.filter((c) => c.method === 'POST' && c.path === '/emails');
    assert.equal(emailCalls.length, 1);
    assert.deepEqual(emailCalls[0].body.to, ['towreport@gulfsouthdrags.com']);
  });
});

test('2. Duplicate signup already in D1 does NOT emit gsd.towreport.subscribed or duplicate admin notification', async () => {
  const db = makeD1([
    { kind: 'tow_report', email: 'repeat@example.com', first_name: 'Sam', source: '/' },
  ]);
  await withMockFetch(
    baseResendMock({
      existingContact: { id: 'ct_repeat_001', email: 'repeat@example.com', unsubscribed: false },
      contactSegments: [{ id: SEGMENT_ID, name: SEGMENT_NAME }],
      contactTopics: [{ id: TOPIC_ID, subscription: 'opt_in' }],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'repeat@example.com',
          source: '/tow-report/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Repeat D1 subscriber must not trigger welcome event',
      );
      assert.equal(
        calls.filter((c) => c.path === '/emails').length,
        0,
        'Repeat D1 subscriber must not trigger duplicate admin email',
      );
    },
  );
});

test('3. Globally unsubscribed Resend contact is NOT re-subscribed and does NOT trigger welcome event', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      existingContact: { id: 'ct_unsub_001', email: 'optedout@example.com', unsubscribed: true },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'optedout@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(db.rows.has('tow_report:optedout@example.com'), true);
      assert.equal(
        calls.filter((c) => c.method === 'POST' && c.path === '/contacts').length,
        0,
        'Must not call POST /contacts with unsubscribed: false for unsubscribed contact',
      );
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        0,
        'Must not opt unsubscribed contact back into topic',
      );
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Must not emit welcome event for globally unsubscribed contact',
      );
    },
  );
});

test('4. Contact opted out of Weekend Tow Report topic is NOT opted back in and does NOT trigger welcome event', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      existingContact: { id: 'ct_topic_optout', email: 'notow@example.com', unsubscribed: false },
      contactTopics: [{ id: TOPIC_ID, name: TOPIC_NAME, subscription: 'opt_out' }],
      contactSegments: [],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'notow@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        0,
        'Must not overwrite topic opt_out back to opt_in',
      );
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Must not emit welcome event for topic opted-out contact',
      );
    },
  );
});

test('5. Existing Tow Report subscriber in Resend (absent from D1) does NOT trigger duplicate welcome event', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      existingContact: { id: 'ct_legacy_001', email: 'legacy@example.com', unsubscribed: false },
      contactSegments: [{ id: SEGMENT_ID, name: SEGMENT_NAME }],
      contactTopics: [{ id: TOPIC_ID, name: TOPIC_NAME, subscription: 'opt_in' }],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'legacy@example.com',
          source: '/tow-report/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(db.rows.has('tow_report:legacy@example.com'), true);
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Existing Resend Tow Report segment member must not get duplicate welcome email',
      );
    },
  );
});

test('6. Existing non-unsubscribed Resend contact NOT in Tow Report segment gets synced and DOES trigger first-time welcome event', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      existingContact: { id: 'ct_other_list', email: 'other@example.com', unsubscribed: false },
      contactSegments: [{ id: 'seg-other-999', name: 'Other Segment' }],
      contactTopics: [],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'other@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
      assert.equal(
        calls.filter((c) => c.method === 'POST' && c.path.includes(`/segments/${SEGMENT_ID}`)).length,
        1,
      );
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        1,
      );
      const eventCalls = calls.filter((c) => c.path === '/events/send');
      assert.equal(eventCalls.length, 1);
      assert.equal(eventCalls[0].body.event, 'gsd.towreport.subscribed');
      assert.equal(eventCalls[0].body.contact_id, 'ct_other_list');
    },
  );
});

test('7. Event delivery HTTP 500 or network error never fails subscription or blocks admin notification', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.path === '/events/send') {
          return jsonResponse({ message: 'Internal Server Error' }, 500);
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'resilient@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
      assert.equal(res.headers.get('Location'), 'https://gulfsouthdrags.com/thanks/?kind=tow-report');
      assert.equal(db.rows.has('tow_report:resilient@example.com'), true);
      assert.equal(calls.filter((c) => c.path === '/events/send').length, 1);
      assert.equal(calls.filter((c) => c.path === '/emails').length, 1);
    },
  );

  const db2 = makeD1();
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.path === '/events/send') {
          throw new Error('ECONNRESET');
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'networkfail@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db2, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
      assert.equal(db2.rows.has('tow_report:networkfail@example.com'), true);
      assert.equal(calls.filter((c) => c.path === '/emails').length, 1);
    },
  );
});

test('8. Contact sync failure fails closed on welcome event without failing signup or D1 save', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'GET' && call.path.startsWith('/contacts/')) {
          return jsonResponse({ message: 'Resend outage' }, 503);
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'outage@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(db.rows.has('tow_report:outage@example.com'), true);
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Must not emit welcome event when unsubscribe status could not be verified',
      );
      assert.equal(calls.filter((c) => c.path === '/emails').length, 1);
    },
  );
});

test('9. Falls back to email in /events/send if POST /contacts returns ok without id (never both)', async () => {
  const db = makeD1();
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'POST' && call.path === '/contacts') {
          return jsonResponse({ object: 'contact' }, 201);
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'noid@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
      const ev = calls.find((c) => c.path === '/events/send');
      assert.ok(ev);
      assert.equal(ev.body.email, 'noid@example.com');
      assert.equal('contact_id' in ev.body, false);
    },
  );
});

test('10. Partner signups and honeypot submissions never trigger Resend or gsd.towreport.subscribed', async () => {
  const db = makeD1();
  await withMockFetch(baseResendMock(), async (calls) => {
    const partnerRes = await onRequestPost({
      request: makeFormRequest({
        kind: 'partner',
        email: 'sponsor@example.com',
        business_name: 'Gulf Speed Shop',
        source: '/partners/',
      }),
      env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
    });
    assert.equal(partnerRes.status, 303);
    assert.match(partnerRes.headers.get('Set-Cookie'), /^gsd_new=partner;/);
    assert.equal(partnerRes.headers.get('Location'), 'https://gulfsouthdrags.com/thanks/?kind=partner');
    assert.equal(db.rows.has('partner:sponsor@example.com'), true);
    assert.equal(calls.length, 0);

    const botRes = await onRequestPost({
      request: makeFormRequest({
        kind: 'tow_report',
        email: 'bot@example.com',
        fax_number: '555-1234',
        source: '/',
      }),
      env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
    });
    assert.equal(botRes.status, 303);
    assert.equal(botRes.headers.get('Set-Cookie'), null);
    assert.equal(db.rows.has('tow_report:bot@example.com'), false);
    assert.equal(calls.length, 0);
  });
});

test('11. Missing RESEND_API_KEY still saves D1 and redirects cleanly; GET returns 405', async () => {
  const db = makeD1();
  await withMockFetch(baseResendMock(), async (calls) => {
    const res = await onRequestPost({
      request: makeFormRequest({
        kind: 'tow_report',
        email: 'nokey@example.com',
        source: '/',
      }),
      env: { GSD_LEADS_DB: db },
    });
    assert.equal(res.status, 303);
    assert.equal(db.rows.has('tow_report:nokey@example.com'), true);
    assert.equal(calls.length, 0);
  });

  const getRes = onRequestGet();
  assert.equal(getRes.status, 405);
  assert.equal(getRes.headers.get('Allow'), 'POST');
});

test('12. Idempotency-Key and event payload are deterministic per normalized email (safe for concurrent double-clicks)', async () => {
  const keys = [];
  const payloads = [];

  for (const rawEmail of ['DoubleClick@Example.COM', '  doubleclick@example.com  ']) {
    const db = makeD1(); // simulate two concurrent requests before D1 sees the first row
    await withMockFetch(baseResendMock({ createdContactId: 'ct_dc_001' }), async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: rawEmail,
          first_name: 'Bo',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });
      assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
      const ev = calls.find((c) => c.path === '/events/send');
      assert.ok(ev);
      keys.push(ev.headers['Idempotency-Key']);
      payloads.push(ev.body);
    });
  }

  assert.equal(keys[0], keys[1], 'Same normalized email must yield identical Idempotency-Key');
  assert.deepEqual(payloads[0], payloads[1], 'Payload must be deterministic for Resend replay');
  assert.equal(keys[0].includes('doubleclick'), false, 'Idempotency-Key should not expose raw email');
});

test('13. POST /contacts 409 race with active contact re-fetches contact/topics/segments, syncs, suppresses duplicate event, and never leaks API key', async () => {
  const db = makeD1();
  let contactGetCount = 0;
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'GET' && call.path === '/contacts/race%40example.com') {
          contactGetCount++;
          if (contactGetCount === 1) {
            return jsonResponse({ name: 'not_found' }, 404);
          }
          return jsonResponse(
            { id: 'ct_race_active', email: 'race@example.com', unsubscribed: false },
            200,
          );
        }
        if (call.method === 'POST' && call.path === '/contacts') {
          return jsonResponse({ name: 'conflict', message: 'Contact exists' }, 409);
        }
        return null;
      },
      contactTopics: [],
      contactSegments: [],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'race@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(contactGetCount, 2, 'Must re-fetch contact after 409');
      const location = res.headers.get('Location') || '';
      const text = await res.text();
      assert.equal(location.includes(API_KEY), false);
      assert.equal(text.includes(API_KEY), false);
      assert.equal(
        calls.filter((c) => c.method === 'GET' && c.path.startsWith('/contacts/') && c.path.endsWith('/topics')).length,
        1,
        'Must check contact topic subscriptions before mutating after 409',
      );
      assert.equal(
        calls.filter((c) => c.method === 'POST' && c.path.includes(`/segments/${SEGMENT_ID}`)).length,
        1,
      );
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        1,
      );
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        '409 race loser must not emit duplicate welcome event',
      );
    },
  );
});

test('14. POST /contacts 409 race with globally unsubscribed contact makes ZERO opt-in mutations and emits ZERO welcome events', async () => {
  const db = makeD1();
  let contactGetCount = 0;
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'GET' && call.path === '/contacts/race-unsub%40example.com') {
          contactGetCount++;
          if (contactGetCount === 1) {
            return jsonResponse({ name: 'not_found' }, 404);
          }
          return jsonResponse(
            { id: 'ct_race_unsub', email: 'race-unsub@example.com', unsubscribed: true },
            200,
          );
        }
        if (call.method === 'POST' && call.path === '/contacts') {
          return jsonResponse({ name: 'conflict', message: 'Contact exists' }, 409);
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'race-unsub@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(contactGetCount, 2);
      assert.equal(db.rows.has('tow_report:race-unsub@example.com'), true);
      assert.equal(
        calls.filter((c) => c.method === 'POST' && c.path.includes('/segments/')).length,
        0,
        'Must not add globally unsubscribed contact to segment on 409',
      );
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        0,
        'Must not opt globally unsubscribed contact into topic on 409',
      );
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Must not emit welcome event for globally unsubscribed contact on 409',
      );
    },
  );
});

test('15. POST /contacts 409 race with topic opt_out contact makes ZERO opt-in mutations and emits ZERO welcome events', async () => {
  const db = makeD1();
  let contactGetCount = 0;
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'GET' && call.path === '/contacts/race-optout%40example.com') {
          contactGetCount++;
          if (contactGetCount === 1) {
            return jsonResponse({ name: 'not_found' }, 404);
          }
          return jsonResponse(
            { id: 'ct_race_optout', email: 'race-optout@example.com', unsubscribed: false },
            200,
          );
        }
        if (call.method === 'POST' && call.path === '/contacts') {
          return jsonResponse({ name: 'conflict', message: 'Contact exists' }, 409);
        }
        return null;
      },
      contactTopics: [{ id: TOPIC_ID, name: TOPIC_NAME, subscription: 'opt_out' }],
      contactSegments: [],
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'race-optout@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(contactGetCount, 2);
      assert.equal(
        calls.filter((c) => c.method === 'GET' && c.path.startsWith('/contacts/') && c.path.endsWith('/topics')).length,
        1,
      );
      assert.equal(
        calls.filter((c) => c.method === 'POST' && c.path.includes('/segments/')).length,
        0,
        'Must not add topic opted-out contact to segment on 409',
      );
      assert.equal(
        calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length,
        0,
        'Must not override topic opt_out on 409',
      );
      assert.equal(
        calls.filter((c) => c.path === '/events/send').length,
        0,
        'Must not emit welcome event for topic opted-out contact on 409',
      );
    },
  );
});

test('16. POST /contacts 409 race where re-fetch fails (503) fails closed with ZERO mutations and succeeds signup', async () => {
  const db = makeD1();
  let contactGetCount = 0;
  await withMockFetch(
    baseResendMock({
      handle: async (call) => {
        if (call.method === 'GET' && call.path === '/contacts/race-503%40example.com') {
          contactGetCount++;
          return contactGetCount === 1
            ? jsonResponse({ name: 'not_found' }, 404)
            : jsonResponse({ message: 'Service Unavailable' }, 503);
        }
        if (call.method === 'POST' && call.path === '/contacts') {
          return jsonResponse({ name: 'conflict' }, 409);
        }
        return null;
      },
    }),
    async (calls) => {
      const res = await onRequestPost({
        request: makeFormRequest({
          kind: 'tow_report',
          email: 'race-503@example.com',
          source: '/',
        }),
        env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
      });

      assert.equal(res.status, 303);
      assert.equal(res.headers.get('Set-Cookie'), null);
      assert.equal(contactGetCount, 2);
      assert.equal(db.rows.has('tow_report:race-503@example.com'), true);
      assert.equal(calls.filter((c) => c.method === 'PATCH' && c.path.endsWith('/topics')).length, 0);
      assert.equal(calls.filter((c) => c.path === '/events/send').length, 0);
    },
  );
});

test('17. Failed welcome event emits structured PII-free recovery log with contact_id, idempotency_key, and HTTP status', async () => {
  const db = makeD1();
  const capturedErrors = [];
  const origConsoleError = console.error;
  console.error = (...args) => {
    capturedErrors.push(args.map(String).join(' '));
  };

  try {
    await withMockFetch(
      baseResendMock({
        createdContactId: 'ct_recover_777',
        handle: async (call) => {
          if (call.path === '/events/send') {
            return jsonResponse({ message: 'Rate limited' }, 429);
          }
          return null;
        },
      }),
      async (calls) => {
        const res = await onRequestPost({
          request: makeFormRequest({
            kind: 'tow_report',
            email: 'recover.me@example.com',
            source: '/tow-report/',
          }),
          env: { GSD_LEADS_DB: db, RESEND_API_KEY: API_KEY },
        });

        assert.equal(res.status, 303);
      assert.match(res.headers.get('Set-Cookie'), /^gsd_new=tow-report;/);
        const ev = calls.find((c) => c.path === '/events/send');
        assert.ok(ev);

        const structuredLine = capturedErrors.find((line) =>
          line.includes('tow_report_welcome_event_failed'),
        );
        assert.ok(structuredLine, 'Must emit structured tow_report_welcome_event_failed log');
        assert.equal(
          structuredLine.includes('recover.me@example.com'),
          false,
          'Recovery log must not contain raw email address',
        );

        const parsed = JSON.parse(structuredLine);
        assert.equal(parsed.event, 'tow_report_welcome_event_failed');
        assert.equal(parsed.resend_event, 'gsd.towreport.subscribed');
        assert.equal(parsed.contact_id, 'ct_recover_777');
        assert.equal(parsed.idempotency_key, ev.headers['Idempotency-Key']);
        assert.equal(parsed.status, 429);
      },
    );
  } finally {
    console.error = origConsoleError;
  }
});
