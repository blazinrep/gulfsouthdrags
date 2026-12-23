import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const OFFICIAL_REVMIND_URL =
  'https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=revmind_founding_partner&utm_content=partner_link&selling_plan=1245478961&variant=40914412044337';
const OFFICIAL_REVMIND_URL_HTML = OFFICIAL_REVMIND_URL.replace(/&/g, '&amp;');

function makeTempRepo({ sponsorsOverride = null, createDummyRevmindAssets = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-sponsors-test-'));
  const copyEntries = [
    'build.py',
    'preflight.py',
    'tracks.json',
    'tow_reports.json',
    'articles.json',
    'race_results.json',
    'sponsors.json',
    'ads.txt',
    'assets',
    'functions',
  ];
  for (const entry of copyEntries) {
    const src = path.join(REPO_ROOT, entry);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(dir, entry), { recursive: true });
    }
  }
  if (createDummyRevmindAssets === false) {
    // Allow tests to explicitly simulate missing sponsor creative files
    fs.rmSync(path.join(dir, 'assets', 'revmind'), { recursive: true, force: true });
  } else if (createDummyRevmindAssets === true) {
    const revDir = path.join(dir, 'assets', 'revmind');
    fs.mkdirSync(revDir, { recursive: true });
    // Minimal valid JPEG header bytes for asset-existence tests
    const stubJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9]);
    fs.writeFileSync(path.join(revDir, 'revmind-banner.jpg'), stubJpeg);
    fs.writeFileSync(path.join(revDir, 'revmind-banner-qr.jpg'), stubJpeg);
  }
  if (sponsorsOverride !== null) {
    fs.writeFileSync(path.join(dir, 'sponsors.json'), JSON.stringify(sponsorsOverride, null, 2));
  }
  return dir;
}

// Keep sponsor lifecycle checks independent of the weekly event count.
function assertPageCount(dir, stdout, activeProfiles) {
  const read = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const { tracks, events, series } = read('tracks.json');
  const published = read('articles.json').articles.filter(a => a.published).length;
  const count = 9 + tracks.length + events.length + series.length
    + towReportSlugs(dir).length + published + Number(published > 0) + activeProfiles;
  assert.ok(stdout.includes(`pages: ${count} (expected ${count})`), stdout);
}

function runPreflight(dir, buildDate = null, buildNow = null) {
  const env = { ...process.env };
  if (buildDate) env.GSD_BUILD_DATE = buildDate;
  else delete env.GSD_BUILD_DATE;
  if (buildNow) env.GSD_BUILD_NOW = buildNow;
  else delete env.GSD_BUILD_NOW;
  try {
    const stdout = execFileSync('python3', ['preflight.py', '--root', dir], {
      cwd: dir,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout, stderr: '' };
  } catch (err) {
    return {
      ok: false,
      stdout: err.stdout ? String(err.stdout) : '',
      stderr: err.stderr ? String(err.stderr) : '',
      status: err.status,
    };
  }
}

function baseSponsors() {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'sponsors.json'), 'utf8'));
}

function activeSponsorsConfig(overrides = {}) {
  const cfg = baseSponsors();
  Object.assign(cfg.sponsors[0], {
    branding_activation_status: 'active',
    activation_date: '2026-12-15',
    expiry_date: '2027-12-15',
    assets_approved: true,
    chad_activation_approved: true,
    ...overrides,
  });
  return cfg;
}

function extractInlineScripts(htmlText) {
  const scripts = [];
  const re = /<script>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(htmlText)) !== null) {
    scripts.push(m[1]);
  }
  return scripts;
}

function towReportSlugs(dir) {
  return JSON.parse(fs.readFileSync(path.join(dir, 'tow_reports.json'), 'utf8')).reports.map((r) => r.slug);
}

