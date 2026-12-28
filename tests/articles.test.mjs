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
const OFFICIAL_REVMIND_URL =
  'https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=revmind_founding_partner&utm_content=partner_link&selling_plan=1245478961&variant=40914412044337';
const PLACEHOLDER_SLUG = 'gulfport-junior-dragster-christmas-on-the-coast-2026-results';

function makeTempRepo(articlesOverride = null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsd-articles-test-'));
  for (const entry of ['build.py', 'preflight.py', 'tracks.json', 'tow_reports.json',
    'articles.json', 'race_results.json', 'sponsors.json', 'ads.txt', 'assets', 'functions']) {
    const src = path.join(REPO_ROOT, entry);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(dir, entry), { recursive: true });
  }
  if (articlesOverride !== null) {
    fs.writeFileSync(path.join(dir, 'articles.json'), JSON.stringify(articlesOverride, null, 2));
  }
  return dir;
}

function run(dir, script = 'preflight.py') {
  try {
    const stdout = execFileSync('python3', [script], {
      cwd: dir, encoding: 'utf8',
      env: { ...process.env, GSD_BUILD_DATE: '2026-12-22' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout };
  } catch (err) {
    return { ok: false, stdout: String(err.stdout || ''), stderr: String(err.stderr || '') };
  }
}

function read(dir, rel) { return fs.readFileSync(path.join(dir, 'site', rel), 'utf8'); }
function exists(dir, rel) { return fs.existsSync(path.join(dir, 'site', rel)); }

function testArticle(slug, overrides = {}) {
  return {
    slug, published: true, category: 'Race Spotlight',
    title: `Test story ${slug}`, dek: 'A test dek for framework verification.',
    date: '2026-12-22', checked: '2026-12-22', author: '',
    hero: { image: null, alt: '', credit: '', width: 1200, height: 630 },
    sections: [{ eyebrow: 'Test', heading: 'Test heading',
      paragraphs: ['Test paragraph one.'], bullets: ['Test bullet'] }],
    related_event_slug: 'gulfport-koc-jr-dragster-christmas-on-the-coast-2026',
    related_track_slug: 'gulfport-dragway',
    sources: [{ label: 'Example source', url: 'https://example.com/source' }],
    correction: null, recheck_note: null, ...overrides,
  };
}

test('1. Unpublished article is excluded from build, sitemap, llms, homepage, and Gulfport backlinks', () => {
  const dir = makeTempRepo({ homepage_article: { slug: PLACEHOLDER_SLUG, expires: null },
    articles: [testArticle(PLACEHOLDER_SLUG, { published: false })] });
  const r = run(dir);
  assert.equal(r.ok, true, r.stdout + (r.stderr || ''));
  assert.match(r.stdout, /PREFLIGHT: PASS/);
  assert.equal(exists(dir, `news/${PLACEHOLDER_SLUG}/index.html`), false);
  assert.equal(exists(dir, 'news/index.html'), false);
  for (const rel of ['sitemap.xml', 'llms.txt', 'index.html',
    'events/gulfport-koc-jr-dragster-christmas-on-the-coast-2026/index.html',
    'tracks/gulfport-dragway/index.html']) {
    assert.ok(!read(dir, rel).includes(`/news/${PLACEHOLDER_SLUG}/`), `${rel} leaked unpublished article`);
    assert.ok(!read(dir, rel).includes('Race feature'), `${rel} leaked backlink block`);
  }
  assert.ok(!read(dir, 'index.html').includes('id="featured-story"'), 'homepage slot must be off');
});

test('2. Published article renders Article schema, OG dims, share, RevMind utm.article, Tow source, and backlinks', () => {
  const dir = makeTempRepo({
    homepage_article: { slug: 'test-story', expires: '2026-12-31' },
    articles: [testArticle('test-story')],
  });
  const r = run(dir);
  assert.equal(r.ok, true, r.stdout + (r.stderr || ''));
  const html = read(dir, 'news/test-story/index.html');
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"articleSection":"Race Spotlight"/);
  assert.match(html, /"datePublished":"2026-12-22"/);
  assert.match(html, /property="og:type" content="article"/);
  assert.match(html, /property="og:image:width" content="2032"/);
  assert.match(html, /property="og:image:height" content="774"/);
  assert.match(html, /feature-text-hero/, 'branded text hero fallback renders without a photo');
  assert.match(html, /data-article-share/);
  assert.match(html, /content_type: 'news_article'/);
  // RevMind placement: exact official URL via utm.article, placement keyed by slug
  assert.ok(html.includes(OFFICIAL_REVMIND_URL.replace(/&/g, '&amp;')), 'exact RevMind URL');
  assert.match(html, /data-placement="article-test-story"/);
  assert.match(html, /rel="sponsored noopener"/);
  assert.match(html, /Sponsors can buy exposure/);
  // Tow CTA source keyed by article slug
  assert.match(html, /name="source" value="article-test-story"/);
  // Internal links out
  assert.match(html, /href="\/events\/gulfport-koc-jr-dragster-christmas-on-the-coast-2026\/"/);
  assert.match(html, /href="\/tracks\/gulfport-dragway\/"/);
  assert.match(html, /href="\/winners-circle\/"/);
  // Backlinks in (published only)
  for (const rel of ['events/gulfport-koc-jr-dragster-christmas-on-the-coast-2026/index.html',
    'tracks/gulfport-dragway/index.html']) {
    const page = read(dir, rel);
    assert.match(page, /Race feature/);
    assert.ok(page.includes('href="/news/test-story/"'), `${rel} missing article backlink`);
  }
  // Homepage slot on, below hero signup, above Race Next
  const home = read(dir, 'index.html');
  assert.ok(home.includes('id="featured-story"'));
  assert.ok(home.indexOf('id="tow-report-top"') < home.indexOf('id="featured-story"'));
  assert.ok(home.indexOf('id="featured-story"') < home.indexOf('id="race-next"'));
  assert.match(home, /property="og:image:width" content="2032"/);
  // Sitemap + llms include it; /news/ index builds at 1 story
  assert.ok(read(dir, 'sitemap.xml').includes('/news/test-story/'));
  assert.ok(read(dir, 'llms.txt').includes('/news/test-story/'));
  assert.equal(exists(dir, 'news/index.html'), true);
  assert.ok(read(dir, 'index.html').includes('href="/news/"'), 'News nav link');
});

test('3. Homepage slot respects expiry; archive builds at 1 published', () => {
  const expired = makeTempRepo({
    homepage_article: { slug: 'test-story', expires: '2026-12-21' },
    articles: [testArticle('test-story')],
  });
  assert.equal(run(expired, 'build.py').ok, true);
  assert.ok(!read(expired, 'index.html').includes('id="featured-story"'), 'expired slot off');

  const three = makeTempRepo({
    homepage_article: { slug: null, expires: null },
    articles: [testArticle('story-a'), testArticle('story-b'), testArticle('story-c')],
  });
  const r = run(three);
  assert.equal(r.ok, true, r.stdout + (r.stderr || ''));
  assert.equal(exists(three, 'news/index.html'), true);
  assert.ok(read(three, 'sitemap.xml').includes('/news/</loc>'));
  assert.match(read(three, 'news/story-a/index.html'), /href="\/news\/"/);
});

test('4. Publishing fails closed without verified title/dek/date/body or with unknown related slugs', () => {
  for (const bad of [
    testArticle('bad', { title: '' }),
    testArticle('bad', { dek: '' }),
    testArticle('bad', { date: null }),
    testArticle('bad', { sections: [] }),
    testArticle('bad', { related_track_slug: 'no-such-track' }),
    testArticle('bad', { hero: { image: '/assets/nope.jpg', alt: 'x', width: 1200, height: 630 } }),
  ]) {
    const dir = makeTempRepo({ homepage_article: { slug: null, expires: null }, articles: [bad] });
    const r = run(dir, 'build.py');
    assert.equal(r.ok, false, `build must fail for ${JSON.stringify(bad).slice(0, 80)}`);
  }
});

test('5. Thanks generate_lead is consent-gated, kind-keyed, and fires once', () => {
  const dir = makeTempRepo();
  assert.equal(run(dir, 'build.py').ok, true);
  const html = read(dir, 'thanks/index.html');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1]).find((s) => s.includes('generate_lead'));
  assert.ok(script, 'generate_lead script present');

  function simulate({ kind, grantConsent }) {
    const events = [];
    const listeners = {};
    const store = {};
    const el = { textContent: '' };
    const windowObj = {
      sessionStorage: {
        getItem: (k) => store[k] ?? null,
        setItem: (k, v) => { store[k] = v; },
      },
      addEventListener: (name, fn) => { listeners[name] = fn; },
    };
    const ctx = vm.createContext({
      window: windowObj,
      document: { getElementById: () => el },
      location: { search: kind ? `?kind=${kind}` : '' },
      URLSearchParams,
    });
    vm.runInContext(script, ctx);
    if (grantConsent) {
      windowObj.gtag = (...args) => events.push(args);
      if (listeners['gsd:analytics-ready']) listeners['gsd:analytics-ready']();
      if (listeners['gsd:analytics-ready']) listeners['gsd:analytics-ready'](); // refresh/duplicate guard
    }
    return events;
  }

  // Consent denied / never granted: gtag never exists, nothing fires.
  assert.deepEqual(simulate({ kind: 'tow-report', grantConsent: false }), []);
  // Consent granted after load: fires exactly once, keyed by kind.
  const granted = simulate({ kind: 'tow-report', grantConsent: true });
  assert.equal(granted.length, 1);
  assert.equal(granted[0][0], 'event');
  assert.equal(granted[0][1], 'generate_lead');
  assert.equal(granted[0][2].lead_kind, 'tow-report');
  // Direct visit without kind: no false lead.
  assert.deepEqual(simulate({ kind: null, grantConsent: true }), []);
});

