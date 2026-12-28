import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function extractInlineScripts(htmlText) {
  const scripts = [];
  const re = /<script>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(htmlText)) !== null) {
    scripts.push(m[1]);
  }
  return scripts;
}

function unescapeHtmlAttr(val) {
  return val
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x27;/g, "'");
}

function parseElementsByTag(htmlText, tagName) {
  const els = [];
  const re = new RegExp(`<${tagName}\\b([^>]*)>`, 'g');
  let m;
  while ((m = re.exec(htmlText)) !== null) {
    const attrs = {};
    const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
    let am;
    while ((am = attrRe.exec(m[1])) !== null) {
      attrs[am[1]] = am[2] !== undefined ? unescapeHtmlAttr(am[2]) : '';
    }
    els.push(attrs);
  }
  return els;
}

function createShareDomHarness(htmlText, {
  consentValues,
  hasNativeShare = false,
  nativeShareImpl = null,
  hasClipboard = true,
  clipboardImpl = null,
  execCommandOk = true,
} = {}) {
  const scripts = extractInlineScripts(htmlText);
  const consentScript = scripts.find((s) => s.includes('CONSENT_MODE_DATA_READY'));
  const shareScript = scripts.find((s) => s.includes('__gsdTowShareInit'));
  assert.ok(consentScript, 'Expected consent script in Tow Report HTML');
  assert.ok(shareScript, 'Expected Share the Tow Report script in Tow Report HTML');

  const rawAnchors = parseElementsByTag(htmlText, 'a').filter((a) => 'data-share-link' in a);
  const rawButtons = parseElementsByTag(htmlText, 'button').filter(
    (b) => 'data-share-native' in b || 'data-share-copy' in b,
  );

  function makeEl(attrs, extra = {}) {
    const listeners = {};
    const classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    return {
      attrs,
      hidden: 'hidden' in attrs,
      textContent: extra.textContent || '',
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); },
      },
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
      querySelector(sel) {
        if (sel === '[data-share-copy-label]' && extra.labelEl) return extra.labelEl;
        return null;
      },
    };
  }

  const copyLabelEl = { textContent: 'Copy link' };
  const statusEl = { textContent: '' };
  const shareLinks = rawAnchors.map((a) => makeEl(a));
  const nativeBtnAttrs = rawButtons.find((b) => 'data-share-native' in b);
  const copyBtnAttrs = rawButtons.find((b) => 'data-share-copy' in b);
  assert.ok(nativeBtnAttrs, 'Expected native share button');
  assert.ok(copyBtnAttrs, 'Expected copy link button');

  const nativeBtn = makeEl(nativeBtnAttrs);
  const copyBtn = makeEl(copyBtnAttrs, { labelEl: copyLabelEl });

  const shareBar = {
    querySelector(sel) {
      if (sel === '[data-share-native]') return nativeBtn;
      if (sel === '[data-share-copy]') return copyBtn;
      if (sel === '[data-share-status]') return statusEl;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-share-link]') return shareLinks;
      return [];
    },
  };

  const copiedTexts = [];
  const nativeCalls = [];
  const execCommands = [];
  const appendedScripts = [];
  const windowListeners = {};

  const sandboxNavigator = {};
  if (hasNativeShare) {
    sandboxNavigator.share = (payload) => {
      nativeCalls.push(payload);
      if (nativeShareImpl) return nativeShareImpl(payload);
      return Promise.resolve();
    };
  }
  if (hasClipboard) {
    sandboxNavigator.clipboard = {
      writeText(text) {
        copiedTexts.push(text);
        if (clipboardImpl) return clipboardImpl(text);
        return Promise.resolve();
      },
    };
  }

  const sandboxWindow = {
    location: { hostname: 'gulfsouthdrags.com', href: 'https://gulfsouthdrags.com/tow-report/edition-4/' },
    addEventListener(evt, fn) {
      windowListeners[evt] = windowListeners[evt] || [];
      windowListeners[evt].push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of windowListeners[evt.type] || []) fn(evt);
    },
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
        return consentValues;
      },
    },
    __tcfapi() {},
  };

  const sandboxDocument = {
    title: 'Weekend Tow Report #4 - Gulf South Drags',
    cookie: '',
    head: {
      appendChild(el) { appendedScripts.push(el); },
    },
    body: {
      children: [],
      appendChild(el) { this.children.push(el); },
      removeChild(el) {
        const idx = this.children.indexOf(el);
        if (idx >= 0) this.children.splice(idx, 1);
      },
    },
    createElement(tag) {
      return {
        tag,
        value: '',
        style: {},
        attrs: {},
        setAttribute(k, v) { this.attrs[k] = v; },
        select() { this.selected = true; },
      };
    },
    execCommand(cmd) {
      execCommands.push(cmd);
      const last = sandboxDocument.body.children[sandboxDocument.body.children.length - 1];
      if (cmd === 'copy' && last && execCommandOk) copiedTexts.push(last.value);
      return execCommandOk;
    },
    querySelectorAll(sel) {
      if (sel === '[data-tow-share]') return [shareBar];
      return [];
    },
  };

  const context = vm.createContext({
    window: sandboxWindow,
    document: sandboxDocument,
    navigator: sandboxNavigator,
    Event: class MockEvent { constructor(type) { this.type = type; } },
    setTimeout: () => 1,
    clearTimeout: () => {},
    Promise,
  });

  vm.runInContext(consentScript, context);
  vm.runInContext(shareScript, context);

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

  function getGtagEvents(eventName = null) {
    const dl = sandboxWindow.dataLayer || [];
    const events = [];
    for (const entry of dl) {
      const arr = Array.from(entry);
      if (arr[0] === 'event' && (!eventName || arr[1] === eventName)) {
        events.push({ name: arr[1], params: arr[2] });
      }
    }
    return events;
  }

  return {
    window: sandboxWindow,
    shareLinks,
    nativeBtn,
    copyBtn,
    copyLabelEl,
    statusEl,
    copiedTexts,
    nativeCalls,
    execCommands,
    appendedScripts,
    fireConsentReady,
    getGtagEvents,
  };
}

