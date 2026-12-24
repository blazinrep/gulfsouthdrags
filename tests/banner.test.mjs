import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function runBannerScript({ reducedMotion = false } = {}) {
  const scriptSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'assets', 'gsd-race-start-banner.js'),
    'utf8',
  );

  let rafCount = 0;
  let cancelCount = 0;
  let nextRafId = 1;
  const rafQueue = new Map();
  let drawImageCalls = 0;
  const mqListeners = [];

  const mockCtx = {
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    lineJoin: 'miter',
    shadowBlur: 0,
    shadowColor: '',
    strokeStyle: '',
    lineWidth: 1,
    fillStyle: '',
    save() {},
    restore() {},
    translate() {},
    scale() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    fillRect() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
    drawImage() {
      drawImageCalls += 1;
    },
    getImageData(_x, _y, w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) };
    },
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData() {},
  };

  const mockCanvas = {
    width: 2032,
    height: 774,
    getContext() {
      return mockCtx;
    },
  };

  const mockImg = {
    complete: true,
    naturalWidth: 2032,
    naturalHeight: 774,
    addEventListener() {},
  };

  const btnAttrs = {};
  const btnListeners = {};
  const mockBtn = {
    hidden: true,
    textContent: 'Ⅱ Pause',
    setAttribute(k, v) {
      btnAttrs[k] = v;
    },
    getAttribute(k) {
      return btnAttrs[k] ?? null;
    },
    addEventListener(evt, fn) {
      btnListeners[evt] = btnListeners[evt] || [];
      btnListeners[evt].push(fn);
    },
    click() {
      for (const fn of btnListeners.click || []) fn();
    },
  };

  const rootClasses = new Set();
  const mockRoot = {
    dataset: {},
    classList: {
      add(c) { rootClasses.add(c); },
      contains(c) { return rootClasses.has(c); },
    },
    querySelector(sel) {
      if (sel === '.gsd-banner-canvas') return mockCanvas;
      if (sel === '.gsd-banner-img') return mockImg;
      if (sel === '[data-gsd-banner-pause]') return mockBtn;
      return null;
    },
  };

  const mockWindow = {
    matchMedia(query) {
      assert.equal(query, '(prefers-reduced-motion: reduce)');
      return {
        matches: reducedMotion,
        addEventListener(evt, fn) {
          if (evt === 'change') mqListeners.push(fn);
        },
      };
    },
  };

  const mockDocument = {
    readyState: 'complete',
    hidden: false,
    addEventListener() {},
    createElement(tag) {
      if (tag === 'canvas') {
        return { width: 0, height: 0, getContext: () => mockCtx };
      }
      return {};
    },
    querySelectorAll(sel) {
      if (sel === '[data-gsd-banner]') return [mockRoot];
      return [];
    },
  };

  const context = vm.createContext({
    window: mockWindow,
    document: mockDocument,
    performance: { now: () => 100 },
    requestAnimationFrame(fn) {
      rafCount += 1;
      const id = nextRafId++;
      rafQueue.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) {
      cancelCount += 1;
      rafQueue.delete(id);
    },
    Math,
  });

  vm.runInContext(scriptSrc, context);

  return {
    root: mockRoot,
    btn: mockBtn,
    get rafCount() { return rafCount; },
    get cancelCount() { return cancelCount; },
    get drawImageCalls() { return drawImageCalls; },
    triggerReducedMotion(matches) {
      for (const fn of mqListeners) fn({ matches });
    },
  };
}