test('6. sponsors.json utm.article is the exact official RevMind URL (no invented tracking)', () => {
  const sponsors = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'sponsors.json'), 'utf8'));
  const utm = sponsors.sponsors[0].utm;
  assert.equal(utm.article, OFFICIAL_REVMIND_URL);
  assert.equal(utm.article, utm.tow_report_web);
});

test('7. Real Jr Dragster article: exact copy, SEO, homepage, news index, sources, OG', () => {
  const dir = makeTempRepo();
  const r = run(dir);
  assert.equal(r.ok, true, r.stdout + (r.stderr || ''));
  assert.match(r.stdout, /PREFLIGHT: PASS/);
  const html = read(dir, `news/${PLACEHOLDER_SLUG}/index.html`);
  assert.match(html, /<title>Gulfport Junior Dragster Racing: Two Young Racers Win \$47,000<\/title>/);
  assert.match(html, /name="description" content="Two young Junior Dragster racers capture \$47,000/);
  assert.match(html, /The Next Generation of Drag Racing Shines on the Mississippi Gulf Coast/);
  assert.match(html, /Julianna Gersten/); assert.match(html, /Alexa Berlett/);
  assert.match(html, /13 consecutive round victories/);
  assert.match(html, /Reporting Sources/);
  assert.ok(html.includes('https://dragcoverage.com/the-girls-keep-dominating-alexa-berlett-wins-10000-jr-dragster-invitational/'));
  assert.ok(html.includes('https://kocbracketseries.com/'));
  assert.match(html, /property="og:image:width" content="1200"/);
  assert.match(html, /race-spotlight-jr-dragster-og\.jpg/);
  assert.match(html, /data-placement="article-gulfport-junior-dragster/);
  assert.equal(exists(dir, 'news/index.html'), true);
  const home = read(dir, 'index.html');
  assert.ok(home.includes('id="featured-story"'));
  assert.ok(home.includes(`/news/${PLACEHOLDER_SLUG}/`));
  for (const rel of ['events/gulfport-koc-jr-dragster-christmas-on-the-coast-2026/index.html','tracks/gulfport-dragway/index.html']) {
    assert.ok(read(dir, rel).includes(`/news/${PLACEHOLDER_SLUG}/`), rel);
  }
  assert.ok(read(dir,'sitemap.xml').includes(`/news/${PLACEHOLDER_SLUG}/`));
});

test('8. First Time at the Drag Strip (Racing 101): SEO, FAQPage AEO schema, OG 1200x630 JPG, state hubs, llms.txt', () => {
  const dir = makeTempRepo();
  const r = run(dir);
  assert.equal(r.ok, true, r.stdout + (r.stderr || ''));
  assert.match(r.stdout, /PREFLIGHT: PASS/);
  const slug = 'first-time-at-the-drag-strip';
  const hero = read(dir, 'index.html').split('<main>')[1].split('</section>')[0];
  assert.ok(hero.includes(`href="/news/${slug}/"`));
  assert.match(hero, /First time at the drag strip\?/);
  const html = read(dir, `news/${slug}/index.html`);
  assert.match(html, /<title>First Time at the Drag Strip: What to Bring, Expect &amp; Know \| Gulf South Drags<\/title>/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"articleSection":"Racing 101"/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /Pit access varies by track and event/);
  assert.doesNotMatch(html, /open[- ]pit access|covers grandstand seating and pit access|almost always gives you open access/i);
  assert.match(html, /How does the drag racing Christmas tree work\?/);
  assert.match(html, /property="og:image:width" content="1200"/);
  assert.match(html, /racing-101-first-time-drag-strip-og\.jpg/);
  assert.match(html, /Illustrative motorsport artwork/);
  assert.match(html, /href="\/drag-strips\/mississippi\/"/);
  assert.match(html, /href="\/drag-strips\/louisiana\/"/);
  assert.match(html, /href="\/drag-strips\/alabama\/"/);
  assert.ok(read(dir, 'news/index.html').includes(`/news/${slug}/`));
  assert.ok(read(dir, 'sitemap.xml').includes(`/news/${slug}/`));
  assert.ok(read(dir, 'llms.txt').includes(`/news/${slug}/`));
});