test('1. Every Tow Report edition renders reusable Share the Tow Report controls and issue-specific social metadata', () => {
  const reports = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tow_reports.json'), 'utf8')).reports;
  assert.ok(reports.length >= 4, 'Expected at least 4 Tow Report editions');

  for (const r of reports) {
    const html = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tow-report', r.slug, 'index.html'), 'utf8');
    const expectedUrl = `https://gulfsouthdrags.com/tow-report/${r.slug}/`;
    const encodedUrl = encodeURIComponent(expectedUrl);

    // Issue-specific social preview metadata
    assert.match(html, new RegExp(`<link rel="canonical" href="${expectedUrl}">`));
    assert.match(html, /<meta property="og:type" content="article">/);
    assert.match(html, new RegExp(`<meta property="og:url" content="${expectedUrl}">`));
    assert.match(html, /<meta property="og:image" content="https:\/\/gulfsouthdrags\.com\/assets\/gulfsouthdrags-homepage-banner\.png">/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/gulfsouthdrags\.com\/assets\/gulfsouthdrags-homepage-banner\.png">/);
    assert.match(html, new RegExp(`<meta property="article:published_time" content="${r.date}">`));
    assert.ok(html.includes(r.subject), `Expected issue subject in ${r.slug}`);

    // Reusable Share the Tow Report section and all 6 channels
    assert.match(html, /id="share-tow-report" data-tow-share/);
    assert.match(html, /<h2>Share the Tow Report<\/h2>/);
    assert.match(html, new RegExp(`data-share-channel="facebook"[^>]*href="https://www\\.facebook\\.com/sharer/sharer\\.php\\?u=${encodedUrl}"`));
    assert.match(html, new RegExp(`data-share-channel="x"[^>]*href="https://x\\.com/intent/tweet\\?text=[^"]*&amp;url=${encodedUrl}"`));
    assert.match(html, new RegExp(`data-share-channel="sms"[^>]*href="sms:\\?&amp;body=[^"]*${encodedUrl}"`));
    assert.match(html, new RegExp(`data-share-channel="email"[^>]*href="mailto:\\?subject=[^"]*&amp;body=[^"]*${encodedUrl}"`));
    assert.match(html, new RegExp(`data-share-copy data-share-channel="copy_link"[^>]*data-share-url="${expectedUrl}"`));
    assert.match(html, new RegExp(`data-share-native data-share-channel="native"[^>]*data-share-url="${expectedUrl}"[^>]*hidden`));
  }

  // Archive page also has rich summary_large_image preview metadata
  const archiveHtml = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tow-report', 'index.html'), 'utf8');
  assert.match(archiveHtml, /<meta property="og:image" content="https:\/\/gulfsouthdrags\.com\/assets\/gulfsouthdrags-homepage-banner\.png">/);
  assert.match(archiveHtml, /<meta name="twitter:card" content="summary_large_image">/);
});

test('2. Publishing template automatically adds sharing and issue-specific social metadata to any new future Tow Report', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-tow-share-future-'));
  try {
    for (const entry of ['build.py', 'racing101.py', 'preflight.py', 'tracks.json', 'tow_reports.json', 'articles.json', 'race_results.json', 'sponsors.json', 'ads.txt', 'assets', 'functions']) {
      const src = path.join(REPO_ROOT, entry);
      if (fs.existsSync(src)) fs.cpSync(src, path.join(dir, entry), { recursive: true });
    }
    const towData = JSON.parse(fs.readFileSync(path.join(dir, 'tow_reports.json'), 'utf8'));
    const templateIssue = structuredClone(towData.reports[towData.reports.length - 1]);
    templateIssue.number = 99;
    templateIssue.slug = 'edition-99';
    templateIssue.date = '2026-12-20';
    templateIssue.checked = '2026-12-20';
    templateIssue.title = 'Weekend Tow Report #99';
    templateIssue.subject = 'Holiday Shootout confirmed at Gulfport';
    templateIssue.preview = 'Holiday Shootout runs Saturday with gates at 10 AM.';
    templateIssue.og_image = '/assets/revmind/revmind-banner.jpg';
    towData.reports.push(templateIssue);
    fs.writeFileSync(path.join(dir, 'tow_reports.json'), JSON.stringify(towData, null, 2));

    const out = execFileSync('python3', ['preflight.py', '--root', dir], {
      cwd: dir,
      env: { ...process.env, GSD_BUILD_DATE: '2026-12-15' },
      encoding: 'utf8',
    });
    assert.match(out, /PREFLIGHT: PASS/);

    const futureHtml = fs.readFileSync(path.join(dir, 'site', 'tow-report', 'edition-99', 'index.html'), 'utf8');
    const futureUrl = 'https://gulfsouthdrags.com/tow-report/edition-99/';
    assert.match(futureHtml, /<h2>Share the Tow Report<\/h2>/);
    assert.match(futureHtml, /Edition #99/);
    assert.match(futureHtml, new RegExp(`data-share-url="${futureUrl}"`));
    assert.match(futureHtml, /<meta property="og:title" content="Weekend Tow Report #99: Holiday Shootout confirmed at Gulfport — Gulf South Drags">/);
    assert.match(futureHtml, /<meta property="og:image" content="https:\/\/gulfsouthdrags\.com\/assets\/revmind\/revmind-banner\.jpg">/);
    assert.match(futureHtml, /<meta name="twitter:card" content="summary_large_image">/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3. Consent DENIED sends zero GA4 share events while Copy link and Native share still work smoothly', async () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tow-report', 'edition-4', 'index.html'), 'utf8');
  const h = createShareDomHarness(html, {
    consentValues: {
      analyticsStoragePurposeConsentStatus: 2, // DENIED
      adStoragePurposeConsentStatus: 2,
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    },
    hasNativeShare: true,
    hasClipboard: true,
  });

  h.fireConsentReady();
  assert.equal(h.nativeBtn.hidden, false, 'Native share button must unhide when navigator.share is supported');

  for (const link of h.shareLinks) link.click();
  h.copyBtn.click();
  h.nativeBtn.click();
  await new Promise((r) => setTimeout(r, 10));

  assert.deepEqual(h.copiedTexts, ['https://gulfsouthdrags.com/tow-report/edition-4/']);
  assert.equal(h.copyLabelEl.textContent, 'Copied!');
  assert.equal(h.statusEl.textContent, 'Link copied to clipboard.');
  assert.equal(h.nativeCalls.length, 1);
  assert.equal(h.nativeCalls[0].url, 'https://gulfsouthdrags.com/tow-report/edition-4/');

  assert.equal(typeof h.window.gtag, 'undefined', 'gtag must never load when analytics consent is denied');
  assert.equal(h.appendedScripts.length, 0);
  assert.equal(h.getGtagEvents().length, 0, 'Zero share analytics events permitted when consent is denied');
});

test('4. Consent GRANTED emits structured GA4 share events for all channels, hides native share when unsupported, and ignores native AbortError', async () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'site', 'tow-report', 'edition-4', 'index.html'), 'utf8');

  // Case A: Desktop (no navigator.share) + fallback execCommand copy
  const desktop = createShareDomHarness(html, {
    consentValues: {
      analyticsStoragePurposeConsentStatus: 1, // GRANTED
      adStoragePurposeConsentStatus: 1,
      adUserDataPurposeConsentStatus: 1,
      adPersonalizationPurposeConsentStatus: 1,
    },
    hasNativeShare: false,
    hasClipboard: false,
    execCommandOk: true,
  });
  desktop.fireConsentReady();
  assert.equal(desktop.nativeBtn.hidden, true, 'Native share must stay hidden when navigator.share is unavailable');

  for (const link of desktop.shareLinks) link.click();
  desktop.copyBtn.click();
  await new Promise((r) => setTimeout(r, 10));

  assert.deepEqual(desktop.execCommands, ['copy']);
  assert.deepEqual(desktop.copiedTexts, ['https://gulfsouthdrags.com/tow-report/edition-4/']);
  const desktopEvents = desktop.getGtagEvents('share');
  assert.deepEqual(
    desktopEvents.map((ev) => ev.params.method),
    ['facebook', 'x', 'sms', 'email', 'copy_link'],
  );
  for (const ev of desktopEvents) {
    assert.equal(ev.params.content_type, 'tow_report');
    assert.equal(ev.params.item_id, 'edition-4');
    assert.equal(ev.params.issue_number, '4');
    assert.equal(ev.params.share_url, 'https://gulfsouthdrags.com/tow-report/edition-4/');
  }

  // Case B: Mobile (navigator.share supported) -> resolves emits 'native'; AbortError emits nothing
  let shouldAbort = false;
  const mobile = createShareDomHarness(html, {
    consentValues: {
      analyticsStoragePurposeConsentStatus: 3, // NOT_APPLICABLE
      adStoragePurposeConsentStatus: 2,
      adUserDataPurposeConsentStatus: 2,
      adPersonalizationPurposeConsentStatus: 2,
    },
    hasNativeShare: true,
    nativeShareImpl: () => {
      if (shouldAbort) {
        const err = new Error('User canceled');
        err.name = 'AbortError';
        return Promise.reject(err);
      }
      return Promise.resolve();
    },
  });
  mobile.fireConsentReady();
  assert.equal(mobile.nativeBtn.hidden, false);

  shouldAbort = true;
  mobile.nativeBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(mobile.getGtagEvents('share').length, 0, 'Canceled native share must not emit analytics');

  shouldAbort = false;
  mobile.nativeBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  const nativeEvents = mobile.getGtagEvents('share');
  assert.equal(nativeEvents.length, 1);
  assert.equal(nativeEvents[0].params.method, 'native');
  assert.equal(nativeEvents[0].params.item_id, 'edition-4');
});