test('1. Optimized WebP banner exists, is synced to site/assets/, achieves >80% reduction, and preserves PNG + email header', () => {
  const pngPath = path.join(REPO_ROOT, 'assets', 'gulfsouthdrags-homepage-banner.png');
  const webpPath = path.join(REPO_ROOT, 'assets', 'gulfsouthdrags-homepage-banner.webp');
  const siteWebpPath = path.join(REPO_ROOT, 'site', 'assets', 'gulfsouthdrags-homepage-banner.webp');
  const emailHeaderPath = path.join(REPO_ROOT, 'assets', 'gulfsouthdrags-email-header-1200.jpg');
  const jsPath = path.join(REPO_ROOT, 'assets', 'gsd-race-start-banner.js');
  const siteJsPath = path.join(REPO_ROOT, 'site', 'assets', 'gsd-race-start-banner.js');

  assert.equal(fs.existsSync(pngPath), true, 'PNG fallback & OG image must remain preserved');
  assert.equal(fs.existsSync(webpPath), true, 'Optimized WebP banner must exist');
  assert.equal(fs.existsSync(siteWebpPath), true, 'Optimized WebP must be copied to site/assets/');
  assert.equal(fs.existsSync(emailHeaderPath), true, 'Email header JPG must remain untouched');
  assert.equal(fs.existsSync(jsPath), true);
  assert.equal(fs.existsSync(siteJsPath), true);

  const pngBuf = fs.readFileSync(pngPath);
  const webpBuf = fs.readFileSync(webpPath);
  const siteWebpBuf = fs.readFileSync(siteWebpPath);

  assert.equal(Buffer.compare(webpBuf, siteWebpBuf), 0, 'assets/ and site/assets/ WebP must match');
  assert.equal(webpBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(webpBuf.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.ok(webpBuf.length < pngBuf.length * 0.2, `Expected >80% reduction: webp=${webpBuf.length}, png=${pngBuf.length}`);
});

test('2. Homepage, Tow Report archive, and all Tow Report web editions use the Race Start WebP banner while preserving SEO OG PNG', () => {
  const towSlugs = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'tow_reports.json'), 'utf8'),
  ).reports.map((r) => r.slug);

  const targetPages = [
    path.join(REPO_ROOT, 'site', 'index.html'),
    path.join(REPO_ROOT, 'site', 'tow-report', 'index.html'),
    ...towSlugs.map((slug) => path.join(REPO_ROOT, 'site', 'tow-report', slug, 'index.html')),
  ];

  for (const pagePath of targetPages) {
    const html = fs.readFileSync(pagePath, 'utf8');
    assert.match(html, /rel="preload" as="image" type="image\/webp" href="\/assets\/gulfsouthdrags-homepage-banner\.webp"/);
    assert.match(html, /<script defer src="\/assets\/gsd-race-start-banner\.js\?v=20261224-race-start-v1"><\/script>/);
    assert.match(html, /data-gsd-banner/);
    assert.match(html, /<source srcset="\/assets\/gulfsouthdrags-homepage-banner\.webp" type="image\/webp">/);
    assert.match(html, /<canvas class="gsd-banner-canvas" width="2032" height="774" aria-hidden="true"><\/canvas>/);
    assert.match(html, /data-gsd-banner-pause/);
    // SEO Open Graph / Twitter metadata remains on PNG
    assert.match(html, /property="og:image" content="https:\/\/gulfsouthdrags\.com\/assets\/gulfsouthdrags-homepage-banner\.png"/);
  }

  // Mobile CSS must NOT crop the banner via fixed heights or object-fit: cover
  const css = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'style.css'), 'utf8');
  assert.doesNotMatch(css, /\.hero-brand-banner\s*\{[^}]*height:\s*2(?:05|30)px/);
  assert.doesNotMatch(css, /\.tow-web-banner\s*\{[^}]*height:\s*205px/);
});

test('3. Banner runtime supports Pause/Play controls and respects prefers-reduced-motion (initial and live toggle)', () => {
  // Normal motion: starts playing, Pause stops RAF, Play resumes
  const normal = runBannerScript({ reducedMotion: false });
  assert.equal(normal.root.classList.contains('is-ready'), true);
  assert.equal(normal.root.dataset.gsdBannerState, 'playing');
  assert.equal(normal.btn.hidden, false);
  assert.equal(normal.btn.textContent, 'Ⅱ Pause');
  assert.equal(normal.btn.getAttribute('aria-pressed'), 'false');
  assert.equal(normal.rafCount, 1);

  normal.btn.click();
  assert.equal(normal.root.dataset.gsdBannerState, 'paused');
  assert.equal(normal.btn.textContent, '▶ Play');
  assert.equal(normal.btn.getAttribute('aria-pressed'), 'true');
  assert.equal(normal.cancelCount, 1);

  normal.btn.click();
  assert.equal(normal.root.dataset.gsdBannerState, 'playing');
  assert.equal(normal.btn.textContent, 'Ⅱ Pause');
  assert.equal(normal.btn.getAttribute('aria-pressed'), 'false');
  assert.equal(normal.rafCount, 2);

  // Live OS reduced-motion toggle pauses active animation
  normal.triggerReducedMotion(true);
  assert.equal(normal.root.dataset.gsdBannerState, 'paused');
  assert.equal(normal.btn.textContent, '▶ Play');
  assert.equal(normal.btn.getAttribute('aria-pressed'), 'true');

  // Reduced motion on initial load: starts paused on static frame 0 with zero RAF calls
  const reduced = runBannerScript({ reducedMotion: true });
  assert.equal(reduced.root.classList.contains('is-ready'), true);
  assert.equal(reduced.root.dataset.gsdBannerState, 'paused');
  assert.equal(reduced.btn.hidden, false);
  assert.equal(reduced.btn.textContent, '▶ Play');
  assert.equal(reduced.btn.getAttribute('aria-pressed'), 'true');
  assert.equal(reduced.rafCount, 0, 'Reduced motion must not schedule animation frames on load');
  assert.ok(reduced.drawImageCalls >= 1, 'Static base frame must still render cleanly');
});
