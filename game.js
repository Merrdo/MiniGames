/* ASKI — tek parmakla denge oyunu.
   Parçayı bir kancaya as; çubuk tam düz durur ve yeterli parça varsa hepsi toplanır. */
(function () {
'use strict';

/* ───────── Kurallar (çizimden bağımsız) ───────── */
var NOTCH = [-3, -2, -1, 1, 2, 3], MAXCHAIN = 3;
var Rules = {
  NOTCH: NOTCH, MAXCHAIN: MAXCHAIN,
  need: function (h) { return 2 + h; },
  limit: function (h) { return h < 8 ? 8 : h < 14 ? 7 : 6; },
  piece: function (h, rnd) {
    if (h >= 2 && rnd() < 0.17) return rnd() < 0.65 ? -1 : -2; // balon
    var r = rnd();
    return r < 0.42 ? 1 : r < 0.77 ? 2 : 3;
  },
  empty: function () { return NOTCH.map(function () { return { down: [], up: [] }; }); },
  torque: function (b) {
    var t = 0;
    for (var i = 0; i < 6; i++) {
      var s = 0;
      b[i].down.forEach(function (w) { s += w; });
      b[i].up.forEach(function (w) { s += w; });
      t += s * NOTCH[i];
    }
    return t;
  },
  count: function (b) { return b.reduce(function (n, c) { return n + c.down.length + c.up.length; }, 0); },
  fits: function (b, i, w) { return b[i][w > 0 ? 'down' : 'up'].length < MAXCHAIN; },
  after: function (b, i, w) { return Rules.torque(b) + w * NOTCH[i]; }
};
if (typeof module !== 'undefined' && module.exports) { module.exports = Rules; return; }

/* ───────── Kurulum ───────── */
var stage = document.getElementById('stage');
var cv = document.createElement('canvas');
stage.appendChild(cv);
var ctx = cv.getContext('2d', { alpha: false });
var bg = document.createElement('canvas');

var C = { wall: '#182430', wall2: '#22323f', ink: '#0e161e', cream: '#f0e7d3', mustard: '#efb23a',
          red: '#e4573d', teal: '#57b3a6', mute: '#8293a0' };
var FONT = 'Futura, "Avenir Next", "Century Gothic", system-ui, sans-serif';

var W = 0, H = 0, DPR = 1, U = 1, PX = 0, PY = 0, SP = 0;

var store = {
  get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ───────── Durum ───────── */
var S;              // kaydedilen oyun durumu
var nodes;          // nodes[i].down[k] / up[k]: ipteki parçaların fiziği
var loose = [];     // kopan / toplanan parçalar
var rings = [];     // toplama halkaları
var ang = 0, angV = 0;
var phase = 'play'; // play | settle | harvest | over
var phaseT = 0, queueH = [], aim = -1, press = null;
var shownScore = 0, scorePop = 0, gain = null, swapT = 1, trayT = 1, overT = 0;
var best = store.get('aski_best') || 0;
var muted = !!store.get('aski_mute');
var learned = !!store.get('aski_learned');

function fresh() {
  S = { b: Rules.empty(), cur: 1, next: 1, score: 0, h: 0, swapped: false };
  S.next = Rules.piece(0, Math.random);
  syncNodes(); loose = []; rings = []; phase = 'play'; aim = -1; gain = null;
  shownScore = 0; trayT = 0; overT = 0;
  save();
}
function save() { store.set('aski_run', S); }
function load() {
  var r = store.get('aski_run');
  if (r && r.b && r.b.length === 6 && typeof r.cur === 'number') {
    S = r; shownScore = S.score; syncNodes();
    var t = Rules.torque(S.b);
    if (Math.abs(t) > Rules.limit(S.h)) fresh();
    else {
      ang = targetAngle(t);
      // toplama sırasında kapatıldıysa kaldığı yerden tamamla
      if (t === 0 && Rules.count(S.b) >= Rules.need(S.h)) { phase = 'settle'; phaseT = 0; }
    }
  } else fresh();
}

/* ───────── Geometri ───────── */
function radius(w) { return (w > 0 ? [0, 14, 18, 22.5][w] : [0, 17, 21][-w]) * U; }
function hook(i, a) {
  var d = NOTCH[i] * SP;
  return { x: PX + Math.cos(a) * d, y: PY + Math.sin(a) * d };
}
function linkLen(chain, k, dir) {
  var prev = k ? radius(chain[k - 1]) : 0;
  return prev + radius(chain[k]) + (dir > 0 ? 17 : (k ? 10 : 22)) * U;
}
function mkNode(x, y, pop) { return { x: x, y: y, px: x, py: y, s: pop ? 0 : 1 }; }
function syncNodes() {
  nodes = S.b.map(function (c, i) {
    var h = hook(i, ang), o = { down: [], up: [] };
    ['down', 'up'].forEach(function (key) {
      var dir = key === 'down' ? 1 : -1, y = h.y;
      c[key].forEach(function (w, k) { y += dir * linkLen(c[key], k, dir); o[key].push(mkNode(h.x, y)); });
    });
    return o;
  });
}
function targetAngle(t) {
  var lim = Rules.limit(S.h);
  return Math.max(-1.25, Math.min(1.25, t / lim)) * 0.23;
}

function resize() {
  var w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  W = w; H = h; DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  U = Math.min(W / 390, H / 780, 1.5);
  PX = W / 2; PY = H * 0.445; SP = 53 * U;
  paintWall();
  if (S) syncNodes();
  wake();
}

/* Duvar bir kez çizilir: sıcak bir spot, ince kâğıt dokusu, tavan askısı */
function paintWall() {
  bg.width = cv.width; bg.height = cv.height;
  var g = bg.getContext('2d');
  g.scale(DPR, DPR);
  g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
  var r = g.createRadialGradient(PX, PY - 30 * U, 10, PX, PY, Math.max(W, H) * 0.62);
  r.addColorStop(0, '#2b3f4d'); r.addColorStop(0.55, C.wall2); r.addColorStop(1, C.wall);
  g.fillStyle = r; g.fillRect(0, 0, W, H);
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < W * H / 260; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.06)';
    g.fillRect(rnd() * W, rnd() * H, 1, 1);
  }
}

/* ───────── Ses (WebAudio, dosyasız) ───────── */
var ac = null, out = null, noiseBuf = null;
function audio() {
  if (muted) return null;
  if (!ac) {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A();
    out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.04, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  if (ac.state !== 'running') ac.resume();
  return ac;
}
function partial(f, t, dur, vol) {
  var o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function click(t, freq, vol) {
  var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
function wood(f, delay, vol) { // marimba: temel ses + 4. kısmi + tokmak sesi
  if (!audio()) return;
  var t = ac.currentTime + (delay || 0), v = vol || 0.22;
  partial(f, t, 0.5, v); partial(f * 3.93, t, 0.12, v * 0.3); click(t, f * 5, v * 0.5);
}
function chime(f, delay) { // küçük metal çan
  if (!audio()) return;
  var t = ac.currentTime + (delay || 0);
  partial(f, t, 1.4, 0.13); partial(f * 2.76, t, 0.6, 0.045); partial(f * 5.4, t, 0.25, 0.02);
}
var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36, 38, 40];
function note(i, base) { return (base || 392) * Math.pow(2, PENTA[Math.min(i, PENTA.length - 1)] / 12); }
function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms); }

/* ───────── Hamle ───────── */
function place(i) {
  var w = S.cur;
  if (phase !== 'play' || !Rules.fits(S.b, i, w)) { wood(140, 0, 0.15); return; }
  var key = w > 0 ? 'down' : 'up', dir = w > 0 ? 1 : -1;
  var chain = S.b[i][key], ns = nodes[i][key];
  var before = Rules.torque(S.b);
  chain.push(w);
  var k = chain.length - 1;
  var from = k ? ns[k - 1] : hook(i, ang);
  var n = mkNode(from.x, from.y + dir * linkLen(chain, k, dir), true);
  n.px = n.x - (Math.random() - 0.5) * 3; n.py = n.y - dir * 4 * U;
  ns.push(n);
  var t = Rules.torque(S.b);
  angV += (t - before) * 0.045;
  wood([0, 523, 392, 294][Math.abs(w)] * (w < 0 ? 1.5 : 1));
  buzz(8);
  S.cur = S.next; S.next = Rules.piece(S.h, Math.random); S.swapped = false; trayT = 0;
  if (!learned && Rules.count(S.b) >= 2) { learned = true; store.set('aski_learned', true); }

  if (Math.abs(t) > Rules.limit(S.h)) { tip(); return; }
  if (t === 0 && Rules.count(S.b) >= Rules.need(S.h)) { phase = 'settle'; phaseT = 0; }
  else {
    if (t === 0 && Rules.count(S.b) > 1) chime(784, 0.12);
    var full = !NOTCH.some(function (_, j) { return Rules.fits(S.b, j, S.cur) || Rules.fits(S.b, j, S.next); });
    if (full) { tip(); return; }
  }
  save();
}

function swap() {
  if (phase !== 'play' || S.swapped || S.cur === S.next) return;
  var t = S.cur; S.cur = S.next; S.next = t; S.swapped = true; swapT = 0;
  wood(660, 0, 0.1); save();
}

/* Toplama sırası: merkezden dışa, uçtan köke */
function startHarvest() {
  phase = 'harvest'; phaseT = 0; queueH = [];
  [2, 3, 1, 4, 0, 5].forEach(function (i) {
    ['down', 'up'].forEach(function (key) {
      for (var k = S.b[i][key].length - 1; k >= 0; k--) queueH.push({ i: i, key: key });
    });
  });
  var n = queueH.length;
  gain = { v: n * n * 10, t: 0 };
  S.score += gain.v; S.h++;
  if (S.score > best) { best = S.score; store.set('aski_best', best); }
  // kayıt hemen yapılır: uygulama kapanırsa puan kaybolmaz
  var keep = S.b; S.b = Rules.empty(); save(); S.b = keep;
  chime(note(0, 523)); chime(note(2, 523), 0.06); chime(note(3, 523), 0.12);
  buzz(20);
}
function harvestOne() {
  var q = queueH.shift(), chain = S.b[q.i][q.key];
  var w = chain.pop(), n = nodes[q.i][q.key].pop();
  loose.push({ x: n.x, y: n.y, w: w, mode: 'fly', t: 0, x0: n.x, y0: n.y,
               cx: n.x + (n.x - PX) * 0.6, cy: n.y - 40 * U, rot: 0 });
  rings.push({ x: n.x, y: n.y, r: radius(w), t: 0, col: colorOf(w) });
  wood(note(S.b.reduce(function (a, c) { return a + c.down.length + c.up.length; }, 0) % 9 + 2, 523), 0, 0.14);
}

function tip() {
  phase = 'over'; overT = 0;
  S.b.forEach(function (c, i) {
    ['down', 'up'].forEach(function (key) {
      c[key].forEach(function (w, k) {
        var n = nodes[i][key][k];
        loose.push({ x: n.x, y: n.y, w: w, mode: 'fall', rot: 0,
                     vx: NOTCH[i] * 18 + (Math.random() - 0.5) * 70,
                     vy: w > 0 ? -60 - Math.random() * 90 : -40,
                     vr: (Math.random() - 0.5) * 5 });
      });
    });
    nodes[i] = { down: [], up: [] };
  });
  angV += Rules.torque(S.b) > 0 ? 2.2 : -2.2;
  wood(196, 0, 0.3); wood(147, 0.09, 0.3); wood(110, 0.2, 0.3);
  buzz(60);
  store.set('aski_run', null);
}

/* ───────── Fizik (sabit adım) ───────── */
var STEP = 1 / 120;
function preview() { return phase === 'play' && aim >= 0 && Rules.fits(S.b, aim, S.cur); }
function step() {
  var t = Rules.torque(S.b);
  var goal = targetAngle(t);
  if (preview()) goal += (targetAngle(Rules.after(S.b, aim, S.cur)) - goal) * 0.8;
  if (phase === 'over') goal = (t >= 0 ? 1 : -1) * 0.95;
  angV += ((goal - ang) * 70 - angV * 6.5) * STEP;
  ang += angV * STEP;

  for (var i = 0; i < 6; i++) {
    var h = hook(i, ang);
    for (var d = 0; d < 2; d++) {
      var key = d ? 'up' : 'down', dir = d ? -1 : 1, chain = S.b[i][key], ns = nodes[i][key];
      var ax = h.x, ay = h.y;
      for (var k = 0; k < ns.length; k++) {
        var n = ns[k];
        var vx = (n.x - n.px) * 0.978, vy = (n.y - n.py) * 0.978;
        n.px = n.x; n.py = n.y;
        n.x += vx; n.y += vy + dir * 1500 * U * STEP * STEP;
        var dx = n.x - ax, dy = n.y - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var L = linkLen(chain, k, dir);
        n.x = ax + dx / len * L; n.y = ay + dy / len * L;
        if (n.s < 1) n.s = Math.min(1, n.s + STEP * 5);
        ax = n.x; ay = n.y;
      }
    }
  }

  for (var j = loose.length - 1; j >= 0; j--) {
    var p = loose[j];
    if (p.mode === 'fly') {
      p.t += STEP / 0.55;
      var e = p.t < 1 ? p.t * p.t * (3 - 2 * p.t) : 1, m = 1 - e, tx = PX, ty = scoreY();
      p.x = m * m * p.x0 + 2 * m * e * p.cx + e * e * tx;
      p.y = m * m * p.y0 + 2 * m * e * p.cy + e * e * ty;
      if (p.t >= 1) { loose.splice(j, 1); scorePop = 1; }
    } else {
      p.vy += (p.w > 0 ? 1500 : -700) * U * STEP;
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.rot += p.vr * STEP;
      if (p.y < -80 || p.y > H + 80) loose.splice(j, 1); // ekrandan çıkıp gider, yığılmaz
    }
  }
}

function update(dt) {
  phaseT += dt;
  if (phase === 'settle' && phaseT > 0.5) startHarvest();
  else if (phase === 'harvest') {
    var gap = 0.085;
    while (queueH.length && phaseT > gap) { phaseT -= gap; harvestOne(); }
    if (!queueH.length && phaseT > 0.25) {
      phase = 'play';
      // yeni sınır/balon kuralı bir sonraki parçadan itibaren geçerli
      save();
    }
  }
  if (phase === 'over') overT += dt;
  for (var i = rings.length - 1; i >= 0; i--) { rings[i].t += dt / 0.45; if (rings[i].t >= 1) rings.splice(i, 1); }
  shownScore += (S.score - shownScore) * Math.min(1, dt * 7);
  if (Math.abs(S.score - shownScore) < 1) shownScore = S.score;
  scorePop = Math.max(0, scorePop - dt * 5);
  swapT = Math.min(1, swapT + dt * 4);
  trayT = Math.min(1, trayT + dt * 4.5);
  if (gain) { gain.t += dt; if (gain.t > 1.5) gain = null; }
}

/* Her şey durduysa döngü uyur (pil ve ısınma için) */
function moving() {
  if (phase === 'settle' || phase === 'harvest' || press || rings.length || gain) return true;
  if (phase === 'over' && overT < 1.2) return true;
  if (scorePop > 0 || swapT < 1 || trayT < 1 || shownScore !== S.score) return true;
  if (Math.abs(angV) > 0.004) return true;
  for (var i = 0; i < 6; i++) for (var d = 0; d < 2; d++) {
    var ns = nodes[i][d ? 'up' : 'down'];
    for (var k = 0; k < ns.length; k++)
      if (ns[k].s < 1 || Math.abs(ns[k].x - ns[k].px) + Math.abs(ns[k].y - ns[k].py) > 0.012) return true;
  }
  if (loose.length) return true;
  return false;
}

var running = false, last = 0, acc = 0;
function wake() { if (!running && S && W) { running = true; last = 0; requestAnimationFrame(frame); } }
function frame(now) {
  var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now; acc += dt;
  while (acc >= STEP) { step(); acc -= STEP; }
  update(dt); draw();
  if (moving()) requestAnimationFrame(frame); else running = false;
}

/* ───────── Çizim ───────── */
function colorOf(w) { return w < 0 ? C.teal : [0, C.cream, C.mustard, C.red][w]; }

/* Ağırlık = biçim + renk + delik sayısı. Balon = turkuaz damla + eksi çizgisi. */
function shape(g, w, r, flat) {
  g.beginPath();
  if (w === 1) g.arc(0, 0, r, 0, 6.2832);
  else if (w === 2) {
    var a = r * 1.06, q = a * 0.34;
    g.moveTo(0, -a - 1);
    g.quadraticCurveTo(q * 0.4, -a - 1, a, -q * 0.4); g.quadraticCurveTo(a + 1, 0, a, q * 0.4);
    g.quadraticCurveTo(q * 0.4, a + 1, 0, a + 1); g.quadraticCurveTo(-q * 0.4, a + 1, -a, q * 0.4);
    g.quadraticCurveTo(-a - 1, 0, -a, -q * 0.4); g.quadraticCurveTo(-q * 0.4, -a - 1, 0, -a - 1);
  } else if (w === 3) {
    var s = r * 0.94, c = r * 0.36;
    g.moveTo(-s + c, -s); g.arcTo(s, -s, s, s, c); g.arcTo(s, s, -s, s, c);
    g.arcTo(-s, s, -s, -s, c); g.arcTo(-s, -s, s, -s, c);
  } else {
    g.ellipse(0, -r * 0.06, r * 0.9, r, 0, 0, 6.2832);
    g.moveTo(0, r * 0.86); g.lineTo(r * 0.2, r * 1.16); g.lineTo(-r * 0.2, r * 1.16); g.closePath();
  }
  g.closePath();
  g.fillStyle = flat || colorOf(w); g.fill();
  if (flat) return;
  g.fillStyle = C.ink;
  var n = Math.abs(w), d = r * 0.34, hr = r * (w < 0 ? 0.09 : 0.11);
  if (w < 0) {
    for (var m = 0; m < n; m++) g.fillRect(-r * 0.3, (m - (n - 1) / 2) * r * 0.3 - hr - r * 0.06, r * 0.6, hr * 2);
    return;
  }
  var pts = n === 1 ? [[0, 0]] : n === 2 ? [[-d * 0.7, 0], [d * 0.7, 0]] : [[0, -d * 0.75], [-d * 0.75, d * 0.55], [d * 0.75, d * 0.55]];
  pts.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], hr, 0, 6.2832); g.fill(); });
}
function piece(x, y, w, scale, rot, alpha, flat) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (scale !== 1) ctx.scale(scale, scale);
  if (alpha < 1) ctx.globalAlpha = alpha;
  shape(ctx, w, radius(w), flat);
  ctx.restore();
}
function back(t) { var c = 1.9; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; }

