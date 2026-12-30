import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const EXPECTED_DATES = [
  ['swamp-bottom-gator-bite-spring-1-2027', '2027-03-27'],
  ['swamp-bottom-gator-bite-spring-2-2027', '2027-04-17'],
  ['swamp-bottom-gator-bite-spring-final-2027', '2027-05-22'],
  ['swamp-bottom-gator-bite-summer-1-2027', '2027-06-12'],
  ['swamp-bottom-gator-bite-summer-2-2027', '2027-07-17'],
  ['swamp-bottom-gator-bite-summer-final-2027', '2027-08-14'],
  ['swamp-bottom-gator-bite-fall-1-2027', '2027-09-11'],
  ['swamp-bottom-gator-bite-fall-2-2027', '2027-10-23'],
  ['swamp-bottom-gator-bite-fall-final-2027', '2027-11-06'],
];

const FEATURE_SLUG = 'swamp-bottom-2027-gator-bite-bracket-points-series';
const OFFICIAL_REVMIND_URL =
  'https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&utm_medium=sponsorship&utm_campaign=revmind_founding_partner&utm_content=partner_link&selling_plan=1245478961&variant=40914412044337';

function readSite(rel) {
  return fs.readFileSync(path.join(REPO_ROOT, 'site', rel), 'utf8');
}

test('1. All 9 Gator Bite 2027 dates exist on Swamp Bottom calendar with zero duplicates', () => {
  const data = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tracks.json'), 'utf8'));
  const sbEvents2027 = data.events.filter(
    (e) => e.track_slug === 'swamp-bottom-dragstrip' && String(e.start_iso).startsWith('2027')
  );
  assert.equal(sbEvents2027.length, 9, 'Expected exactly 9 Swamp Bottom 2027 Gator Bite events');
  const seenDates = new Set();
  for (const [slug, iso] of EXPECTED_DATES) {
    const match = sbEvents2027.filter((e) => e.slug === slug && e.start_iso === iso);
    assert.equal(match.length, 1, `Expected unique event ${slug} on ${iso}`);
    assert.equal(seenDates.has(iso), false, `Duplicate date ${iso}`);
    seenDates.add(iso);
  }
});

test('2. Swamp Bottom track page displays complete verified flyer figures, Quick 16 rules, admission, hookups, and pending Mulligan note', () => {
  const html = readSite('tracks/swamp-bottom-dragstrip/index.html');
  for (const mustContain of [
    '2027 Gator Bite Saturday Bracket Points Series',
    '$3,000', '$1,000', '$300', '$150', '60 cars', '70+ cars', '$75 C/D', '$50 BB',
    '$2,000', '$750', '$200', '$100', '40 cars', '60+ cars', '$60 C/D', '$40 BB',
    '7.40 / 1/8th dial or slower', '10 cars', '$40 C/D', '$20 BB',
    '$400', '$25', '$30 BB',
    'All Run Motorcycle', 'Hand Clutch Motorcycle', '100% Payback', '$30 C/D',
    '8 quickest doorcars and 8 quickest dragsters',
    '$800 to Win / $200 Runner-Up',
    '5th round Electronics',
    '1st and 2nd round losers can buy back into Electronics',
    '$20', 'Kids 11 and under FREE',
    '$30', 'First come, first served',
    'Nick Floyd', 'Mulligan', 'Pending',
    `/news/${FEATURE_SLUG}/`,
  ]) {
    assert.ok(html.includes(mustContain), `Swamp Bottom track page missing: ${mustContain}`);
  }
});

test('3. Dedicated Gator Bite series feature has SEO/Article/FAQ schema, flyer figures, RevMind placement, and cross-links', () => {
  const html = readSite(`news/${FEATURE_SLUG}/index.html`);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.ok(html.includes('gsd-data-table'), 'Responsive payout & schedule tables present');
  assert.ok(html.includes(OFFICIAL_REVMIND_URL.replace(/&/g, '&amp;')), 'RevMind sponsor URL preserved');
  assert.ok(html.includes('href="/tracks/swamp-bottom-dragstrip/"'), 'Links to Swamp Bottom track page');
  for (const [slug] of EXPECTED_DATES) {
    assert.ok(html.includes(`/events/${slug}/`), `Feature missing link to ${slug}`);
    const evHtml = readSite(`events/${slug}/index.html`);
    assert.ok(evHtml.includes(`/news/${FEATURE_SLUG}/`), `Event ${slug} missing backlink to Gator Bite feature`);
  }
  const home = readSite('index.html');
  assert.ok(home.includes(`/news/${FEATURE_SLUG}/`), 'Homepage must cross-link Gator Bite feature');
  assert.ok(home.includes(OFFICIAL_REVMIND_URL.replace(/&/g, '&amp;')), 'Homepage RevMind sponsor preserved');
  assert.ok(readSite('sitemap.xml').includes(`/news/${FEATURE_SLUG}/`), 'Sitemap includes Gator Bite feature');
});

test('4. Tow Report #7 queue file exists and preserves tow_reports.json Issue #1-#5 (never clobbering Issue #6)', () => {
  const queuePath = path.join(REPO_ROOT, 'docs', 'tow-report-queue', 'edition-7-queue.md');
  assert.equal(fs.existsSync(queuePath), true, 'Missing docs/tow-report-queue/edition-7-queue.md');
  const queueMd = fs.readFileSync(queuePath, 'utf8');
  assert.match(queueMd, /Tow Report #7/);
  assert.match(queueMd, /Issue #6/);
  assert.match(queueMd, /Gator Bite/);
  assert.match(queueMd, /Nick Floyd/);

  const tow = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tow_reports.json'), 'utf8'));
  assert.equal(tow.reports.length, 5, 'tow_reports.json reports preserved untouched');
});
