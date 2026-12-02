/* About: an abstract balanced-stone cairn, drawn in contour lines.
   After Michael Grab ("Gravity Glue"), who balances river stones point to point in Boulder Creek with gravity as the
   only glue. Each stone here is a small topographic island: an outline with nested contours that drift slowly, the
   same line language as the homepage field, but as objects stacked against gravity. Every stone's angle is solved so
   the weight above each contact point sits right over it, so the stack really is in balance. Stones are lowered one
   at a time, rock, then "click" still with a ripple; a breeze sets them trembling now and then. Long-exposure water
   lines run under the stack, which breaks into a reflection, and a moonrise of thin rings sits behind it. */
(function () {
  var host = document.getElementById('hero-fx'); if (!host) return;
  var SW = 2880, SH = 1620, RS = .8;
  var WATER = 1236, MOON = { x: 2400, y: 600, r: 280 };

  var c = document.createElement('canvas');
  c.width = Math.round(SW * RS); c.height = Math.round(SH * RS);
  c.style.cssText = 'position:absolute;left:0;top:0;width:' + SW + 'px;height:' + SH + 'px;transform-origin:0 0';
  host.appendChild(c); HeroCover(c, SW, SH, .72, .5, .9, .58);
  var g = c.getContext('2d');

  var seed = 23; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rot(p, a) { var co = Math.cos(a), si = Math.sin(a); return [p[0] * co - p[1] * si, p[0] * si + p[1] * co]; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  var D = Math.PI / 180;
  function gold(a) { return 'rgba(214,176,112,' + a + ')'; }
  function pale(a) { return 'rgba(236,224,204,' + a + ')'; }

  /* ---------- Stones ----------
     rx, ry: half sizes · n: superellipse exponent · pinch: points to stand on · b, t: contact angles on the outline
     (below, above) · guess: starting tilt for the balance solver */
  var SPEC = [
    { rx: 330, ry: 140, n: 2.7, pinch: null, b: 90, t: -98, guess: -3 },
    { rx: 184, ry: 48, n: 2.1, pinch: [[180, .12], [0, .1]], b: 180, t: 0, guess: -63 },
    { rx: 152, ry: 42, n: 2.4, pinch: [[78, .08]], b: 78, t: -112, guess: 14 },
    { rx: 45, ry: 94, n: 2.0, pinch: [[90, .2]], b: 90, t: -90, guess: -9 },
    { rx: 114, ry: 64, n: 2.2, pinch: [[94, .1]], b: 94, t: -90, guess: 7 }
  ];
  var NP = 120, GAP = 13, K = .84;                                   // outline points; contour interval (same on every stone)
  SPEC.forEach(function (s) {
    s.rx *= K; s.ry *= K;
    var k1 = rnd() * 6.28, k2 = rnd() * 6.28, k3 = rnd() * 6.28, i;
    s.at = function (deg) {
      var a = deg * D, co = Math.cos(a), si = Math.sin(a), e = 2 / s.n;
      var x = s.rx * Math.sign(co) * Math.pow(Math.abs(co), e), y = s.ry * Math.sign(si) * Math.pow(Math.abs(si), e);
      var r = 1 + .035 * Math.sin(a * 3 + k1) + .022 * Math.sin(a * 5 + k2) + .012 * Math.sin(a * 9 + k3);
      if (s.pinch) s.pinch.forEach(function (p) { var d = angDiff(a, p[0] * D); r += p[1] * Math.exp(-d * d / .035); });
      return [x * r, y * r];
    };
    s.pts = []; for (i = 0; i < NP; i++) s.pts.push(s.at(i / NP * 360));
    // centroid and area (the stone's weight)
    var A = 0, cx = 0, cy = 0;
    for (i = 0; i < NP; i++) { var p = s.pts[i], q = s.pts[(i + 1) % NP], cr = p[0] * q[1] - q[0] * p[1]; A += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr; }
    A /= 2; s.m = Math.abs(A); s.cm = [cx / (6 * A), cy / (6 * A)];
    s.bp = s.at(s.b); s.tp = s.at(s.t);
    // the "summit" of each little island sits off-centre, so the contours bunch on one side like a real slope
    s.peak = [(rnd() - .5) * s.rx * .5, (rnd() - .7) * s.ry * .5];
    s.rings = Math.max(2, Math.floor(Math.min(s.rx, s.ry) * .92 / GAP));
    s.ph = rnd() * 6.28;
  });

  /* ---------- Balance ----------
     Work from the top down: tilt each stone until the combined weight of it and everything resting on it sits
     straight above the point where it touches the stone below. */
  (function solve() {
    var N = SPEC.length, k, j;
    for (k = N - 1; k >= 1; k--) {
      var best = null, bestErr = 1e9;
      for (var a = -70; a <= 70; a += .05) {
        var th = (SPEC[k].guess + a) * D, err = comX(k, th);
        var score = Math.abs(err) + Math.abs(a) * .02;
        if (Math.abs(err) < 1.5 && score < bestErr) { bestErr = score; best = th; }
      }
      SPEC[k].rest = best == null ? SPEC[k].guess * D : best;
    }
    SPEC[0].rest = SPEC[0].guess * D;
    // x of the combined centre of mass of stones k..N, measured from stone k's lower contact
    function comX(k, thk) {
      var M = 0, X = 0, base = rot(SPEC[k].bp, thk), pos = [-base[0], -base[1]], th = thk;
      for (j = k; j < N; j++) {
        var s = SPEC[j];
        if (j > k) { th = s.rest; var bw = rot(s.bp, th); pos = [top[0] - bw[0], top[1] - bw[1]]; }
        var cm = rot(s.cm, th); M += s.m; X += s.m * (pos[0] + cm[0]);
        var tw = rot(s.tp, th), top = [pos[0] + tw[0], pos[1] + tw[1]];
      }
      return X / M;
    }
  })();

  /* ---------- Water lines, mist ---------- */
  var lines = [], i;
  for (i = 0; i < 120; i++) {
    var y = WATER + 10 + Math.pow(rnd(), 1.5) * (SH - WATER - 10);
    lines.push({ x: rnd() * SW, y: y, len: 160 + rnd() * 620, sp: 30 + rnd() * 110, a: .05 + rnd() * .14, w: 1.2 + rnd() * 1.6 });
  }
  var motes = []; for (i = 0; i < 40; i++) motes.push({ x: 1500 + rnd() * 1380, y: 300 + rnd() * 900, vy: 3 + rnd() * 8, ph: rnd() * 6.28, r: 1.5 + rnd() * 2.5 });

  /* ---------- Timeline ---------- */
  var FIRST = .9, STEP = 1.6, LAND = .9, BUILT = FIRST + (SPEC.length - 1) * STEP + 2.4, BREEZE = 11;
  var P0 = [2330, WATER + 8], par = { x: 0, y: 0 };

  function pose(T, still) {
    var out = [], prevTop = null;
    SPEC.forEach(function (s, k) {
      var th = s.rest, drop = 0, alpha = 1, click = 0, u = 99;
      if (k > 0 && !still) {
        u = T - (FIRST + (k - 1) * STEP);
        if (u < LAND) { var e = clamp(u / LAND); drop = 130 * Math.pow(1 - e, 3); alpha = clamp(u / .4); th += 5 * D * (1 - e); }
        else { var v = u - LAND; th += 5 * D * Math.exp(-2.2 * v) * Math.cos(8 * v); click = v; }
        if (u < 0) alpha = 0;
      }
      if (!still && T > BUILT + 2) { var b = (T - BUILT) % BREEZE; th += .8 * D * Math.exp(-1.3 * b) * Math.sin(9 * b + k) * (k / 4); }
      var pos;
      if (k === 0) pos = P0.slice();
      else { var bw = rot(s.bp, th); pos = [prevTop[0] - bw[0], prevTop[1] - bw[1] - drop]; }
      var tw = rot(s.tp, th); prevTop = [pos[0] + tw[0], pos[1] + tw[1]];
      var cw = rot(s.bp, th);
      out.push({ s: s, x: pos[0], y: pos[1], th: th, a: alpha, u: u, click: click, contact: [pos[0] + cw[0], pos[1] + cw[1]], landed: drop < 1 });
    });
    return out;
  }

  // One stone: a dark body, its outline, and contours that drift around the off-centre summit
  function drawStone(o, T, mult) {
    if (o.a <= 0) return;
    var s = o.s, a = o.a * (mult == null ? 1 : mult);
    g.save(); g.translate(o.x, o.y); g.rotate(o.th);
    ringPath(s, 1, 0, T);
    g.fillStyle = 'rgba(12,11,10,' + Math.min(1, a * 1.1) + ')'; g.fill();
    var reveal = o.u < 99 ? clamp((o.u - .1) / 1.4) : 1;          // contours ripple in from the edge after landing
    for (var r = s.rings; r >= 1; r--) {
      var f = 1 - r * GAP / (Math.min(s.rx, s.ry) * .98 + GAP);
      if (f <= .04 || r > Math.ceil(reveal * s.rings + .01)) continue;
      ringPath(s, f, r, T);
      var major = r % 4 === 0;
      g.strokeStyle = gold(a * (major ? .95 : .55) * (.6 + .4 * (1 - r / s.rings)));
      g.lineWidth = major ? 2.6 : 1.7; g.stroke();
    }
    ringPath(s, 1, 0, T); g.strokeStyle = pale(a * .85); g.lineWidth = 2.8; g.stroke();
    g.restore();
  }
  function ringPath(s, f, r, T) {
    g.beginPath();
    for (var j = 0; j <= NP; j++) {
      var p = s.pts[j % NP], ang = j / NP * 6.2832;
      var w = r ? 1 + .06 * (1 - f) * Math.sin(ang * 3 + r * .9 + s.ph + T * .25) + .04 * (1 - f) * Math.sin(ang * 5 - r * .6 + T * .17) : 1;
      var x = s.peak[0] * (1 - f) + p[0] * f * w, y = s.peak[1] * (1 - f) + p[1] * f * w;
      j ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  }

  function frame(dt, t) {
    var still = t < 0, T = still ? 99 : t;
    var px = !still && HeroPointer.active ? HeroPointer.x - .7 : 0, py = !still && HeroPointer.active ? HeroPointer.y - .5 : 0;
    par.x += (px - par.x) * .04; par.y += (py - par.y) * .04;
    g.setTransform(RS, 0, 0, RS, 0, 0);

    // Ground: the same near-black as the homepage, warmed a little behind the stack
    var bg = g.createRadialGradient(2300, 760, 0, 2300, 760, 1900);
    bg.addColorStop(0, '#1e1712'); bg.addColorStop(.5, '#120f0d'); bg.addColorStop(1, '#0b0a0a');
    g.fillStyle = bg; g.fillRect(0, 0, SW, SH);

    // Moonrise: thin concentric rings, slowly breathing
    var mx = MOON.x + par.x * -30, my = MOON.y + par.y * -14;
    for (i = 0; i < 9; i++) {
      var rr = MOON.r * (1 + i * .22) + (still ? 0 : 6 * Math.sin(T * .4 - i * .5));
      g.strokeStyle = gold((i === 0 ? .4 : .16) * (1 - i / 10)); g.lineWidth = i === 0 ? 2.4 : 1.4;
      g.beginPath(); g.arc(mx, my, rr, 0, 6.2832); g.stroke();
    }

    var P = pose(T, still), sx = par.x * 14;
    g.save(); g.translate(sx, 0);

    // Reflection, cut into bands by the current
    g.save(); g.beginPath();
    for (var yb = WATER; yb < SH; yb += 22) { var off = still ? 0 : Math.sin(T * 1.3 + yb * .05) * 10; g.rect(off - 40, yb, SW + 80, 13); }
    g.clip(); g.translate(0, WATER * 2); g.scale(1, -1);
    P.forEach(function (o) { drawStone(o, T, .32); });
    g.restore();

    // Water's edge
    g.strokeStyle = pale(.28); g.lineWidth = 2; g.beginPath(); g.moveTo(1300, WATER); g.lineTo(SW, WATER); g.stroke();
    g.restore();

    // Long-exposure water lines flowing left to right
    g.lineCap = 'round';
    lines.forEach(function (l) {
      if (!still) { l.x += l.sp * dt; if (l.x - l.len > SW) l.x = -rnd() * 300; }
      var fade = clamp((l.x - 900) / 900);
      g.strokeStyle = pale(l.a * fade); g.lineWidth = l.w;
      g.beginPath(); g.moveTo(l.x - l.len, l.y); g.lineTo(l.x, l.y); g.stroke();
    });

    g.save(); g.translate(sx, 0);
    // The base boulder sits in the water: only the part above the waterline shows; the rest is reflection
    g.save(); g.beginPath(); g.rect(0, 0, SW, WATER); g.clip(); drawStone(P[0], T); g.restore();
    g.strokeStyle = pale(.5); g.lineWidth = 2.2; g.beginPath(); g.moveTo(P[0].x - 420, WATER); g.lineTo(P[0].x + 420, WATER); g.stroke();

    for (var k = 1; k < P.length; k++) drawStone(P[k], T);

    // Contact points: a small dot where each stone touches, and a ripple when it clicks still
    for (k = 1; k < P.length; k++) {
      var o = P[k]; if (o.a <= 0 || !o.landed) continue;
      g.fillStyle = pale(.9 * o.a); g.beginPath(); g.arc(o.contact[0], o.contact[1], 4.5, 0, 6.2832); g.fill();
      if (o.click > 0 && o.click < 1.6) {
        for (var w = 0; w < 3; w++) {
          var q = clamp((o.click - w * .18) / 1.2); if (q <= 0 || q >= 1) continue;
          g.strokeStyle = gold(.7 * (1 - q)); g.lineWidth = 2;
          g.beginPath(); g.arc(o.contact[0], o.contact[1], 10 + q * 90, 0, 6.2832); g.stroke();
        }
      }
    }
    g.restore();

    // Drifting motes, lit by the moon
    motes.forEach(function (m) {
      if (!still) { m.y -= m.vy * dt; if (m.y < 260) m.y = 1220; }
      g.fillStyle = gold((.12 + .14 * Math.sin(T * .7 + m.ph)) * clamp((m.y - 260) / 200));
      g.beginPath(); g.arc(m.x + Math.sin(T * .3 + m.ph) * 16, m.y, m.r, 0, 6.2832); g.fill();
    });
  }
  HeroFX(function (dt, t) { frame(dt, t); });
})();
