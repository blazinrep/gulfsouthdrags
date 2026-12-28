import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const OFFICIAL_REVMIND_URL_HTML =
  'https://redstoneperformancenutrition.com/products/rp-revmind?utm_source=gulf_south_drags&amp;utm_medium=sponsorship&amp;utm_campaign=revmind_founding_partner&amp;utm_content=partner_link&amp;selling_plan=1245478961&amp;variant=40914412044337';

function readSite(rel) {
  return fs.readFileSync(path.join(REPO_ROOT, 'site', rel), 'utf8');
}

function loadToolsVm() {
  const js = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'racing-101-tools.js'), 'utf8');
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  assert.ok(sandbox.GSD_RACING101, 'Expected GSD_RACING101 export');
  return sandbox.GSD_RACING101;
}

test('1. Preflight passes and builds /racing-101/ hub, 3 guides, preserved First Time URL, sitemap, and llms.txt', () => {
  const stdout = execFileSync('python3', ['preflight.py'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.match(stdout, /PREFLIGHT: PASS/);
  assert.match(stdout, /broken internal links: 0/);

  const pages = [
    'racing-101/index.html',
    'racing-101/how-to-read-a-time-slip/index.html',
    'racing-101/how-bracket-racing-works/index.html',
    'racing-101/parents-guide-junior-drag-racing/index.html',
    'news/first-time-at-the-drag-strip/index.html',
  ];
  for (const rel of pages) {
    assert.equal(fs.existsSync(path.join(REPO_ROOT, 'site', rel)), true, `Missing ${rel}`);
  }

  const sitemap = readSite('sitemap.xml');
  const llms = readSite('llms.txt');
  for (const u of [
    '/racing-101/',
    '/racing-101/how-to-read-a-time-slip/',
    '/racing-101/how-bracket-racing-works/',
    '/racing-101/parents-guide-junior-drag-racing/',
    '/news/first-time-at-the-drag-strip/',
  ]) {
    assert.ok(sitemap.includes(`https://gulfsouthdrags.com${u}</loc>`), `sitemap missing ${u}`);
    assert.ok(llms.includes(`https://gulfsouthdrags.com${u}`), `llms.txt missing ${u}`);
  }
});

test('2. Homepage gives prominent placement to /racing-101/ while preserving existing sections, RevMind, and Tow Report', () => {
  const home = readSite('index.html');
  assert.match(home, /<nav class="topnav">[\s\S]*href="\/racing-101\/"/);
  assert.match(home, /class="r101-hero-link" href="\/racing-101\/"/);
  assert.match(home, /id="racing-101"/);
  assert.ok(home.includes('href="/news/first-time-at-the-drag-strip/"'));
  assert.ok(home.includes('href="/racing-101/how-to-read-a-time-slip/"'));
  assert.ok(home.includes('href="/racing-101/how-bracket-racing-works/"'));
  assert.ok(home.includes('href="/racing-101/parents-guide-junior-drag-racing/"'));
  assert.ok(home.includes(OFFICIAL_REVMIND_URL_HTML), 'Homepage RevMind sponsor preserved');
  assert.ok(home.includes('id="tow-report-top"'), 'Homepage Tow Report signup preserved');
});

test('3. All 4 Racing 101 pages include structured data, consent-gated tags, RevMind sponsor, Tow Report CTA, and authoritative sources', () => {
  const hub = readSite('racing-101/index.html');
  assert.match(hub, /"@type":"CollectionPage"/);
  assert.match(hub, /"@type":"ItemList"/);
  assert.match(hub, /"@type":"BreadcrumbList"/);
  assert.ok(hub.includes('href="/news/first-time-at-the-drag-strip/"'));

  const slip = readSite('racing-101/how-to-read-a-time-slip/index.html');
  assert.match(slip, /"@type":"Article"/);
  assert.match(slip, /"@type":"FAQPage"/);
  assert.match(slip, /data-timeslip-app/);
  assert.match(slip, /racing-101-tools\.js/);
  assert.match(slip, /Why the Faster Car Sometimes Loses/);

  const bracket = readSite('racing-101/how-bracket-racing-works/index.html');
  assert.match(bracket, /"@type":"Article"/);
  assert.match(bracket, /"@type":"FAQPage"/);
  assert.match(bracket, /data-bracket-sim/);
  assert.match(bracket, /TruSTART/);
  assert.match(bracket, /racing-101-tools\.js/);

  const jr = readSite('racing-101/parents-guide-junior-drag-racing/index.html');
  assert.match(jr, /"@type":"Article"/);
  assert.match(jr, /"@type":"FAQPage"/);
  assert.match(jr, /NHRA/);
  assert.match(jr, /IHRA/);
  assert.match(jr, /SFI 38\.1/);
  assert.match(jr, /href="\/tracks\/gulfport-dragway\/"/);
  assert.match(jr, /href="\/tracks\/swamp-bottom-dragstrip\/"/);
  assert.match(jr, /href="\/tracks\/twin-city-raceway\/"/);
  assert.match(jr, /href="\/tracks\/holiday-raceway\/"/);

  for (const html of [hub, slip, bracket, jr]) {
    assert.ok(html.includes('fundingchoicesmessages.google.com'), 'Consent CMP preserved');
    assert.ok(html.includes('G-0HMR00W28S'), 'GA4 ID preserved');
    assert.ok(html.includes('ca-pub-7308855805307493'), 'AdSense client preserved');
    assert.ok(html.includes(OFFICIAL_REVMIND_URL_HTML), 'Official RevMind tracking URL preserved');
    assert.ok(html.includes('action="/api/lead"'), 'Tow Report signup CTA preserved');
    assert.doesNotMatch(html, /\bwhen we raced\b|\bin my years\b|\bour kids raced\b/i, 'Never imply unverified firsthand experience');
  }

  // Preserved First Time article links back to /racing-101/
  const firstTime = readSite('news/first-time-at-the-drag-strip/index.html');
  assert.ok(firstTime.includes('href="/racing-101/"'));
});

test('4. Bracket simulator math accurately evaluates handicaps, holeshots, breakouts, double breakouts, and red-light rules', () => {
  const { evaluateBracketRace, SLIP_SCENARIOS } = loadToolsVm();

  // Textbook handicap win
  const tb = evaluateBracketRace({ leftDial: 12.50, leftRT: 0.022, leftET: 12.52, rightDial: 10.80, rightRT: 0.031, rightET: 10.83, redRule: 'first' });
  assert.equal(tb.handicap, 1.7);
  assert.equal(tb.slowerLane, 'left');
  assert.equal(tb.winner, 'left');
  assert.equal(tb.outcomeCode, 'clean');
  assert.equal(tb.mov, 0.019);

  // Holeshot win: right ran closer to dial (+0.010 vs +0.040), but left's .012 light beats .055 light
  const hs = evaluateBracketRace({ leftDial: 11.40, leftRT: 0.012, leftET: 11.44, rightDial: 10.20, rightRT: 0.055, rightET: 10.21, redRule: 'first' });
  assert.equal(hs.winner, 'left');
  assert.equal(hs.holeshot, true);
  assert.equal(hs.outcomeCode, 'holeshot');
  assert.equal(hs.mov, 0.013);

  // Single breakout: left crossed first, broke out -> right wins
  const bo = evaluateBracketRace({ leftDial: 11.70, leftRT: 0.018, leftET: 11.67, rightDial: 12.40, rightRT: 0.035, rightET: 12.43, redRule: 'first' });
  assert.equal(bo.winner, 'right');
  assert.equal(bo.outcomeCode, 'breakout');
  assert.equal(bo.leftBreakout, true);
  assert.equal(bo.rightBreakout, false);

  // Double breakout: least under dial wins (left -0.010 beats right -0.040)
  const dbo = evaluateBracketRace({ leftDial: 11.50, leftRT: 0.025, leftET: 11.49, rightDial: 10.60, rightRT: 0.020, rightET: 10.56, redRule: 'first' });
  assert.equal(dbo.winner, 'left');
  assert.equal(dbo.outcomeCode, 'double_breakout');

  // Red light takes priority over opponent breakout
  const rl = evaluateBracketRace({ leftDial: 12.10, leftRT: -0.008, leftET: 12.12, rightDial: 10.90, rightRT: 0.030, rightET: 10.87, redRule: 'first' });
  assert.equal(rl.winner, 'right');
  assert.equal(rl.outcomeCode, 'red_light');
  assert.match(rl.explanation, /starting-line foul takes priority/i);

  // Double red light: Traditional (First Red) vs TruSTART (Worst Red) flips the winner!
  const drFirst = evaluateBracketRace({ leftDial: 12.40, leftRT: -0.004, leftET: 12.42, rightDial: 10.80, rightRT: -0.022, rightET: 10.83, redRule: 'first' });
  assert.equal(drFirst.winner, 'right', 'Under traditional First Red, slower Left lane fouled first chronologically');
  const drWorst = evaluateBracketRace({ leftDial: 12.40, leftRT: -0.004, leftET: 12.42, rightDial: 10.80, rightRT: -0.022, rightET: 10.83, redRule: 'worst' });
  assert.equal(drWorst.winner, 'left', 'Under TruSTART Worst Red, Right (-0.022) fouled worse than Left (-0.004)');

  // Verify interactive time slip holeshot numbers actually prove slower ET + lower MPH won on RT!
  const qHoleshot = SLIP_SCENARIOS.quarter.holeshot;
  assert.ok(Number(qHoleshot.left.quarterEt) > Number(qHoleshot.right.quarterEt));
  assert.ok(Number(qHoleshot.left.quarterMph) < Number(qHoleshot.right.quarterMph));
  assert.ok(Number(qHoleshot.left.rt) + Number(qHoleshot.left.quarterEt) < Number(qHoleshot.right.rt) + Number(qHoleshot.right.quarterEt));
});

test('5. Upgraded broadcast bracket simulator renders SVG race cars, working Christmas tree, scoreboards, win beacons, slow-mo toggle, and reduced-motion support', () => {
  const html = readSite('racing-101/how-bracket-racing-works/index.html');
  assert.match(html, /class="sim-broadcast"/);
  assert.match(html, /id="gsdDoorBody"/, 'Left lane original SVG door-car silhouette');
  assert.match(html, /id="gsdDragBody"/, 'Right lane original SVG dragster silhouette');
  for (const side of ['left', 'right']) {
    for (const bulb of ['pre', 'stg', 'a1', 'a2', 'a3', 'grn', 'red']) {
      assert.ok(html.includes(`data-bulb="${side}-${bulb}"`), `Missing tree bulb ${side}-${bulb}`);
    }
    assert.ok(html.includes(`data-win-beacon="${side}"`), `Missing win beacon ${side}`);
    assert.ok(html.includes(`data-sb-dial="${side}"`), `Missing scoreboard dial ${side}`);
    assert.ok(html.includes(`data-sb-rt="${side}"`), `Missing scoreboard RT ${side}`);
    assert.ok(html.includes(`data-sb-et="${side}"`), `Missing scoreboard ET ${side}`);
  }
  assert.match(html, /data-sim-speed="1"/);
  assert.match(html, /data-sim-speed="0\.4"/);
  assert.match(html, /data-sim-audio/);
  assert.match(html, /Sound: On/);
  assert.match(html, /Stage &amp; Run/);
  assert.match(html, /Red Light vs\. Breakout &mdash; Who Loses\?/);
  assert.doesNotMatch(html, /Red Light Beats Everything/i);

  const css = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'style.css'), 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.sim-launch-smoke/);
  const js = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'racing-101-tools.js'), 'utf8');
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /evaluateTreeAtTime/);
  assert.match(js, /Math\.pow\(lRaw, 1\.68\)/);
  assert.match(js, /createDragAudioEngine/);
  assert.match(js, /visibilitychange/);

  // Audio engine fails gracefully without Web Audio in headless/Node environments
  const { createDragAudioEngine, evaluateBracketRace } = loadToolsVm();
  const eng = createDragAudioEngine();
  assert.equal(eng.startRun(1), false);
  eng.stop();

  // Strict Web Audio API mock verifying every GainNode vs AudioParam method call across full race lifecycle
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    setTargetAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  let startedCount = 0;
  let stoppedCount = 0;
  class MockAudioContext {
    constructor() {
      this.sampleRate = 44100;
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    resume() { this.state = 'running'; }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createOscillator() {
      return {
        type: 'sine',
        frequency: makeParam(),
        connect() {},
        start() { startedCount += 1; },
        stop() { stoppedCount += 1; },
      };
    }
    createGain() { return { gain: makeParam(), connect() {} }; }
    createWaveShaper() { return { curve: null, oversample: 'none', connect() {} }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(), Q: makeParam(), connect() {} }; }
    createBufferSource() {
      return {
        buffer: null,
        loop: false,
        connect() {},
        start() { startedCount += 1; },
        stop() { stoppedCount += 1; },
      };
    }
    createStereoPanner() { return { pan: makeParam(), connect() {} }; }
  }
  const srcWithAudio = fs.readFileSync(path.join(REPO_ROOT, 'assets', 'racing-101-tools.js'), 'utf8');
  const audioSandbox = {
    window: { AudioContext: MockAudioContext },
    document: { querySelector: () => null, addEventListener: () => {} },
    Float32Array,
    Math,
  };
  vm.createContext(audioSandbox);
  vm.runInContext(srcWithAudio, audioSandbox);
  const liveEng = audioSandbox.window.GSD_RACING101.createDragAudioEngine();
  const cfg = { leftDial: 11.40, leftRT: -0.008, leftET: 11.44, rightDial: 10.20, rightRT: 0.055, rightET: 10.21, redRule: 'first' };
  const res = evaluateBracketRace(cfg);
  assert.equal(liveEng.startRun(1), true);
  const frames = [
    { t: -1.8, lTree: {}, rTree: {} },
    { t: -1.4, lTree: { a1: true }, rTree: {} },
    { t: -0.9, lTree: { a2: true }, rTree: {} },
    { t: -0.4, lTree: { a3: true }, rTree: { a1: true } },
    { t: 0.0, lTree: { red: true }, rTree: { a2: true } },
    { t: 1.25, lTree: { red: true }, rTree: { grn: true } },
    { t: 4.5, lTree: { red: true }, rTree: { grn: true } },
    { t: 12.0, lTree: { red: true }, rTree: { grn: true } },
  ];
  for (const f of frames) {
    const lRaw = Math.max(0, Math.min(1, (f.t - (res.leftOffset + cfg.leftRT)) / cfg.leftET));
    const rRaw = Math.max(0, Math.min(1, (f.t - (res.rightOffset + cfg.rightRT)) / cfg.rightET));
    liveEng.updateFrame(f.t, cfg, res, lRaw, rRaw, f.lTree, f.rTree);
  }
  assert.equal(liveEng.startRun(0.4), true, 'Slow-mo restart stops previous run and starts cleanly');
  liveEng.stop();
  assert.ok(startedCount >= 18, `Expected engine voices + tree cues + launch bark to start, got ${startedCount}`);
  assert.ok(stoppedCount >= 18, `Expected all audio sources to stop cleanly, got ${stoppedCount}`);
});