function unescapeHtmlAttr(val) {
  return val.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function parseSponsorAnchors(htmlText) {
  const anchors = [];
  const re = /<a\b([^>]*)>/g;
  let m;
  while ((m = re.exec(htmlText)) !== null) {
    const attrsRaw = m[1];
    if (!attrsRaw.includes('data-sponsor-')) continue;
    const attrs = {};
    const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
    let am;
    while ((am = attrRe.exec(attrsRaw)) !== null) {
      attrs[am[1]] = am[2] !== undefined ? unescapeHtmlAttr(am[2]) : '';
    }
    anchors.push(attrs);
  }
  return anchors;
}

function createSponsorDomHarness(htmlText, consentValuesByStatus) {
  const inlineScripts = extractInlineScripts(htmlText);
  const consentScript = inlineScripts.find((s) => s.includes('CONSENT_MODE_DATA_READY'));
  const trackingScript = inlineScripts.find((s) => s.includes('__gsdSponsorState'));
  assert.ok(consentScript, 'Expected consent script in generated HTML');
  assert.ok(trackingScript, 'Expected sponsor tracking script in generated HTML');

  const anchors = parseSponsorAnchors(htmlText).map((attrs) => {
    const listeners = {};
    return {
      attrs,
      href: attrs.href || '',
      getAttribute(name) {
        return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
      },
      addEventListener(evt, fn) {
        listeners[evt] = listeners[evt] || [];
        listeners[evt].push(fn);
      },
      click() {
        for (const fn of listeners.click || []) fn();
      },
    };
  });

  const windowListeners = {};
  const appendedScripts = [];
  const observers = [];
  let reloaded = false;
  const cookieWrites = [];

  class MockIntersectionObserver {
    constructor(cb, opts) {
      this.cb = cb;
      this.opts = opts;
      this.targets = [];
      this.disconnected = false;
      observers.push(this);
    }
    observe(el) {
      this.targets.push(el);
    }
    disconnect() {
      this.disconnected = true;
    }
    triggerIntersect(isIntersecting = true) {
      if (this.disconnected) return;
      for (const target of [...this.targets]) {
        this.cb([{ target, isIntersecting }]);
      }
    }
  }

  let currentConsent = consentValuesByStatus;
  let tcfListener = null;

  const sandboxWindow = {
    location: {
      hostname: 'gulfsouthdrags.com',
      href: 'https://gulfsouthdrags.com/',
      reload() { reloaded = true; },
    },
    addEventListener(evt, fn) {
      windowListeners[evt] = windowListeners[evt] || [];
      windowListeners[evt].push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of windowListeners[evt.type] || []) fn(evt);
    },
    IntersectionObserver: MockIntersectionObserver,
    googlefc: {
      callbackQueue: [],
      ConsentModePurposeStatusEnum: {
        CONSENT_MODE_PURPOSE_STATUS_GRANTED: 1,
        CONSENT_MODE_PURPOSE_STATUS_DENIED: 2,
        CONSENT_MODE_PURPOSE_STATUS_NOT_APPLICABLE: 3,
        CONSENT_MODE_PURPOSE_STATUS_NOT_CONFIGURED: 4,
        CONSENT_MODE_PURPOSE_STATUS_UNKNOWN: 0,
      },
      getGoogleConsentModeValues() {
        return currentConsent;
      },
    },
    __tcfapi(cmd, _ver, cb) {
      if (cmd === 'addEventListener') tcfListener = cb;
    },
  };

  const sandboxDocument = {
    _cookie: '_ga=GA1.2.123; _gid=GA1.2.456',
    get cookie() { return this._cookie; },
    set cookie(v) { cookieWrites.push(v); },
    head: {
      appendChild(el) { appendedScripts.push(el); },
    },
    createElement(tag) {
      return { tag, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    },
    querySelectorAll(sel) {
      if (sel === '[data-sponsor-click]') {
        return anchors.filter((a) => Object.prototype.hasOwnProperty.call(a.attrs, 'data-sponsor-click'));
      }
      if (sel === '[data-sponsor-impression]') {
        return anchors.filter((a) => Object.prototype.hasOwnProperty.call(a.attrs, 'data-sponsor-impression'));
      }
      return [];
    },
  };

  const context = vm.createContext({
    window: sandboxWindow,
    document: sandboxDocument,
    IntersectionObserver: MockIntersectionObserver,
    Event: class MockEvent { constructor(type) { this.type = type; } },
    setTimeout,
    Date,
  });

  vm.runInContext(consentScript, context);
  vm.runInContext(trackingScript, context);

  function fireConsentReady() {
    for (const item of sandboxWindow.googlefc.callbackQueue) {
      if (item && typeof item.CONSENT_MODE_DATA_READY === 'function') {
        item.CONSENT_MODE_DATA_READY();
      }
      if (item && typeof item.CONSENT_API_READY === 'function') {
        item.CONSENT_API_READY();
      }
    }
  }

  function updateConsentUserAction(nextConsent) {
    currentConsent = nextConsent;
    assert.ok(tcfListener, 'Expected __tcfapi listener');
    tcfListener({ eventStatus: 'useractioncomplete' }, true);
  }

  function getGtagEvents(eventName = null) {
    const dl = sandboxWindow.dataLayer || [];
    const events = [];
    for (const entry of dl) {
      const arr = Array.from(entry);
      if (arr[0] === 'event') {
        if (!eventName || arr[1] === eventName) {
          events.push({ name: arr[1], params: arr[2] });
        }
      }
    }
    return events;
  }

  return {
    window: sandboxWindow,
    anchors,
    observers,
    appendedScripts,
    cookieWrites,
    get reloaded() { return reloaded; },
    fireConsentReady,
    updateConsentUserAction,
    getGtagEvents,
  };
}

test('1. Pending sponsor (pending_final_approval) never appears publicly, even on activation_date', () => {
  const pendingCfg = baseSponsors();
  pendingCfg.sponsors[0].branding_activation_status = 'pending_final_approval';
  pendingCfg.sponsors[0].chad_activation_approved = false;

  const dir = makeTempRepo({ sponsorsOverride: pendingCfg, createDummyRevmindAssets: true });
  try {
    for (const testDate of ['2026-12-14', '2026-12-15']) {
      const res = runPreflight(dir, testDate);
      assert.equal(res.ok, true, `Expected preflight PASS on ${testDate}:\n${res.stdout}\n${res.stderr}`);
      assertPageCount(dir, res.stdout, 0);

      const home = fs.readFileSync(path.join(dir, 'site', 'index.html'), 'utf8');
      const partners = fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8');
      const sitemap = fs.readFileSync(path.join(dir, 'site', 'sitemap.xml'), 'utf8');

      assert.equal(fs.existsSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html')), false);
      assert.equal(fs.existsSync(path.join(dir, 'site', 'assets', 'revmind')), false, 'Pending sponsor assets must not be published into site/assets/');
      assert.doesNotMatch(home, /class="sponsor-placement|revmind|__gsdSponsorState/i);
      for (const slug of towReportSlugs(dir)) {
        const towReport = fs.readFileSync(path.join(dir, 'site', 'tow-report', slug, 'index.html'), 'utf8');
        assert.doesNotMatch(towReport, /class="sponsor-placement|revmind|__gsdSponsorState/i);
      }
      assert.doesNotMatch(partners, /RevMind|\/partners\/revmind\//);
      assert.doesNotMatch(sitemap, /\/partners\/revmind\//);

      // Public pricing ($350 upfront / 12 months, two positions remaining) stays intact
      assert.match(home, /\$350 upfront for 12 months/);
      assert.match(home, /two remain/i);
      assert.match(partners, /\$350 upfront for 12 months/);
      assert.match(partners, /two remain/i);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('2. Confirmed repo schedule (2026-12-15..2027-12-15) respects Central Time midnight boundaries (no early UTC activation)', () => {
  const cfg = baseSponsors();
  assert.equal(cfg.sponsors[0].branding_activation_status, 'active');
  assert.equal(cfg.sponsors[0].chad_activation_approved, true);
  assert.equal(cfg.sponsors[0].assets_approved, true);
  assert.equal(cfg.sponsors[0].activation_date, '2026-12-15');
  assert.equal(cfg.sponsors[0].expiry_date, '2027-12-15');

  const dir = makeTempRepo({ createDummyRevmindAssets: 'keep' });
  try {
    // 2026-12-14 23:59:59 CST == 2026-12-15T05:59:59Z (already Dec 15 in UTC, still Dec 14 in Central Time)
    const beforeMidnight = runPreflight(dir, null, '2026-12-15T05:59:59Z');
    assert.equal(beforeMidnight.ok, true, `Expected PASS before Central midnight:\n${beforeMidnight.stdout}\n${beforeMidnight.stderr}`);
    assertPageCount(dir, beforeMidnight.stdout, 0);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html')), false);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'assets', 'revmind')), false);
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'site', 'index.html'), 'utf8'), /class="sponsor-placement|revmind/i);
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8'), /RevMind/);

    // 2026-12-15 00:00:00 CST == 2026-12-15T06:00:00Z -> activates on Central Time start date
    const atMidnight = runPreflight(dir, null, '2026-12-15T06:00:00Z');
    assert.equal(atMidnight.ok, true, `Expected PASS at Central midnight:\n${atMidnight.stdout}\n${atMidnight.stderr}`);
    assertPageCount(dir, atMidnight.stdout, 1);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html')), true);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'assets', 'revmind', 'revmind-banner.jpg')), true);

    // 2027-12-15 23:59:59 CST == 2027-12-16T05:59:59Z -> still active on final day Central Time
    const endOfTerm = runPreflight(dir, null, '2027-12-16T05:59:59Z');
    assert.equal(endOfTerm.ok, true);
    assertPageCount(dir, endOfTerm.stdout, 1);

    // 2027-12-16 00:00:00 CST == 2027-12-16T06:00:00Z -> automatically expired, permanent recognition kept
    const afterExpiry = runPreflight(dir, null, '2027-12-16T06:00:00Z');
    assert.equal(afterExpiry.ok, true);
    assertPageCount(dir, afterExpiry.stdout, 0);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html')), false);
    assert.match(fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8'), /<strong>RevMind<\/strong>/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3. Active sponsor renders on start date and expiry date with official sponsor tracking URL, non-QR web artwork, and single impression target', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: true,
  });
  try {
    for (const activeDate of ['2026-12-15', '2027-06-01', '2027-12-15']) {
      const res = runPreflight(dir, activeDate);
      assert.equal(res.ok, true, `Expected preflight PASS on ${activeDate}:\n${res.stdout}\n${res.stderr}`);
      assertPageCount(dir, res.stdout, 1);

      const home = fs.readFileSync(path.join(dir, 'site', 'index.html'), 'utf8');
      const profile = fs.readFileSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html'), 'utf8');
      const partners = fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8');
      const sitemap = fs.readFileSync(path.join(dir, 'site', 'sitemap.xml'), 'utf8');

      // Homepage placement
      assert.match(home, /src="\/assets\/revmind\/revmind-banner\.jpg"/);
      assert.doesNotMatch(home, /revmind-banner-qr\.jpg/);
      const homeAnchors = parseSponsorAnchors(home);
      assert.equal(homeAnchors.length, 1);
      assert.equal(homeAnchors[0].href, OFFICIAL_REVMIND_URL);
      assert.equal(homeAnchors[0].rel, 'sponsored noopener');
      assert.equal(homeAnchors[0].target, '_blank');
      assert.ok(home.includes(`href="${OFFICIAL_REVMIND_URL_HTML}"`));

      // Tow Report web placements use official sponsor tracking URL verbatim and non-QR artwork
      for (const slug of towReportSlugs(dir)) {
        const tow = fs.readFileSync(path.join(dir, 'site', 'tow-report', slug, 'index.html'), 'utf8');
        assert.match(tow, /src="\/assets\/revmind\/revmind-banner\.jpg"/);
        assert.doesNotMatch(tow, /revmind-banner-qr\.jpg/);
        const towAnchors = parseSponsorAnchors(tow);
        assert.equal(towAnchors.length, 1);
        assert.equal(towAnchors[0].href, OFFICIAL_REVMIND_URL);
        assert.equal(towAnchors[0].rel, 'sponsored noopener');
        assert.equal(towAnchors[0].target, '_blank');
        assert.equal(towAnchors[0]['data-placement'], 'tow-report-web');
      }

      // Profile page has exactly 1 impression element (banner) and 2 click elements (banner + CTA)
      const profileAnchors = parseSponsorAnchors(profile);
      const impressionAnchors = profileAnchors.filter((a) => 'data-sponsor-impression' in a);
      const clickAnchors = profileAnchors.filter((a) => 'data-sponsor-click' in a);
      assert.equal(impressionAnchors.length, 1, 'Profile page must track exactly 1 impression target');
      assert.equal(impressionAnchors[0]['data-placement'], 'partner-profile');
      assert.equal(clickAnchors.length, 2, 'Profile page must track clicks on banner and CTA');
      assert.deepEqual(clickAnchors.map((a) => a['data-placement']), ['partner-profile', 'partner-profile-cta']);
      for (const a of clickAnchors) {
        assert.equal(a.rel, 'sponsored noopener');
        assert.equal(a.target, '_blank');
        assert.equal(a.href, OFFICIAL_REVMIND_URL);
      }
      assert.match(profile, /src="\/assets\/revmind\/revmind-banner\.jpg"/);
      assert.doesNotMatch(profile, /revmind-banner-qr\.jpg/);

      // Partners page lists active founding partner with profile link and official tracking URL
      assert.match(partners, /<strong>RevMind<\/strong> by Redstone Performance Nutrition/);
      assert.match(partners, /\/partners\/revmind\//);
      assert.match(sitemap, /https:\/\/gulfsouthdrags\.com\/partners\/revmind\//);
    }

    // Email & social docs retain QR artwork + official sponsor tracking URL
    const doc = fs.readFileSync(path.join(REPO_ROOT, 'docs', 'sponsors', 'revmind-activation.md'), 'utf8');
    assert.match(doc, /revmind-banner-qr\.jpg/);
    assert.ok(doc.includes(OFFICIAL_REVMIND_URL), 'Activation doc must contain verbatim official sponsor URL');
    assert.ok(doc.includes(OFFICIAL_REVMIND_URL_HTML), 'Email snippet must contain HTML-escaped official sponsor URL');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('4. Expired sponsor automatically stops all paid placements on daily rebuild while preserving permanent founding recognition', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: true,
  });
  try {
    const res = runPreflight(dir, '2027-12-16'); // 1 day after expiry_date 2027-12-15
    assert.equal(res.ok, true, `Expected preflight PASS after expiry:\n${res.stdout}\n${res.stderr}`);
    assertPageCount(dir, res.stdout, 0);
    assert.match(res.stdout, /broken internal links: 0/);

    const home = fs.readFileSync(path.join(dir, 'site', 'index.html'), 'utf8');
    const partners = fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8');
    const sitemap = fs.readFileSync(path.join(dir, 'site', 'sitemap.xml'), 'utf8');

    // All paid placements stopped automatically
    assert.doesNotMatch(home, /class="sponsor-placement|revmind/i);
    for (const slug of towReportSlugs(dir)) {
      const tow = fs.readFileSync(path.join(dir, 'site', 'tow-report', slug, 'index.html'), 'utf8');
      assert.doesNotMatch(tow, /class="sponsor-placement|revmind/i);
    }
    assert.equal(fs.existsSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html')), false);
    assert.doesNotMatch(sitemap, /\/partners\/revmind\//);

    // Permanent founding recognition preserved separately on /partners/ without broken profile link
    assert.match(partners, /<h2>Founding partners<\/h2>/);
    assert.match(partners, /<strong>RevMind<\/strong> by Redstone Performance Nutrition &mdash; Founding Trackside Partner\./);
    assert.match(partners, /Permanent founding recognition is separate from paid advertising placements/);
    assert.doesNotMatch(partners, /\/partners\/revmind\//);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('5. Safeguards fail closed on missing approvals, missing dates, missing assets, bad date range, and category exclusivity conflicts', () => {
  const cases = [
    {
      name: 'active without Chad approval',
      cfg: activeSponsorsConfig({ chad_activation_approved: false }),
      assets: true,
      errRe: /marked active without/i,
    },
    {
      name: 'active without asset approval',
      cfg: activeSponsorsConfig({ assets_approved: false }),
      assets: true,
      errRe: /marked active without/i,
    },
    {
      name: 'active without dates',
      cfg: activeSponsorsConfig({ activation_date: null, expiry_date: null }),
      assets: true,
      errRe: /marked active without/i,
    },
    {
      name: 'active with missing JPEG asset files on disk',
      cfg: activeSponsorsConfig(),
      assets: false,
      errRe: /missing asset/i,
    },
    {
      name: 'expiry_date precedes activation_date',
      cfg: activeSponsorsConfig({ activation_date: '2027-12-15', expiry_date: '2026-12-15' }),
      assets: true,
      errRe: /precedes activation_date/i,
    },
    {
      name: 'category exclusivity conflict (case-insensitive)',
      cfg: (() => {
        const c = baseSponsors();
        c.sponsors.push({
          ...c.sponsors[0],
          slug: 'rival-supp',
          name: 'RivalSupp',
          category: '  Focus/Performance Nutrition Supplements  ',
          reservation_status: 'reserved',
          branding_activation_status: 'pending_final_approval',
        });
        return c;
      })(),
      assets: false,
      errRe: /category conflict/i,
    },
  ];

  for (const tc of cases) {
    const dir = makeTempRepo({ sponsorsOverride: tc.cfg, createDummyRevmindAssets: tc.assets });
    try {
      const res = runPreflight(dir, '2026-12-15');
      assert.equal(res.ok, false, `Expected failure for case "${tc.name}", got PASS:\n${res.stdout}`);
      assert.match(res.stdout + res.stderr, tc.errRe, `Case "${tc.name}" error mismatch`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('6. Analytics consent DENIED never loads gtag or sends sponsor_impression / sponsor_click', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: true,
  });
  try {
    assert.equal(runPreflight(dir, '2026-12-15').ok, true);
    const profileHtml = fs.readFileSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html'), 'utf8');

    const harness = createSponsorDomHarness(profileHtml, {
      analyticsStoragePurposeConsentStatus: 2, // DENIED
      adStoragePurposeConsentStatus: 2,
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    });

    // Trigger visibility & clicks BEFORE and AFTER consent resolves as DENIED
    harness.observers.forEach((o) => o.triggerIntersect(true));
    harness.anchors.forEach((a) => a.click());
    harness.fireConsentReady();
    harness.anchors.forEach((a) => a.click());

    assert.equal(typeof harness.window.gtag, 'undefined', 'gtag must never load when analytics denied');
    assert.equal(harness.appendedScripts.length, 0, 'No Google scripts may append when consent denied');
    assert.equal(harness.getGtagEvents().length, 0, 'Zero GA4 events permitted when analytics denied');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('7. Async consent race queues eligible impression until analytics-ready and fires exactly once without duplicating on profile page', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: true,
  });
  try {
    assert.equal(runPreflight(dir, '2026-12-15').ok, true);
    const profileHtml = fs.readFileSync(path.join(dir, 'site', 'partners', 'revmind', 'index.html'), 'utf8');

    const harness = createSponsorDomHarness(profileHtml, {
      analyticsStoragePurposeConsentStatus: 3, // NOT_APPLICABLE (e.g. US visitor)
      adStoragePurposeConsentStatus: 2,        // ads denied; analytics still allowed separately
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    });

    // 1. Banner enters viewport BEFORE Funding Choices resolves asynchronously
    assert.equal(harness.observers.length, 1, 'Only 1 IntersectionObserver on /partners/revmind/ (banner only)');
    harness.observers[0].triggerIntersect(true);
    assert.equal(typeof harness.window.gtag, 'undefined', 'Still waiting on Funding Choices');

    // 2. Funding Choices resolves -> loadAnalytics() runs -> dispatches gsd:analytics-ready -> flushes queued impression
    harness.fireConsentReady();
    assert.equal(typeof harness.window.gtag, 'function', 'gtag loaded after analytics consent/not-applicable');
    assert.equal(harness.appendedScripts.length, 1, 'Only GA4 script loaded when ads denied');
    assert.match(harness.appendedScripts[0].src, /googletagmanager\.com\/gtag\/js\?id=G-0HMR00W28S/);

    const impressions = harness.getGtagEvents('sponsor_impression');
    assert.equal(impressions.length, 1, 'Queued impression must fire exactly once');
    assert.deepEqual({ ...impressions[0].params }, {
      sponsor: 'revmind',
      placement: 'partner-profile',
      link_url: OFFICIAL_REVMIND_URL,
    });

    // 3. Re-dispatching gsd:analytics-ready must NEVER duplicate the impression
    harness.window.dispatchEvent({ type: 'gsd:analytics-ready' });
    assert.equal(harness.getGtagEvents('sponsor_impression').length, 1);

    // 4. Banner click vs CTA click fire distinct placement values
    harness.anchors[0].click();
    harness.anchors[1].click();
    const clicks = harness.getGtagEvents('sponsor_click');
    assert.equal(clicks.length, 2);
    assert.equal(clicks[0].params.placement, 'partner-profile');
    assert.equal(clicks[1].params.placement, 'partner-profile-cta');

    // 5. Consent withdrawal clears analytics cookies and reloads page
    harness.updateConsentUserAction({
      analyticsStoragePurposeConsentStatus: 2, // DENIED
      adStoragePurposeConsentStatus: 2,
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    });
    assert.equal(harness.reloaded, true, 'Withdrawing analytics consent must reload page');
    assert.ok(harness.cookieWrites.some((c) => c.startsWith('_ga=;')), 'Analytics cookies must be cleared on withdrawal');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('8. Analytics granted BEFORE banner scrolls into view fires impression once immediately upon intersection', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: true,
  });
  try {
    assert.equal(runPreflight(dir, '2026-12-15').ok, true);
    const homeHtml = fs.readFileSync(path.join(dir, 'site', 'index.html'), 'utf8');

    const harness = createSponsorDomHarness(homeHtml, {
      analyticsStoragePurposeConsentStatus: 1, // GRANTED
      adStoragePurposeConsentStatus: 1,
      adUserDataPurposeConsentStatus: 1,
      adPersonalizationPurposeConsentStatus: 1,
    });

    harness.fireConsentReady();
    assert.equal(harness.getGtagEvents('sponsor_impression').length, 0, 'No impression before banner is visible');

    harness.observers[0].triggerIntersect(true);
    harness.observers[0].triggerIntersect(true); // disconnected, must not duplicate
    const impressions = harness.getGtagEvents('sponsor_impression');
    assert.equal(impressions.length, 1);
    assert.equal(impressions[0].params.placement, 'homepage');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('9. Approved Jarvis desktop 650px banner cap and mobile recruitment CTA CSS remain preserved', () => {
  const css = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'style.css'), 'utf8');
  assert.match(css, /\.sponsor-placement \.sponsor-banner-link\s*\{\s*max-width:\s*650px;/);
  assert.match(css, /\.partner-btn\s*\{\s*white-space:\s*normal;\s*overflow-wrap:\s*break-word;/);
  const home = fs.readFileSync(path.join(REPO_ROOT, 'site', 'index.html'), 'utf8');
  assert.match(home, /style\.css\?v=20261222-race-spotlight-v1/);
});

test('10. Committed RevMind JPEGs exist in assets/revmind/, are valid JPEGs, and pass active build without stubs', () => {
  for (const name of ['revmind-banner.jpg', 'revmind-banner-qr.jpg']) {
    const p = path.join(REPO_ROOT, 'assets', 'revmind', name);
    assert.equal(fs.existsSync(p), true, `Missing committed asset ${name}`);
    const buf = fs.readFileSync(p);
    assert.ok(buf.length > 50_000 && buf.length < 250_000, `${name} unexpected byte size: ${buf.length}`);
    assert.equal(buf[0], 0xff);
    assert.equal(buf[1], 0xd8);
  }
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: 'keep',
  });
  try {
    const res = runPreflight(dir, '2026-12-15');
    assert.equal(res.ok, true, `Active build with committed JPEGs failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'assets', 'revmind', 'revmind-banner.jpg')), true);
    assert.equal(fs.existsSync(path.join(dir, 'site', 'assets', 'revmind', 'revmind-banner-qr.jpg')), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('11. Partners page editorial polish preserves headline, pricing, 8 benefits, PDF, and visible email label without altering unrelated forms', () => {
  const partners = fs.readFileSync(path.join(REPO_ROOT, 'site', 'partners', 'index.html'), 'utf8');
  const home = fs.readFileSync(path.join(REPO_ROOT, 'site', 'index.html'), 'utf8');

  // Headline, $350 pricing, availability subtitle, and PDF download preserved
  assert.match(partners, /<h1>Reach racers before they hook up the trailer\.<\/h1>/);
  assert.match(partners, /Founding Trackside Partner &middot; \$350 upfront for 12 months &middot; one of three positions sold, two remaining/);
  assert.match(partners, /href="\/assets\/founding-trackside-partner\.pdf" download/);

  // 1. Two-paragraph intro box
  assert.match(partners, /<div class="answer">\n<p>Gulf South Drags is building a trusted regional resource for racers planning their next race weekend\. Founding partners gain year-round visibility within the racing community while supporting independent race coverage\.<\/p>\n<p>Your 12-month sponsorship begins on the agreed activation date\. Founding partners receive priority renewal opportunities, with future pricing to be determined\.<\/p>\n<\/div>/);

  // 2 & 3. All 8 offer cards preserved with updated Founding recognition & Priority renewal copy
  assert.equal((partners.match(/class="partner-offer-card"/g) || []).length, 8);
  assert.match(partners, /<b>Founding recognition<\/b><span>Permanent recognition as one of our original Founding Trackside Partners\.<\/span>/);
  assert.match(partners, /<b>Priority renewal<\/b><span>First opportunity to renew your sponsorship at the end of your term\.<\/span>/);

  // 4 & 5. Heading updated, What we will not sell removed, Editorial independence preserved unchanged
  assert.match(partners, /<h2>Who Should Advertise With Us<\/h2>/);
  assert.doesNotMatch(partners, /Who fits/i);
  assert.doesNotMatch(partners, /What we will not sell/i);
  assert.match(partners, /<h2>Editorial independence<\/h2>\n<p>Sponsorship buys clearly labeled exposure only\. It does not influence factual track or race information, verification, warnings, or editorial decisions\.<\/p>/);

  // 6-10. Sponsorship inquiry section & visible properly associated Email address label
  assert.match(partners, /<h2>Become a Founding Trackside Partner<\/h2>/);
  assert.match(partners, /Tell us about your business\. We&rsquo;d love to explore how Gulf South Drags can help you reach the racing community\./);
  assert.match(partners, /<label for="partner-message">Tell us about your products or services<\/label>/);
  assert.doesNotMatch(partners, /What do you sell racers\?/);
  assert.match(partners, /<label for="lead-email-partners-page">Email address<\/label>\n<input id="lead-email-partners-page" type="email" name="email"/);
  assert.match(partners, /<button class="btn" type="submit">Inquire About Sponsorship<\/button>/);

  // Unrelated homepage Tow Report signup form remains unchanged (sr-only label preserved)
  assert.match(home, /<label class="sr-only" for="lead-email-homepage">Email address<\/label>/);
});

test('12. /partners/ renders active sponsor artwork card with preserved UTMs, rel=sponsored, category exclusivity, and consent-gated tracking (while staying text-only when expired and hidden when pending)', () => {
  const dir = makeTempRepo({
    sponsorsOverride: activeSponsorsConfig(),
    createDummyRevmindAssets: 'keep',
  });
  try {
    // Active state: artwork card present with exact partner_profile UTM, non-QR image, and single impression target
    const activeRes = runPreflight(dir, '2026-12-15');
    assert.equal(activeRes.ok, true, `Expected PASS on active date:\n${activeRes.stdout}\n${activeRes.stderr}`);
    const partnersActive = fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8');

    assert.match(partnersActive, /class="founding-partner-card"/);
    assert.match(partnersActive, /src="\/assets\/revmind\/revmind-banner\.jpg"/);
    assert.doesNotMatch(partnersActive, /revmind-banner-qr\.jpg/);
    assert.match(partnersActive, /<strong>RevMind<\/strong> by Redstone Performance Nutrition/);
    assert.match(partnersActive, /Exclusive category<\/span> focus\/performance nutrition supplements/);
    assert.match(partnersActive, /&ldquo;composure under pressure,&rdquo; &ldquo;mental clarity,&rdquo; and &ldquo;pharmacist formulated\.&rdquo;/);
    assert.doesNotMatch(partnersActive, /&rdquo;,/);
    assert.match(partnersActive, /href="\/partners\/revmind\/"/);

    const anchors = parseSponsorAnchors(partnersActive);
    const impressions = anchors.filter((a) => 'data-sponsor-impression' in a);
    const clicks = anchors.filter((a) => 'data-sponsor-click' in a);
    assert.equal(impressions.length, 1, '/partners/ card must have exactly 1 impression target (artwork link)');
    assert.equal(impressions[0]['data-placement'], 'partners-directory');
    assert.equal(clicks.length, 2, '/partners/ card must track clicks on artwork and Visit CTA');
    assert.deepEqual(clicks.map((a) => a['data-placement']), ['partners-directory', 'partners-directory-cta']);
    for (const a of clicks) {
      assert.equal(a.rel, 'sponsored noopener');
      assert.equal(a.target, '_blank');
      assert.equal(a.href, OFFICIAL_REVMIND_URL);
    }

    // Consent DENIED on /partners/ sends zero GA4 events
    const deniedHarness = createSponsorDomHarness(partnersActive, {
      analyticsStoragePurposeConsentStatus: 2,
      adStoragePurposeConsentStatus: 2,
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    });
    deniedHarness.observers.forEach((o) => o.triggerIntersect(true));
    deniedHarness.fireConsentReady();
    deniedHarness.anchors.forEach((a) => a.click());
    assert.equal(deniedHarness.getGtagEvents().length, 0);

    // Expired state: artwork card and tracking script removed; permanent text-only recognition retained
    const expiredRes = runPreflight(dir, '2027-12-16');
    assert.equal(expiredRes.ok, true);
    const partnersExpired = fs.readFileSync(path.join(dir, 'site', 'partners', 'index.html'), 'utf8');
    assert.doesNotMatch(partnersExpired, /class="founding-partner-card"|revmind-banner\.jpg|__gsdSponsorState|\/partners\/revmind\//);
    assert.match(partnersExpired, /class="founding-partner-retired"/);
    assert.match(partnersExpired, /<strong>RevMind<\/strong> by Redstone Performance Nutrition &mdash; Founding Trackside Partner\./);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('13. Branded Founding Trackside Partner PDF is synced, single-page, preserves $350 pricing, spaced wordmark, and URI links without overflow', () => {
  const srcPdf = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'founding-trackside-partner.pdf'));
  const sitePdf = fs.readFileSync(path.join(REPO_ROOT, 'site', 'assets', 'founding-trackside-partner.pdf'));
  assert.equal(Buffer.compare(srcPdf, sitePdf), 0, 'assets/ and site/assets/ PDFs must match');
  assert.match(srcPdf.subarray(0, 16).toString('latin1'), /^%PDF-1\.4/);

  const rawLatin = srcPdf.toString('latin1');
  assert.match(rawLatin, /\/Count 1\b/);
  assert.match(rawLatin, /mailto:chad@gilldigitalsolutions\.com/);
  assert.match(rawLatin, /https:\/\/gulfsouthdrags\.com/);

  const streamMatch = rawLatin.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
  assert.ok(streamMatch, 'Expected compressed content stream in PDF');
  const streamStart = srcPdf.indexOf(Buffer.from('stream\n')) + 7;
  const streamEnd = srcPdf.indexOf(Buffer.from('\nendstream'), streamStart);
  const content = zlib.inflateSync(srcPdf.subarray(streamStart, streamEnd)).toString('latin1');

  // Unchanged approved pricing & key copy
  assert.match(content, /\(\$350\) Tj/);
  assert.match(content, /\(12 MONTHS  \|  ONE PAYMENT\) Tj/);
  assert.match(content, /\(Limited to three founding partners\.\) Tj/);
  assert.match(content, /\(EDITORIAL INDEPENDENCE\) Tj/);

  // Header wordmark spacing fixed (DRAGS starts >= 205pt, clearing GULF SOUTH at 36..199.9pt)
  const dragsPos = content.match(/1 0 0 1 ([0-9.]+) 752 Tm \(DRAGS\) Tj/);
  assert.ok(dragsPos, 'Expected DRAGS header positioning');
  assert.ok(Number(dragsPos[1]) >= 205, `Expected spaced DRAGS x >= 205, got ${dragsPos[1]}`);
});
