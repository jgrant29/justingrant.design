/* About: a balanced-stone sculpture in a creek at dusk, after the point-to-point balances Michael Grab ("Gravity Glue")
   builds in Boulder Creek. Each stone is lowered onto a tiny contact point, rocks around it, and "clicks" still with a
   small glint. A long stone stands on its tip; a big stone rests on a small pointed one. Long-exposure water flows past,
   a breeze now and then sets the stack trembling before it stills again, and the scene shifts a little with the pointer. */
(function () {
  var host = document.getElementById('hero-fx'); if (!host) return;
  var SW = 2880, SH = 1620, RS = .6;                 // scene size; render at 60% and scale up
  var WATER = 1236, SUN = { x: 2620, y: 905 };
  var LIGHT = norm(1, -.42);                         // low sun, back-right: rim light on the right edges

  var c = document.createElement('canvas');
  c.width = Math.round(SW * RS); c.height = Math.round(SH * RS);
  c.style.cssText = 'position:absolute;left:0;top:0;width:' + SW + 'px;height:' + SH + 'px;transform-origin:0 0';
  host.appendChild(c); HeroCover(c, SW, SH, .72, .5, .9, .58);
  var g = c.getContext('2d');

  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function norm(x, y) { var l = Math.hypot(x, y); return [x / l, y / l]; }
  function rot(p, a) { var co = Math.cos(a), si = Math.sin(a); return [p[0] * co - p[1] * si, p[0] * si + p[1] * co]; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function offscreen(w, h) { var o = document.createElement('canvas'); o.width = Math.ceil(w * RS); o.height = Math.ceil(h * RS); var x = o.getContext('2d'); x.scale(RS, RS); return [o, x]; }
  var D = Math.PI / 180;

  /* ---------- Stones ----------
     rx, ry: half sizes · n: superellipse exponent (higher = boxier) · pinch: [angle, amount] makes a point to stand on
     b, t: where on the outline the stone touches the one below and the one above · rest: tilt · base/dark: granite tones */
  var SPEC = [
    { rx: 380, ry: 165, n: 2.7, pinch: null, b: 90, t: -96, rest: -3 * D, base: '#857d72', dark: '#2c2925' },
    { rx: 214, ry: 56, n: 2.1, pinch: [[180, .12], [0, .1]], b: 180, t: 0, rest: -63 * D, base: '#a08a72', dark: '#3a2f27' },
    { rx: 176, ry: 48, n: 2.4, pinch: [[78, .08]], b: 78, t: -116, rest: 14 * D, base: '#7c7f86', dark: '#23252b' },
    { rx: 52, ry: 108, n: 2.0, pinch: [[90, .2]], b: 90, t: -90, rest: -9 * D, base: '#b0a89a', dark: '#3d3a35' },
    { rx: 132, ry: 74, n: 2.2, pinch: [[94, .1]], b: 94, t: -90, rest: 7 * D, base: '#6f7684', dark: '#22252c' }
  ];

  var K = .86; SPEC.forEach(function (s) { s.rx *= K; s.ry *= K; });

  /* Value noise for the stone surface */
  var NT = []; for (var q = 0; q < 4096; q++) NT.push(rnd());
  function vn(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    function h(a, b) { return NT[((a * 73 + b * 151) & 4095 + 4096) % 4096]; }
    var a0 = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * u, a1 = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * u;
    return a0 + (a1 - a0) * v;
  }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }

  function makeStone(s) {
    var k1 = rnd() * 6.28, k2 = rnd() * 6.28, k3 = rnd() * 6.28, i, j;
    s.at = function (deg) {
      var a = deg * D, co = Math.cos(a), si = Math.sin(a), e = 2 / s.n;
      var x = s.rx * Math.sign(co) * Math.pow(Math.abs(co), e), y = s.ry * Math.sign(si) * Math.pow(Math.abs(si), e);
      var r = 1 + .035 * Math.sin(a * 3 + k1) + .022 * Math.sin(a * 5 + k2) + .012 * Math.sin(a * 9 + k3);
      if (s.pinch) s.pinch.forEach(function (p) { var d = angDiff(a, p[0] * D); r += p[1] * Math.exp(-d * d / .035); });
      return [x * r, y * r];
    };
    s.pts = []; for (i = 0; i < 96; i++) s.pts.push(s.at(i / 96 * 360));
    s.bp = s.at(s.b); s.tp = s.at(s.t);

    // Outline radius by polar angle, so every pixel knows how far it is from the edge
    var NB = 720, RB = new Float32Array(NB);
    for (i = 0; i < 2880; i++) { var p = s.at(i / 8), ph = Math.atan2(p[1], p[0]), bi = ((Math.round(ph / (2 * Math.PI) * NB) % NB) + NB) % NB; RB[bi] = Math.max(RB[bi], Math.hypot(p[0], p[1])); }
    for (i = 0; i < NB; i++) if (!RB[i]) RB[i] = RB[(i + NB - 1) % NB];
    var RS2 = new Float32Array(NB); for (i = 0; i < NB; i++) { var sum = 0; for (j = -3; j <= 3; j++) sum += RB[(i + j + NB) % NB]; RS2[i] = sum / 7; } RB = RS2;
    function rAt(ph) { var f = (ph / (2 * Math.PI) * NB % NB + NB) % NB, i0 = Math.floor(f), w = f - i0; return RB[i0] * (1 - w) + RB[(i0 + 1) % NB] * w; }

    // Sprite: a height field shaded per pixel, lit from behind and to the right by the low sun
    var m = 24, W = s.rx * 2.4 + m * 2, H = s.ry * 2.4 + m * 2, sp = offscreen(W, H);
    var cw = sp[0].width, ch = sp[0].height, ctx = sp[0].getContext('2d'), img = ctx.createImageData(cw, ch), d = img.data;
    s.sprite = sp[0]; s.ox = W / 2; s.oy = H / 2;
    var depth = Math.min(s.rx, s.ry) * .95, hf = new Float32Array(cw * ch), ed = new Float32Array(cw * ch), cx = cw / 2, cy = ch / 2;
    for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) {
      var x = (i + .5 - cx) / RS, y = (j + .5 - cy) / RS, r = Math.hypot(x, y), Rr = rAt(Math.atan2(y, x));
      var qq = r / Rr; ed[j * cw + i] = (Rr - r) * RS; hf[j * cw + i] = qq < 1 ? depth * Math.pow(1 - Math.pow(qq, 2.4), 1 / 2.4) : -1;
    }
    var lr = rot(LIGHT, -s.rest), Lk = [lr[0] * .78, lr[1] * .78, -.62], Ln = Math.hypot(Lk[0], Lk[1], Lk[2]);
    Lk = [Lk[0] / Ln, Lk[1] / Ln, Lk[2] / Ln];                       // key: behind the stone, so it wraps the edges
    var sk = rot([0, -1], -s.rest), Sk = [sk[0] * .7, sk[1] * .7, .7]; // cool fill from the open sky
    var A = hex(s.base), Dk = hex(s.dark), seedN = rnd() * 100, step = 1 / RS;
    for (j = 1; j < ch - 1; j++) for (i = 1; i < cw - 1; i++) {
      var o = j * cw + i, h0 = hf[o]; if (h0 < 0) continue;
      var hx = (Math.max(hf[o + 1], 0) - Math.max(hf[o - 1], 0)) / (2 * step), hy = (Math.max(hf[o + cw], 0) - Math.max(hf[o - cw], 0)) / (2 * step);
      var X = (i - cx) / RS, Y = (j - cy) / RS;
      // pitted granite: bumps perturb the normal, speckle tints the albedo
      var bx = vn(X / 16 + seedN, Y / 16) - vn(X / 16 + seedN + 1, Y / 16), by = vn(X / 16 + seedN, Y / 16) - vn(X / 16 + seedN, Y / 16 + 1);
      var nx = -hx + bx * .16, ny = -hy + by * .16, nz = 1, nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      var key = Math.max(0, nx * Lk[0] + ny * Lk[1] + nz * Lk[2]);
      var rim = Math.pow(1 - nz, 2.2) * Math.max(0, nx * lr[0] + ny * lr[1]);
      var sky = Math.max(0, nx * Sk[0] + ny * Sk[1] + nz * Sk[2]);
      var front = Math.max(0, nz) * .16;                                // faint bounce from the water
      var mott = vn(X / 70 + seedN, Y / 70) * .6 + vn(X / 24, Y / 24 + seedN) * .4, spk = vn(X / 2.2 + seedN, Y / 2.2);
      var t = clamp(mott * .9 + (spk > .8 ? .35 : spk < .12 ? -.35 : 0));
      var al = [Dk[0] + (A[0] - Dk[0]) * (.55 + t * .6), Dk[1] + (A[1] - Dk[1]) * (.55 + t * .6), Dk[2] + (A[2] - Dk[2]) * (.55 + t * .6)];
      var ao = clamp(h0 / depth * 1.6 + .25);
      var lum = [(key * 1.25 + front) * 1.0 + sky * .32, (key * 1.25 + front) * .78 + sky * .38, (key * 1.25 + front) * .58 + sky * .5];
      for (var c3 = 0; c3 < 3; c3++) {
        var v = al[c3] * (lum[c3] * ao * 1.15 + .14) + rim * [255, 168, 104][c3] * 1.15;
        d[o * 4 + c3] = Math.min(255, v);
      }
      var edge = clamp(ed[o] + .5); d[o * 4 + 3] = 255 * edge;  // soft antialiased edge
    }
    ctx.putImageData(img, 0, 0);
  }
  SPEC.forEach(makeStone);

  /* ---------- Background: dusk sky, Flatiron-like ridges, haze (drawn once, with a margin for parallax) ---------- */
  var MG = 60, bgc = offscreen(SW + MG * 2, SH), bg = bgc[1];
  bg.translate(MG, 0);
  var sky = bg.createLinearGradient(0, 0, 0, WATER);
  sky.addColorStop(0, '#07080d'); sky.addColorStop(.45, '#121522'); sky.addColorStop(.72, '#2b2433'); sky.addColorStop(.9, '#6a3d36'); sky.addColorStop(1, '#a35a3c');
  bg.fillStyle = sky; bg.fillRect(-MG, 0, SW + MG * 2, WATER);
  var sun = bg.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, 900);
  sun.addColorStop(0, 'rgba(255,190,130,.55)'); sun.addColorStop(.25, 'rgba(255,150,100,.22)'); sun.addColorStop(1, 'rgba(255,140,90,0)');
  bg.fillStyle = sun; bg.fillRect(-MG, 0, SW + MG * 2, WATER);
  function ridge(baseY, amp, f, color) {
    bg.beginPath(); bg.moveTo(-MG, WATER);
    for (var x = -MG; x <= SW + MG; x += 12) bg.lineTo(x, baseY - amp * f(x));
    bg.lineTo(SW + MG, WATER); bg.closePath(); bg.fillStyle = color; bg.fill();
  }
  function hazeBand(top, col) { var h = bg.createLinearGradient(0, top, 0, WATER); h.addColorStop(0, 'rgba(' + col + ',0)'); h.addColorStop(1, 'rgba(' + col + ',.5)'); bg.fillStyle = h; bg.fillRect(-MG, top, SW + MG * 2, WATER - top); }
  // Far range, then the Flatirons: tilted slabs that rise gently on the left and break off steeply on the right
  ridge(1010, 150, function (x) { return .55 + .25 * Math.sin(x / 520 + 1.3) + .2 * Math.sin(x / 190 + .4); }, 'rgb(58,44,58)');
  hazeBand(860, '120,78,82');
  var FL = [[1500, 330, 520], [1890, 400, 560], [2260, 300, 470], [2600, 220, 380]];
  ridge(1120, 1, function (x) {
    var y = 40 + 18 * Math.sin(x / 140);
    FL.forEach(function (f) { var d = x - f[0]; if (d > -f[2] && d < f[2] * .22) { var u = d < 0 ? 1 + d / f[2] : 1 - d / (f[2] * .22); y = Math.max(y, f[1] * Math.pow(u, d < 0 ? .85 : .6) * (1 - .04 * Math.sin(x / 23))); } });
    return y;
  }, 'rgb(36,28,40)');
  hazeBand(960, '150,92,84');
  ridge(1196, 46, function (x) { return .6 + .4 * Math.sin(x / 300 + 2); }, 'rgb(20,18,25)');
  var haze = bg.createLinearGradient(0, 1000, 0, WATER);
  haze.addColorStop(0, 'rgba(160,110,100,0)'); haze.addColorStop(1, 'rgba(170,110,90,.28)');
  bg.fillStyle = haze; bg.fillRect(-MG, 1000, SW + MG * 2, WATER - 1000);
  var wat = bg.createLinearGradient(0, WATER, 0, SH);
  wat.addColorStop(0, '#3a2a2c'); wat.addColorStop(.15, '#1b1820'); wat.addColorStop(1, '#09090c');
  bg.fillStyle = wat; bg.fillRect(-MG, WATER, SW + MG * 2, SH - WATER);
  var bgCanvas = bgc[0];

  /* ---------- Water streaks (long exposure), mist ---------- */
  var streaks = [], i;
  for (i = 0; i < 170; i++) {
    var y = WATER + 6 + Math.pow(rnd(), 1.6) * (SH - WATER);
    streaks.push({ x: rnd() * SW, y: y, len: 120 + rnd() * 520, sp: 40 + rnd() * 120 * (1 - (y - WATER) / (SH - WATER) * .5), a: .03 + rnd() * .09, w: 1 + rnd() * 3 });
  }
  var foam = []; for (i = 0; i < 60; i++) foam.push({ x: 1880 + rnd() * 900, y: WATER - 6 + rnd() * 70, len: 60 + rnd() * 260, sp: 160 + rnd() * 220, a: .06 + rnd() * .16, w: 1.5 + rnd() * 3 });
  var mist = []; for (i = 0; i < 46; i++) mist.push({ x: 1500 + rnd() * 1380, y: 700 + rnd() * 560, r: 2 + rnd() * 5, vy: 4 + rnd() * 10, ph: rnd() * 6.28 });

  /* ---------- Timeline ---------- */
  var FIRST = .9, STEP = 1.75, LAND = .95, BUILT = FIRST + (SPEC.length - 1) * STEP + 2.6, BREEZE = 12;
  var P0 = [2330, WATER + 34], par = { x: 0, y: 0 };

  function pose(T, still) {
    var out = [], prevTop = null;
    SPEC.forEach(function (s, k) {
      var th = s.rest, drop = 0, alpha = 1, glint = 0;
      if (k > 0 && !still) {
        var st = FIRST + (k - 1) * STEP, u = T - st;
        if (u < LAND) { var e = clamp(u / LAND); drop = 150 * Math.pow(1 - e, 3); alpha = clamp(u / .35); th += 6 * D * (1 - e); }
        else { var v = u - LAND; th += 6 * D * Math.exp(-2.1 * v) * Math.cos(8.5 * v); glint = Math.max(0, 1 - v / 1.1); }
        if (u < 0) alpha = 0;
      }
      if (!still && T > BUILT) { var b = (T - BUILT) % BREEZE; if (T - BUILT > 3) th += .9 * D * Math.exp(-1.4 * b) * Math.sin(10 * b + k * .9) * (k / 4); }
      var pos;
      if (k === 0) pos = P0.slice();
      else { var bw = rot(s.bp, th); pos = [prevTop[0] - bw[0], prevTop[1] - bw[1] - drop]; }
      var tw = rot(s.tp, th);
      prevTop = [pos[0] + tw[0], pos[1] + tw[1]];
      out.push({ s: s, x: pos[0], y: pos[1], th: th, a: alpha, glint: glint, contact: k > 0 ? [pos[0] + rot(s.bp, th)[0], pos[1] + rot(s.bp, th)[1]] : null, landed: drop < 1 });
    });
    return out;
  }
  function drawStone(o, a) {
    if (o.a <= 0) return;
    g.save(); g.globalAlpha = o.a * (a == null ? 1 : a); g.translate(o.x, o.y); g.rotate(o.th);
    g.drawImage(o.s.sprite, -o.s.ox, -o.s.oy, o.s.sprite.width / RS, o.s.sprite.height / RS); g.restore();
  }

  function frame(dt, t) {
    var still = t < 0, T = still ? 99 : t;
    var px = !still && HeroPointer.active ? HeroPointer.x - .7 : 0, py = !still && HeroPointer.active ? HeroPointer.y - .5 : 0;
    par.x += (px - par.x) * .04; par.y += (py - par.y) * .04;
    g.setTransform(RS, 0, 0, RS, 0, 0);
    g.drawImage(bgCanvas, -MG + par.x * -40, 0, SW + MG * 2, SH);
    var P = pose(T, still), sx = par.x * 14;

    g.save(); g.translate(sx, 0);
    // Reflection of the sculpture, broken up by the current
    g.save(); g.beginPath(); g.rect(0, WATER, SW, SH - WATER); g.clip();
    g.translate(0, WATER * 2); g.scale(1, -1);
    P.forEach(function (o) { drawStone(o, .22); });
    g.restore();
    drawStone(P[0]);
    // Water over the base boulder's lower half and the reflection
    var wv = g.createLinearGradient(0, WATER - 4, 0, WATER + 220);
    wv.addColorStop(0, 'rgba(40,32,38,.55)'); wv.addColorStop(.25, 'rgba(22,20,28,.82)'); wv.addColorStop(1, 'rgba(10,10,13,.9)');
    g.fillStyle = wv; g.fillRect(1800, WATER - 4, 1100, 260);
    g.restore();

    // Long-exposure streaks, foam around the boulder, the sun's path on the water
    g.lineCap = 'round';
    streaks.forEach(function (s) {
      if (!still) { s.x += s.sp * dt; if (s.x - s.len > SW) s.x = -rnd() * 400; }
      g.strokeStyle = 'rgba(190,200,220,' + s.a + ')'; g.lineWidth = s.w;
      g.beginPath(); g.moveTo(s.x - s.len, s.y); g.lineTo(s.x, s.y); g.stroke();
    });
    foam.forEach(function (f) {
      if (!still) { f.x += f.sp * dt; if (f.x - f.len > 2880) f.x = 1880 + rnd() * 200; }
      g.strokeStyle = 'rgba(235,225,215,' + f.a + ')'; g.lineWidth = f.w;
      g.beginPath(); g.moveTo(f.x - f.len, f.y); g.lineTo(f.x, f.y); g.stroke();
    });
    for (i = 0; i < 34; i++) {
      var yy = WATER + 8 + i * 9 + i * i * .35, sh = .5 + .5 * Math.sin(T * 1.7 + i * 1.3);
      var ww = 30 + 90 * (1 - i / 34) * (.6 + .4 * sh);
      g.strokeStyle = 'rgba(255,175,120,' + (.22 * (1 - i / 34) * (.4 + .6 * sh)) + ')'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(SUN.x - ww + Math.sin(T + i) * 14, yy); g.lineTo(SUN.x + ww + Math.sin(T + i) * 14, yy); g.stroke();
    }

    g.save(); g.translate(sx, 0);
    // Contact shadows, then the balanced stones and the glint when each one clicks into place
    for (var k = 1; k < P.length; k++) {
      var o = P[k]; if (o.a <= 0) continue;
      if (o.landed && o.contact) {
        var ao = g.createRadialGradient(o.contact[0], o.contact[1], 0, o.contact[0], o.contact[1], 46);
        ao.addColorStop(0, 'rgba(0,0,0,.55)'); ao.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ao;
        g.beginPath(); g.arc(o.contact[0], o.contact[1], 46, 0, 6.29); g.fill();
      }
      drawStone(o);
    }
    for (k = 1; k < P.length; k++) {
      o = P[k]; if (!o.glint || !o.contact) continue;
      var gl = g.createRadialGradient(o.contact[0], o.contact[1], 0, o.contact[0], o.contact[1], 70);
      gl.addColorStop(0, 'rgba(255,214,160,' + (.75 * o.glint) + ')'); gl.addColorStop(1, 'rgba(255,190,130,0)');
      g.globalCompositeOperation = 'screen'; g.fillStyle = gl; g.beginPath(); g.arc(o.contact[0], o.contact[1], 70, 0, 6.29); g.fill();
      g.strokeStyle = 'rgba(255,220,180,' + (.5 * o.glint) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(o.contact[0], o.contact[1], 18 + (1 - o.glint) * 60, 0, 6.29); g.stroke();
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();

    // Backlit mist drifting up
    g.globalCompositeOperation = 'screen';
    mist.forEach(function (m) {
      if (!still) { m.y -= m.vy * dt; if (m.y < 600) m.y = 1240; }
      var d = Math.hypot(m.x - SUN.x, m.y - SUN.y), warm = Math.max(0, 1 - d / 900);
      g.fillStyle = 'rgba(255,' + Math.round(200 - warm * 40) + ',' + Math.round(170 - warm * 50) + ',' + (.05 + warm * .18) * (.6 + .4 * Math.sin(T * .8 + m.ph)) + ')';
      g.beginPath(); g.arc(m.x + Math.sin(T * .3 + m.ph) * 20, m.y, m.r, 0, 6.29); g.fill();
    });
    g.globalCompositeOperation = 'source-over';
    // Vignette, to sit with the site's dark heroes
    var vg = g.createRadialGradient(2200, 900, 500, 2200, 900, 2000);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = vg; g.fillRect(0, 0, SW, SH);
  }
  HeroFX(function (dt, t) { frame(dt, t); });
})();