function line(x1, y1, x2, y2, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

/* Askı: duvardaki gölge ve asıl gövde aynı kodla çizilir */
function mobile(shadow) {
  var str = shadow || 'rgba(240,231,211,0.55)', metal = shadow || C.cream;
  ctx.lineCap = 'round';
  line(PX, -30, PX, PY, str, 1.5);
  var e = 3 * SP + 8 * U, c = Math.cos(ang), s = Math.sin(ang);
  line(PX - c * e, PY - s * e, PX + c * e, PY + s * e, metal, 4.5 * U);
  for (var i = 0; i < 6; i++) {
    var h = hook(i, ang);
    for (var d = 0; d < 2; d++) {
      var key = d ? 'up' : 'down', chain = S.b[i][key], ns = nodes[i][key], ax = h.x, ay = h.y, k;
      for (k = 0; k < ns.length; k++) { line(ax, ay, ns[k].x, ns[k].y, str, 1.4); ax = ns[k].x; ay = ns[k].y; }
      for (k = 0; k < ns.length; k++) {
        var n = ns[k], p = k ? ns[k - 1] : h;
        var rot = Math.atan2(n.x - p.x, n.y - p.y) * (d ? 1 : -1);
        piece(n.x, n.y, chain[k], back(n.s), rot, 1, shadow);
      }
    }
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.arc(h.x, h.y, 4 * U, 0, 6.2832); ctx.fill();
  }
  ctx.fillStyle = shadow || C.mustard;
  ctx.beginPath(); ctx.arc(PX, PY, 7.5 * U, 0, 6.2832); ctx.fill();
}

function scoreY() { return Math.max(78, H * 0.105); }

function text(str, x, y, size, col, weight) {
  ctx.fillStyle = col;
  ctx.font = (weight || 500) + ' ' + size + 'px ' + FONT;
  ctx.fillText(str, x, y);
}

function hud() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  var sy = scoreY();
  text(String(Math.round(shownScore)), PX, sy, (46 + scorePop * 5) * U, C.cream, 700);
  text(best ? 'EN İYİ ' + best : 'ASKI', PX, sy + 33 * U, 12 * U, C.mute, 600);

  // hedef: kaç parçayla dengelemeli
  var need = Rules.need(S.h), have = Math.min(need, Rules.count(S.b)), gy = sy + 62 * U, gap = Math.min(17, 300 / need) * U;
  if (phase !== 'harvest') {
    for (var i = 0; i < need; i++) {
      var x = PX + (i - (need - 1) / 2) * gap;
      ctx.beginPath(); ctx.arc(x, gy, Math.min(5 * U, gap * 0.3), 0, 6.2832);
      if (i < have) { ctx.fillStyle = C.mustard; ctx.fill(); }
      else { ctx.strokeStyle = C.mute; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    text(need + ' parçayla dengele', PX, gy + 20 * U, 13 * U, C.mute);
  }
  if (gain) {
    var t = gain.t, a = Math.min(1, t * 6) * Math.min(1, (1.5 - t) * 2.5);
    ctx.globalAlpha = Math.max(0, a);
    text('+' + gain.v, PX, gy + 8 * U - Math.min(1, t * 3) * 6 * U, 26 * U, C.mustard, 700);
    ctx.globalAlpha = 1;
  }
}

/* Eğim göstergesi: çubuğun uçlarındaki güvenli aralık */
function gauge() {
  var R = 3 * SP + 22 * U, m = targetAngle(Rules.limit(S.h));
  var t = preview() ? Rules.after(S.b, aim, S.cur) : Rules.torque(S.b);
  var danger = Math.abs(t) > Rules.limit(S.h);
  var near = Math.abs(t) >= Rules.limit(S.h) - 2;
  ctx.lineCap = 'round';
  [0, Math.PI].forEach(function (base) {
    ctx.strokeStyle = near ? C.red : 'rgba(130,147,160,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(PX, PY, R, base - m, base + m); ctx.stroke();
    [-m, 0, m].forEach(function (a) {
      var l = a ? 5 : 9, c = Math.cos(base + a), s = Math.sin(base + a);
      line(PX + c * (R - l * U), PY + s * (R - l * U), PX + c * (R + 2), PY + s * (R + 2),
           a ? (near ? C.red : C.mute) : (t === 0 && Rules.count(S.b) ? C.mustard : C.mute), a ? 2 : 2.5);
    });
  });
  if (preview()) {
    var ta = targetAngle(t), col = danger ? C.red : t === 0 ? C.mustard : C.cream;
    [1, -1].forEach(function (side) {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.arc(PX + side * Math.cos(ta) * R, PY + side * Math.sin(ta) * R, 4.5 * U, 0, 6.2832); ctx.fill();
    });
  }
}

function aimGhost() {
  if (phase !== 'play') return;
  var t = Rules.torque(S.b), lim = Rules.limit(S.h);
  for (var i = 0; i < 6; i++) {
    if (!Rules.fits(S.b, i, S.cur)) continue;
    var after = t + S.cur * NOTCH[i];
    if (after === 0 && Rules.count(S.b)) { // tam denge kancası
      var h = hook(i, ang);
      ctx.strokeStyle = C.mustard; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(h.x, h.y, 9 * U, 0, 6.2832); ctx.stroke();
    }
  }
  if (aim < 0) return;
  var hk = hook(aim, ang);
  if (!Rules.fits(S.b, aim, S.cur)) { text('dolu', hk.x, hk.y - 20 * U, 13 * U, C.red, 700); return; }
  var w = S.cur, key = w > 0 ? 'down' : 'up', dir = w > 0 ? 1 : -1;
  var chain = S.b[aim][key].concat(w), k = chain.length - 1;
  var from = k ? nodes[aim][key][k - 1] : hk;
  var y = from.y + dir * linkLen(chain, k, dir);
  var bad = Math.abs(t + w * NOTCH[aim]) > lim;
  ctx.setLineDash([3, 5]); line(from.x, from.y, from.x, y, bad ? C.red : C.cream, 1.5); ctx.setLineDash([]);
  piece(from.x, y, w, 1, 0, 0.6);
  ctx.strokeStyle = bad ? C.red : C.cream; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(from.x, y, radius(w) + 6 * U, 0, 6.2832); ctx.stroke();
  if (bad) text('devrilir', PX, PY + 250 * U, 15 * U, C.red, 700);
}

function trayY() { return H - Math.max(96, H * 0.125); }
function nextPos() { return { x: PX + 88 * U, y: trayY() }; }
function mutePos() { return { x: PX - 140 * U, y: trayY() }; }

function tray() {
  var y = trayY(), n = nextPos(), m = mutePos();
  ctx.fillStyle = 'rgba(14,22,30,0.55)';
  ctx.beginPath(); ctx.arc(PX, y, 40 * U, 0, 6.2832); ctx.fill();
  var e = back(trayT), sw = 1 - Math.pow(1 - swapT, 3);
  var cx = PX + (n.x - PX) * (1 - (swapT < 1 ? sw : 1));
  piece(swapT < 1 ? cx : n.x + (PX - n.x) * e, y, S.cur, 1.15, 0, 1);
  var nx = swapT < 1 ? PX + (n.x - PX) * sw : n.x;
  piece(nx, y, S.next, swapT < 1 ? 0.75 : 0.75 * Math.max(0.01, e), 0, S.swapped ? 0.55 : 1);
  text(S.swapped ? 'sonraki' : 'değiştir ⇄', n.x, y + 34 * U, 11 * U, C.mute);
  // ses düğmesi
  ctx.fillStyle = C.mute; ctx.beginPath();
  var s = 7 * U;
  ctx.moveTo(m.x - s, m.y - s * 0.5); ctx.lineTo(m.x - s * 0.3, m.y - s * 0.5); ctx.lineTo(m.x + s * 0.5, m.y - s * 1.2);
  ctx.lineTo(m.x + s * 0.5, m.y + s * 1.2); ctx.lineTo(m.x - s * 0.3, m.y + s * 0.5); ctx.lineTo(m.x - s, m.y + s * 0.5);
  ctx.fill();
  if (muted) line(m.x - s * 1.4, m.y - s * 1.4, m.x + s * 1.4, m.y + s * 1.4, C.red, 2);
  if (!learned && phase === 'play') {
    text(Rules.count(S.b) ? 'sarı halka çubuğu düzler' : 'parmağını kaydır, bir kancada bırak', PX, y - 66 * U, 14 * U, C.cream);
  }
}

function overCard() {
  var a = Math.max(0, Math.min(1, (overT - 0.55) * 3));
  if (!a) return;
  var e = 1 - Math.pow(1 - a, 3), y = H * 0.4 + (1 - e) * 24;
  ctx.globalAlpha = e * 0.87; ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = e;
  text('devrildi', PX, y - 70 * U, 22 * U, C.red, 700);
  text(String(S.score), PX, y, 76 * U, C.cream, 700);
  text(S.score && S.score >= best ? 'yeni rekor' : 'en iyi ' + best, PX, y + 58 * U, 15 * U, C.mustard);
  text(S.h + ' kez dengeledin', PX, y + 82 * U, 13 * U, C.mute);
  text('yeniden asmak için dokun', PX, y + 150 * U, 15 * U, C.cream);
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(9 * U, 15 * U); mobile('rgba(8,14,20,0.22)'); ctx.restore();
  gauge();
  mobile(null);
  aimGhost();
  for (var i = 0; i < rings.length; i++) {
    var r = rings[i], e = 1 - Math.pow(1 - r.t, 3);
    ctx.globalAlpha = 1 - r.t; ctx.strokeStyle = r.col; ctx.lineWidth = 2.5 * (1 - r.t) + 0.5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + e * 22 * U, 0, 6.2832); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (var j = 0; j < loose.length; j++) {
    var p = loose[j];
    piece(p.x, p.y, p.w, p.mode === 'fly' ? 1 - p.t * 0.7 : 1, p.rot, 1);
  }
  hud();
  if (phase !== 'over') tray(); else overCard();
}

/* ───────── Dokunma ───────── */
function notchAt(x) {
  var best_ = 0, d = 1e9;
  for (var i = 0; i < 6; i++) { var v = Math.abs(x - (PX + NOTCH[i] * SP)); if (v < d) { d = v; best_ = i; } }
  return best_;
}
function local(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function hit(p, q, r) { return Math.abs(p.x - q.x) < r && Math.abs(p.y - q.y) < r; }
function setAim(i) { if (i !== aim) { aim = i; if (i >= 0) wood(note(i, 784), 0, 0.035); } }

cv.addEventListener('pointerdown', function (e) {
  e.preventDefault(); audio();
  if (press) return;
  var p = local(e);
  if (phase === 'over') { if (overT > 0.9) { fresh(); wood(523); } wake(); return; }
  if (hit(p, mutePos(), 30)) { muted = !muted; store.set('aski_mute', muted); wood(660, 0, 0.12); wake(); return; }
  if (hit(p, nextPos(), 36 * U)) { swap(); wake(); return; }
  if (p.y < scoreY() + 90 * U) return;
  press = { id: e.pointerId, y: p.y };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  if (phase === 'play') setAim(notchAt(p.x));
  wake();
});
cv.addEventListener('pointermove', function (e) {
  if (!press || e.pointerId !== press.id || phase !== 'play') return;
  var p = local(e);
  // parmağı aşağı çekmek vazgeçer
  setAim(p.y - press.y > 90 ? -1 : notchAt(p.x));
  wake();
});
function release(e, cancel) {
  if (!press || e.pointerId !== press.id) return;
  press = null; audio();
  if (!cancel && aim >= 0) place(aim);
  aim = -1; wake();
}
cv.addEventListener('pointerup', function (e) { release(e, false); });
cv.addEventListener('pointercancel', function (e) { release(e, true); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { last = 0; wake(); } });

load();
resize();
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
else window.addEventListener('resize', resize);
})();
