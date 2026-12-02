/* About: an abstract cairn. Stones drop onto the stack one by one and settle with a small wobble,
   then the stack slowly breathes apart and back together, leaning a little toward the pointer. */
(function () {
  var host = document.getElementById('hero-fx'); if (!host) return;
  var SW = 2880, SH = 1620, NS = 'http://www.w3.org/2000/svg';
  var GROUND = 1280, CX = 2380;

  // Seeded noise, so the stones keep the same shapes on every visit.
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // Stones from the bottom up: width, height, x offset from centre, resting tilt (deg), colour light/dark.
  var STONES = [
    [600, 170, -10, -2, '#9a9286', '#4b4641'],
    [500, 150, 22, 3, '#b3aa9b', '#5b5650'],
    [420, 140, -18, -4, '#857f77', '#3f3c39'],
    [340, 120, 14, 5, '#a9a090', '#55504a'],
    [270, 104, -8, -3, '#c2b8a7', '#66605a'],
    [190, 86, 6, 6, '#93a2b5', '#3d4654']
  ];

  // An irregular, pebble-like outline around (0,0): a superellipse with gentle noise, smoothed.
  function stonePath(w, h) {
    var n = 28, pts = [], i, k = [rnd() * 6.28, rnd() * 6.28];
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      var r = 1 + .045 * Math.sin(a * 3 + k[0]) + .03 * Math.sin(a * 5 + k[1]);
      var x = Math.sign(c) * Math.pow(Math.abs(c), .72) * w / 2 * r;
      var y = Math.sign(s) * Math.pow(Math.abs(s), .9) * h / 2 * r * (s > 0 ? .92 : 1.04); // flatter underside
      pts.push([x, y]);
    }
    var d = '';
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (i === 0) { var z = pts[n - 1]; d += 'M' + ((z[0] + p[0]) / 2).toFixed(1) + ' ' + ((z[1] + p[1]) / 2).toFixed(1); }
      d += ' Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + m[0].toFixed(1) + ' ' + m[1].toFixed(1);
    }
    return d + 'Z';
  }

  var wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;left:0;top:0;width:' + SW + 'px;height:' + SH + 'px;transform-origin:0 0;' +
    'background:radial-gradient(1500px 1100px at 72% 58%,#1e2026 0%,#121316 55%,#0a0a0b 100%)';
  var defs = '<defs><filter id="cs" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="18"/></filter>' +
    '<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8fbfff" stop-opacity=".16"/><stop offset="1" stop-color="#8fbfff" stop-opacity="0"/></radialGradient>';
  STONES.forEach(function (s, i) {
    defs += '<radialGradient id="g' + i + '" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="' + s[4] + '"/><stop offset=".65" stop-color="' + s[5] + '"/><stop offset="1" stop-color="#1c1b1a"/></radialGradient>';
  });
  defs += '</defs>';
  var html = '<svg xmlns="' + NS + '" width="' + SW + '" height="' + SH + '" viewBox="0 0 ' + SW + ' ' + SH + '">' + defs +
    '<ellipse cx="' + CX + '" cy="' + (GROUND - 380) + '" rx="760" ry="620" fill="url(#glow)"/>' +
    '<line x1="1640" y1="' + GROUND + '" x2="2880" y2="' + GROUND + '" stroke="rgba(255,255,255,.07)" stroke-width="2"/>' +
    '<ellipse id="cs0" cx="' + CX + '" cy="' + (GROUND + 6) + '" rx="380" ry="34" fill="rgba(0,0,0,.65)" filter="url(#cs)"/>' +
    '<g id="stack">';
  STONES.forEach(function (s, i) {
    html += '<g class="st" data-i="' + i + '"><path d="' + stonePath(s[0], s[1]) + '" fill="url(#g' + i + ')"/>' +
      '<path d="' + stonePath(s[0] * .7, s[1] * .45) + '" transform="translate(' + (-s[0] * .08) + ' ' + (-s[1] * .2) + ')" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="3"/></g>';
  });
  html += '</g></svg>';
  wrap.innerHTML = html; host.appendChild(wrap);
  HeroCover(wrap, SW, SH, .72, .5, .9, .62);

  var els = [].slice.call(wrap.querySelectorAll('.st')), shadow = wrap.querySelector('#cs0');
  var rest = [], y = GROUND; // resting centre of each stone
  STONES.forEach(function (s) { rest.push(y - s[1] / 2 + 6); y -= s[1] - 12; });

  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function bounce(t) { // falls, then a small bounce
    if (t < .72) { var u = t / .72; return u * u; }
    var b = (t - .72) / .28; return 1 - .06 * Math.sin(b * Math.PI);
  }
  var lean = 0, DROP = .8, FIRST = .4, BUILT = FIRST + STONES.length * DROP + 1;

  function frame(t) {
    var still = t < 0, T = still ? 99 : t;
    var px = !still && HeroPointer.active ? (HeroPointer.x - .7) : 0;
    lean += (px * 4 - lean) * .05;
    // After the stack is built it breathes: gaps open and close on a slow cycle.
    var br = still ? 0 : Math.pow(Math.max(0, Math.sin((T - BUILT) / 9 * Math.PI * 2 - Math.PI / 2) * .5 + .5), 2) * clamp((T - BUILT) / 2);
    els.forEach(function (el, i) {
      var s = STONES[i], start = FIRST + i * DROP, k = clamp((T - start) / .7);
      var fall = (1 - bounce(k)) * -(rest[i] + 300);
      var wob = k >= 1 ? Math.exp(-(T - start - .7) * 3.2) * Math.sin((T - start - .7) * 14) * 3 : 0;
      var gap = br * i * 34;
      var x = CX + s[2] + lean * i * 5, yy = rest[i] + fall - gap;
      el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + yy.toFixed(1) + ') rotate(' + (s[3] + wob + br * (i % 2 ? 2 : -2) + lean * i * .4).toFixed(2) + ')');
      el.setAttribute('opacity', still ? 1 : clamp((T - start + .1) / .25));
    });
    shadow.setAttribute('opacity', still ? 1 : clamp((T - FIRST) / .8) * (1 - br * .35));
  }
  HeroFX(function (dt, t) { frame(t); });
})();
