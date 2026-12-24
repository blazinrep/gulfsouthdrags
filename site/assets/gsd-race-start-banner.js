/* Gulf South Drags — Approved GSD Race Start main banner animation.
 * Preserves the locked creative exactly:
 * - Sportsman countdown: pre-stage, stage, three ambers in sequence, then green
 * - Rolling cloud lightning animation
 * - Map pulses across 10 Gulf South tracks
 * - Pause control and prefers-reduced-motion support
 */
(function () {
  'use strict';

  var TRACK_COORDS = [
    { x: 188, y: 146 },
    { x: 210, y: 164 },
    { x: 174, y: 117 },
    { x: 150, y: 176 },
    { x: 119, y: 110 },
    { x: 271, y: 91 },
    { x: 295, y: 117 },
    { x: 256, y: 71 },
    { x: 300, y: 71 },
    { x: 288, y: 62 }
  ];

  var BANKS = [
    [675, 58, 427, 215],
    [1570, 81, 395, 237],
    [155, 93, 438, 226],
    [1010, 65, 411, 207],
    [1934, 54, 450, 234],
    [472, 108, 393, 207],
    [1320, 10, 445, 148]
  ];

  var NEIGHBORS = [
    [3, 5],
    [4, 6],
    [5, 0],
    [0, 6],
    [1, 6],
    [2, 0],
    [1, 3]
  ];

  var SKY_EVENTS = [
    [0.48, 1, 0.55],
    [2.16, 0.91, 0],
    [3.52, 0.87, 0],
    [5.93, 0.95, 0.43],
    [7.54, 1, 0],
    [9.83, 0.83, 0.63],
    [10.96, 0.93, 0]
  ];

  var LANES = [
    [[297, 190], [296, 234], [294, 279], [292, 327], [291, 376]],
    [[392, 189], [390, 234], [388, 279], [386, 327], [383, 376]]
  ];

  var STAGE_TIMES = [
    [0.67, 1.94],
    [1.33, 2.37]
  ];

  var PULSE_ORDER = [3, 5, 4, 6, 8, 7, 9, 1, 0, 2];
  var SELECTED_TRACK = 1;

  function initBanner(root) {
    if (!root || root.__gsdRaceBannerInit) return;
    root.__gsdRaceBannerInit = true;

    var canvas = root.querySelector('.gsd-banner-canvas');
    var img = root.querySelector('.gsd-banner-img');
    var btn = root.querySelector('[data-gsd-banner-pause]');
    if (!canvas || !img || !canvas.getContext) return;

    var c = canvas.getContext('2d', { willReadFrequently: true });
    if (!c) return;

    var seed = 43;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    }

    function arc(x, y, X, Y, n) {
      if (n === undefined) n = 6;
      if (!n) return [[x, y]];
      var d = rnd() * 0.39;
      var a = (x + X) / 2 + (Y - y) * d;
      var b = (y + Y) / 2 - (X - x) * d;
      return arc(x, y, a, b, n - 1).concat(arc(a, b, X, Y, n - 1));
    }

    function lightning(x, y, X, Y) {
      var p = arc(x, y, X, Y).concat([[X, Y]]);
      var f = [];
      var forks = [15, 28, 38, 47];
      for (var idx = 0; idx < forks.length; idx++) {
        var i = forks[idx];
        f.push(
          arc(
            p[i][0],
            p[i][1],
            p[i][0] + rnd() * Math.hypot(X - x, Y - y) * 0.56,
            p[i][1] + (Y - y) * 0.27,
            4
          )
        );
      }
      return { p: p, f: f };
    }

    // Consume the same initial RNG sequence as the approved creative so
    // track bolt shapes match deterministically.
    var skySeeds = [
      [0.45, 460, 0, 558, 157],
      [4.5, 1580, 0, 1510, 182],
      [8.45, 955, 0, 1072, 119]
    ];
    for (var si = 0; si < skySeeds.length; si++) {
      lightning(skySeeds[si][1], skySeeds[si][2], skySeeds[si][3], skySeeds[si][4]);
    }

    var tracks = TRACK_COORDS.map(function (t) {
      var X = 1092 + t.x;
      var Y = t.y;
      return { X: X, Y: Y, bolt: lightning(1287, 125, X, Y) };
    });

    function halo(x, y, r, rgb, k, sy) {
      if (sy === undefined) sy = 1;
      c.save();
      c.translate(x, y);
      c.scale(1, sy);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + k + ')');
      g.addColorStop(0.45, 'rgba(' + rgb + ',' + k * 0.39 + ')');
      g.addColorStop(1, 'transparent');
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    }

    function trace(p, f, w, k) {
      if (k <= 0) return;
      c.save();
      c.beginPath();
      c.moveTo(p[0][0], p[0][1]);
      var maxIdx = Math.min(p.length - 1, Math.ceil(f * (p.length - 1)));
      for (var i = 1; i <= maxIdx; i++) {
        c.lineTo(p[i][0], p[i][1]);
      }
      c.globalAlpha = k;
      c.lineJoin = 'round';
      c.shadowBlur = 13;
      c.shadowColor = '#47aaff';
      c.strokeStyle = '#1686ff';
      c.lineWidth = w * 2.7;
      c.stroke();
      c.shadowBlur = 4;
      c.strokeStyle = '#f2fcff';
      c.lineWidth = w;
      c.stroke();
      c.restore();
    }

    function zap(o, f, k, w) {
      trace(o.p, f, w, k);
      for (var i = 0; i < o.f.length; i++) {
        trace(o.f[i], (f - 0.23 - i * 0.15) * 2, w * 0.42, k * 0.56);
      }
    }

    var sheets = [];
    var originalSky = null;
    var lit = null;
    var orderSky = [0, 4, 2, 3, 1, 5, 6];
    var lastSky = -1;
    var plate = null;

    function clamp(v) {
      return Math.min(1, Math.max(0, v));
    }

    function smooth(v) {
      var u = clamp(v);
      return u * u * (3 - 2 * u);
    }

    function makeSheet(side) {
      var layer = document.createElement('canvas');
      layer.width = 2032;
      layer.height = 536;
      var ctx = layer.getContext('2d');
      var patch = ctx.createImageData(2032, 536);
      var a = patch.data;
      if (!originalSky) {
        originalSky = c.getImageData(0, 0, 2032, 536).data;
      }
      a.set(originalSky);
      for (var y = 0, i = 0; y < 536; y++) {
        for (var x = 0; x < 2032; x++, i += 4) {
          var r = a[i];
          var g = a[i + 1];
          var b = a[i + 2];
          var lum = (r + 2 * g + b) / 4;
          var horizon = Math.min(535, 275 + x * 0.37, 240 + (2032 - x) * 0.42);
          var edge = smooth((horizon - y) / 114) * smooth((2032 - x + 0.8 * (220 - y)) / 72);
          if (!edge) continue;
          var mark = smooth(
            Math.max(
              566 - x + 0.32 * Math.max(0, 310 - y) + 0.15 * Math.max(0, y - 333),
              Math.min(x - 1497 + 0.26 * Math.max(0, y - 201), x - 1397),
              191 - y,
              y - 455
            ) / 62
          );
          var mapShade = 0.18 + 0.82 * smooth(Math.max(1130 - x, x - 1440, 50 - y) / 58);
          var tower = 0.14 + 0.86 * smooth(Math.max(272 - x, x - 427, 82 - y) / 90);
          var lettering = 0.37 + 0.63 * smooth(Math.max(1660 - x, x - 1940, 80 - y, y - 326) / 100);
          var label = 0.35 + 0.65 * smooth(Math.max(639 - x, x - 1065, 156 - y) / 76);
          var depth = 0.28 + 0.72 * Math.exp(-Math.pow(y / 277, 2));
          var texture = 0.32 + 1.07 * (1 - Math.exp(-lum / 42));
          var amt =
            edge *
            mark *
            mapShade *
            tower *
            lettering *
            label *
            texture *
            depth *
            (0.9 + 0.21 * Math.cos((x - side) / 554)) *
            smooth(lum / 11);
          a[i] += (255 - r) * (1 - Math.exp(-1.35 * amt));
          a[i + 1] += (255 - g) * (1 - Math.exp(-1.8 * amt));
          a[i + 2] += (255 - b) * (1 - Math.exp(-3.1 * amt));
        }
      }
      ctx.putImageData(patch, 0, 0);
      return layer;
    }

    function bank(idx) {
      if (sheets[idx]) return sheets[idx];
      if (!lit) lit = makeSheet(960);
      var cx = BANKS[idx][0];
      var cy = BANKS[idx][1];
      var rx = BANKS[idx][2];
      var ry = BANKS[idx][3];
      var left = Math.max(0, cx - rx);
      var w = Math.min(2032, cx + rx) - left;
      var h = cy + ry;
      var tile = document.createElement('canvas');
      tile.width = w;
      tile.height = h;
      var ctx = tile.getContext('2d');
      var pix = lit.getContext('2d').getImageData(left, 0, w, h);
      var a = pix.data;
      for (var y = 0, i = 0; y < h; y++) {
        for (var x = left; x < left + w; x++, i += 4) {
          var u = (x - cx) / rx;
          var v = (y - cy) / ry;
          var orig = (y * 2032 + x) * 4;
          var tv = (originalSky[orig + 1] + originalSky[orig + 2]) / 160;
          var p = u + 0.1 * Math.sin(v * 7 + idx) + 0.045 * Math.cos(17 * v + 3 * u);
          var q = v + 0.19 * Math.sin(5 * u + idx) + 0.09 * Math.sin(15 * u - 2 * v) + 0.19 * u;
          var g = Math.max(0, 1 - p * p - q * q);
          var m = Math.max(0, 1 - u * u - v * v);
          a[i + 3] = 255 * Math.min(1, 3 * m) * Math.min(1, (g * 1.04 + 0.31 * m * m) * (0.72 + 0.58 * tv));
        }
      }
      ctx.putImageData(pix, 0, 0);
      sheets[idx] = [tile, left];
      return sheets[idx];
    }

    function startTree(t) {
      c.save();
      if (!plate) {
        plate = document.createElement('canvas');
        plate.width = 238;
        plate.height = 339;
        var k = plate.getContext('2d');
        var pix = c.getImageData(222, 78, 238, 339);
        var a = pix.data;
        for (var i = 0; i < a.length; i += 4) {
          var x = 222 + ((i / 4) % 238);
          var y = 78 + Math.floor(i / 952);
          var dark = 0;
          for (var l = 0; l < LANES.length; l++) {
            for (var m = 0; m < LANES[l].length; m++) {
              var X = LANES[l][m][0];
              var Y = LANES[l][m][1];
              var d = Math.pow((x - X) / 53, 2) + Math.pow((y - Y) / 38, 2);
              dark = Math.max(dark, 0.96 * Math.exp(-1.85 * d * d));
            }
          }
          if (y >= 102 && y <= 164) {
            var v = Math.min(Math.abs(x - 298), Math.abs(x - 402));
            var dy = Math.min(Math.abs(y - 113), Math.abs(y - 157));
            dark = Math.max(dark, 0.91 * Math.exp(-(Math.pow(v / 34, 6) + Math.pow(dy / 8, 4))));
          }
          for (var b = 0; b < 3; b++) {
            a[i + b] *= 1 - dark;
          }
        }
        k.putImageData(pix, 0, 0);
        for (var li = 0; li < LANES.length; li++) {
          for (var n = 0; n < LANES[li].length; n++) {
            var bx = LANES[li][n][0] - 222;
            var by = LANES[li][n][1] - 78;
            var rgb = n < 3 ? '155,85,11' : n === 3 ? '8,123,48' : '158,16,13';
            var grad = k.createRadialGradient(bx - 5, by - 8, 1, bx, by, 18);
            grad.addColorStop(0, 'rgba(' + rgb + ',.65)');
            grad.addColorStop(0.75, 'rgba(' + rgb + ',.32)');
            grad.addColorStop(1, '#080609');
            k.fillStyle = grad;
            k.beginPath();
            k.arc(bx, by, 17.5, 0, 7);
            k.fill();
            k.fillStyle = 'rgba(255,241,207,.24)';
            k.beginPath();
            k.ellipse(bx - 6, by - 10, 4, 1.4, -0.5, 0, 7);
            k.fill();
          }
        }
      }
      c.globalCompositeOperation = 'source-over';
      c.drawImage(plate, 222, 78);
      c.globalCompositeOperation = 'screen';

      for (var j = 0; j < LANES.length; j++) {
        for (var row = 0; row < 2; row++) {
          if (t < STAGE_TIMES[j][row] || t >= 4.69 + j * 0.07 + row * 0.06) continue;
          var sy = row ? 157 : 113;
          var xs = j ? [382, 418] : [279, 314];
          for (var xi = 0; xi < xs.length; xi++) {
            halo(xs[xi], sy, 16, '255,177,42', 0.92);
            halo(xs[xi], sy, 8, '255,236,142', 1);
            halo(xs[xi], sy, 5, '255,255,255', 1);
          }
        }
        var step = Math.floor((t - 3.1) * 2 + 1e-6);
        if (step < 0 || t >= 6.5) continue;
        step = Math.min(step, 3);
        var lx = LANES[j][step][0];
        var ly = LANES[j][step][1];
        var green = step === 3;
        var col = green ? '0,255,61' : '255,150,0';
        halo(lx, ly, 68, col, 0.52);
        halo(lx, ly, 35, col, 1);
        halo(lx, ly, 23, col, 1);
        halo(lx, ly, 18, green ? '92,255,141' : '255,240,105', 1);
        halo(lx, ly, 12, '255,255,244', 1);
        halo(lx, ly, 7, '255,255,255', 1);
      }
      c.restore();
    }

    function flash(s, rise, tail) {
      return s < 0 ? 0 : Math.min(1, s / rise) * Math.exp(-Math.max(0, s - rise - 0.062) * tail);
    }

    function draw(t) {
      c.globalCompositeOperation = 'source-over';
      c.drawImage(img, 0, 0, 2032, 774);
      c.globalCompositeOperation = 'screen';

      if (t < lastSky) {
        for (var j = 6; j > 0; j--) {
          var k = Math.floor(Math.random() * (j + 1));
          var tmp = orderSky[k];
          orderSky[k] = orderSky[j];
          orderSky[j] = tmp;
        }
      }
      lastSky = t;

      for (var i = 0; i < SKY_EVENTS.length; i++) {
        var ev = SKY_EVENTS[i];
        var d = t - ev[0];
        if (d < 0 || d > 0.92) continue;
        var origin = orderSky[i];
        var neighbors = NEIGHBORS[origin];
        var delay = 0.054 + 0.009 * (origin % 3);
        var layers = [
          [origin, 0, 1, 0],
          [neighbors[0], delay, 0.85, 1],
          [neighbors[1], delay + 0.05, 0.63, 2]
        ];
        c.save();
        c.globalCompositeOperation = 'source-over';
        for (var li = 0; li < layers.length; li++) {
          var idx = layers[li][0];
          var lag = layers[li][1];
          var strength = layers[li][2];
          var rank = layers[li][3];
          var v =
            strength *
            (ev[1] * flash(d - lag, 0.024 + 0.014 * rank, 9.2 + rank) +
              ev[2] * flash(d - 0.24 - lag * 0.6, 0.026, 12));
          if (v < 0.008) continue;
          var b = bank(idx);
          c.globalAlpha = Math.min(1, v);
          c.drawImage(b[0], b[1], 0);
        }
        c.restore();
      }

      startTree(t);

      for (var tj = 0; tj < tracks.length; tj++) {
        var o = tracks[tj];
        halo(
          o.X,
          o.Y,
          tj === SELECTED_TRACK ? 7 : 4,
          tj === SELECTED_TRACK ? '255,136,37' : '57,188,255',
          0.95
        );
        halo(o.X, o.Y, 2.6, '245,254,255', 1);
      }

      for (var pi = 0; pi < PULSE_ORDER.length; pi++) {
        var tr = tracks[PULSE_ORDER[pi]];
        var pd = t - 0.8 - pi * 1.05;
        if (pd < 0 || pd > 1.8) continue;
        var f = Math.min(1, pd / 0.39);
        var pk = Math.min(1, (1.1 - pd) * 1.5);
        halo(1287, 125, 27, '255,44,8', Math.max(0, pk) * 0.56);
        zap(tr.bolt, f, pk, 2);
        if (f === 1) {
          var alpha = (pd - 0.39) / 1.41;
          halo(tr.X, tr.Y, 16, '56,170,255', 1 - alpha);
          c.beginPath();
          c.arc(tr.X, tr.Y, 3 + alpha * 18, 0, 7);
          c.strokeStyle = 'rgba(126,223,255,' + (1 - alpha) + ')';
          c.lineWidth = 1.4;
          c.stroke();
        }
      }
    }

    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var playing = !(mq && mq.matches);
    var inView = true;
    var time = 0;
    var last = 0;
    var rafId = 0;

    function syncButton() {
      root.dataset.gsdBannerState = playing ? 'playing' : 'paused';
      if (!btn) return;
      btn.textContent = playing ? '\u2161 Pause' : '\u25B6 Play';
      btn.setAttribute('aria-pressed', playing ? 'false' : 'true');
      btn.setAttribute('aria-label', playing ? 'Pause banner animation' : 'Play banner animation');
    }

    function schedule() {
      if (rafId || !playing || !inView || document.hidden) return;
      last = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function loop(now) {
      rafId = 0;
      if (!playing || !inView || document.hidden) return;
      if (now - last >= 32) {
        time = (time + Math.min(80, now - last) / 1000) % 12;
        last = now;
        draw(time);
      }
      rafId = requestAnimationFrame(loop);
    }

    function setPlaying(next) {
      playing = !!next;
      syncButton();
      if (playing) {
        schedule();
      } else {
        stopRaf();
        time = 0;
        draw(0);
      }
    }

    if (btn) {
      btn.addEventListener('click', function () {
        setPlaying(!playing);
      });
    }

    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function (e) {
        if (e.matches && playing) setPlaying(false);
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopRaf();
      else schedule();
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            inView = entries[i].isIntersecting;
            if (inView) schedule();
            else stopRaf();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(root);
    }

    function start() {
      if (!img.naturalWidth) return;
      draw(0);
      root.classList.add('is-ready');
      if (btn) btn.hidden = false;
      syncButton();
      if (playing) schedule();
      root.__gsdRaceBannerReady = true;
    }

    if (img.complete && img.naturalWidth > 0) {
      start();
    } else {
      img.addEventListener('load', start, { once: true });
    }
  }

  function boot() {
    var nodes = document.querySelectorAll('[data-gsd-banner]');
    for (var i = 0; i < nodes.length; i++) {
      initBanner(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
