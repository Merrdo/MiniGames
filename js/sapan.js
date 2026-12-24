export function createSapan(root, onExit, start, onHome) {

  var TAU = Math.PI * 2, WW = 360, GRAV = 620, BR = 9, STEP = 1 / 240;
  var FONT = 'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif';
  var INK = '#14142B', PAPER = '#FFF6E4';
  // zemin, gölge, hedef renkleri
  var THEMES = [
    ['#2B46D9', '#1F34AC', '#FFC93C', '#FF6B57'],
    ['#0B7F70', '#076156', '#FFD166', '#FF7A8A'],
    ['#C7432F', '#9E3022', '#FFD24A', '#7FE0C3'],
    ['#6236B8', '#4A2791', '#5CE1C6', '#FFB03A'],
    ['#1E2A4A', '#121A31', '#FF5D73', '#59C3FF']
  ];

  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var pegs = [], balls = [], bits = [], rings = [], fuses = [];
  var level = 1, ammo = 6, score = 0, shown = 0, best = load('sapan-best') || 0;
  var soundOn = !!load('sapan-sound'), combo = 0, comboT = 0, shake = 0, clock = 0;
  var state = 'aim', stateT = 0, aim = null, shots = 0, newBest = false, msg = '', msgT = 0;

  /* ---------- Yerleşim ---------- */
  var stage = root, dead = false, paused = false, pops = [], sky = null, tick = 0;
  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  stage.appendChild(cv);
  var W, H, K, OX, OY, WH, dpr;
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    WH = Math.max(640, Math.min(900, H / W * WW));
    K = Math.min(W / WW, H / WH);
    OX = (W - WW * K) / 2; OY = (H - WH * K) / 2;
    sky = null; pauseBtn.style.top = (OY + 74 * K - 22) + 'px'; pauseBtn.style.right = (OX + 14) + 'px';
  }
  function launchY() { return WH - 118; }

  /* ---------- Bölümler ---------- */
  var AMMO = 8;
  function seeded(n) { var a = Math.imul(n, 2654435761) >>> 0; return function () {
    a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function build() {
    var rnd = seeded(level), squeeze = 0.9 + rnd() * 0.1, phase = rnd() * 6, gaps = {};
    ammo = AMMO; score = shown = 0; newBest = false;
    var pts = [], kind = (level - 1) % 5, i, r, c;
    var top = 138, bottom = launchY() - 150, mid = (top + bottom) / 2, hh = bottom - top;
    function add(x, y) {
      x = 180 + (x - 180) * squeeze;
      if (level > 5) { var k = Math.round(Math.abs(x - 180)) + ',' + Math.round(y); if (!(k in gaps)) gaps[k] = rnd() < 0.12; if (gaps[k]) return; }
      if (x < 26 || x > WW - 26 || y < top || y > bottom) return;
      for (var j = 0; j < pts.length; j++) if (Math.hypot(pts[j][0] - x, pts[j][1] - y) < 50) return;
      pts.push([x, y]);
    }
    if (kind === 0) { // petek
      for (r = 0; r < 5; r++) for (c = 0; c < (r & 1 ? 5 : 6); c++) add((r & 1 ? 70 : 42) + c * 55, top + 30 + r * 58);
    } else if (kind === 1) { // halkalar
      add(180, mid);
      for (i = 0; i < 7; i++) add(180 + Math.cos(i / 7 * TAU) * 68, mid + Math.sin(i / 7 * TAU) * 68);
      for (i = 0; i < 16; i++) add(180 + Math.cos(i / 16 * TAU) * 142, mid + Math.sin(i / 16 * TAU) * Math.min(150, hh / 2));
    } else if (kind === 2) { // dalgalar
      for (r = 0; r < 4; r++) for (c = 0; c < 7; c++) add(33 + c * 49, top + 40 + r * 76 + Math.sin(c * 1.05 + r + phase) * 22);
    } else if (kind === 3) { // ok uçları
      for (r = 0; r < 4; r++) for (i = -3; i <= 3; i++) add(180 + i * 50, top + 24 + r * 72 + Math.abs(i) * 25);
    } else { // iki küme
      [[96, top + 90], [264, top + 90], [180, bottom - 80]].forEach(function (o) {
        add(o[0], o[1]);
        for (i = 0; i < 6; i++) add(o[0] + Math.cos(i / 6 * TAU) * 54, o[1] + Math.sin(i / 6 * TAU) * 54);
      });
    }
    pegs = pts.map(function (p) { return { x: p[0], y: p[1], r: 15, type: 'n', hp: 1, col: p[1] < mid ? 2 : 3, pop: 0, cool: 0 }; });
    var order = pegs.slice(), n = 0;
    for (i = order.length - 1; i > 0; i--) { var j = rnd() * (i + 1) | 0, tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    function give(type, count) { for (var j = 0; j < count && n < order.length; j++, n++) { order[n].type = type; if (type === 'h') order[n].hp = 2; } }
    give('b', 3);
    give('s', level > 1 ? 2 : 1);
    if (level > 2) give('h', Math.min(8, level * 2 - 4));
    pegs.forEach(function (p) { p.pop = 1; });
    balls = []; bits = []; rings = []; fuses = []; pops = []; combo = 0;
    msg = 'bölüm ' + level; msgT = 1.4; state = 'aim'; stateT = 0;
    paintTheme();
  }
  function theme() { return THEMES[(level - 1) % THEMES.length]; }
  function paintTheme() {
    var c = theme()[0];
    document.documentElement.style.background = document.body.style.background = stage.style.background = c;
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', c);
  }
  function save() {
    store('sapan-save', state === 'over' ? { l: level, a: AMMO, s: 0, p: [] } : {
      l: level, a: ammo, s: score,
      p: pegs.map(function (p) { return [p.x, p.y, p.type, p.hp, p.col]; })
    });
  }
  function restore() {
    var d = load('sapan-save');
    if (!d || !d.p || d.a <= 0) return false;
    level = d.l; ammo = d.a; score = shown = d.s;
    if (!d.p.length) { build(); save(); return true; }
    pegs = d.p.map(function (p) { return { x: p[0], y: p[1], type: p[2], hp: p[3], col: p[4], r: 15, pop: 1, cool: 0 }; });
    msg = 'bölüm ' + level; msgT = 1.2; paintTheme();
    return true;
  }
  function newGame() { build(); save(); } // aynı bölümü tekrar oyna

  /* ---------- Ses, titreşim ---------- */
  var ac = null;
  function tone(f, dur, vol, type, delay) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), a = ac.createGain();
      o.type = type || 'triangle'; o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(a); a.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function buzz() {} // oyun içi titreşim yok; yalnızca dokunulan düğmelerde

  /* ---------- Fizik ---------- */
  function velocity() { // çekme vektöründen hız
    if (!aim) return null;
    var dx = aim.sx - aim.x, dy = aim.sy - aim.y, len = Math.hypot(dx, dy);
    if (len < 16 || dy > -4) return null;
    var p = Math.min(1, len / 120), sp = 420 + 500 * p;
    return { x: dx / len * sp, y: dy / len * sp, p: p };
  }
  function move(b, dt) {
    b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    var hit = false;
    if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx) * 0.92; hit = true; }
    if (b.x > WW - BR) { b.x = WW - BR; b.vx = -Math.abs(b.vx) * 0.92; hit = true; }
    if (b.y < BR + 112) { b.y = BR + 112; b.vy = Math.abs(b.vy) * 0.8; hit = true; }
    return hit;
  }
  function damage(p) {
    if (p.dead) return;
    p.cool = 0.12;
    if (--p.hp > 0) { p.pop = 0.5; tone(160, 0.09, 0.08, 'square'); return; }
    p.dead = true; if (ro) ro.disconnect();
    combo++; comboT = 1;
    score += 10 * Math.min(combo, 20);
    pops.push({ x: p.x, y: p.y, t: 0, v: 10 * Math.min(combo, 20) });
    var col = p.type === 'b' ? INK : p.type === 's' ? PAPER : theme()[p.col];
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * TAU + Math.random() * 0.5, s = 90 + Math.random() * 150;
      bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, t: 0, c: col, r: 2.5 + Math.random() * 3, a: a });
    }
    rings.push({ x: p.x, y: p.y, t: 0, c: PAPER, to: 32 });
    tone(330 * Math.pow(2, [0, 2, 4, 7, 9][(combo - 1) % 5] / 12 + Math.min(2, Math.floor((combo - 1) / 5))), 0.18, 0.09);
    buzz(7);
    shake = Math.min(7, shake + 1.2);
    if (p.type === 'b') fuses.push({ x: p.x, y: p.y, t: 0.09 });
  }
  function blast(f) {
    rings.push({ x: f.x, y: f.y, t: 0, c: PAPER, to: 82, fill: true });
    shake = 11; buzz(30); tone(70, 0.35, 0.16, 'sine');
    pegs.forEach(function (p) { if (!p.dead && Math.hypot(p.x - f.x, p.y - f.y) < 82) { p.hp = 1; damage(p); } });
  }
  function collide(b) {
    for (var i = 0; i < pegs.length; i++) {
      var p = pegs[i];
      if (p.dead) continue;
      var dx = b.x - p.x, dy = b.y - p.y, min = p.r + BR, d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      if (p.type === 'h') { // sert hedef: seker
        var d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
        b.x = p.x + nx * min; b.y = p.y + ny * min;
        if (vn < 0) { b.vx -= 1.9 * vn * nx; b.vy -= 1.9 * vn * ny; }
        var sp = Math.hypot(b.vx, b.vy);
        if (sp < 240) { b.vx += nx * (240 - sp); b.vy += ny * (240 - sp); }
        b.squash = 1;
        if (p.cool > 0) continue;
        p.hit = true; // son canında da sektirir
      } else { // yumuşak hedef: delip geçer
        b.vx *= 0.965; b.vy *= 0.965;
      }
      var split = p.type === 's';
      damage(p);
      if (split && balls.length < 7) {
        [-0.7, 0.7].forEach(function (a) {
          var c = Math.cos(a), s = Math.sin(a);
          balls.push({ x: b.x, y: b.y, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, trail: [], squash: 1, age: 0 });
        });
        tone(660, 0.12, 0.08); tone(990, 0.16, 0.08, 'triangle', 0.07);
      }
    }
  }
  function catcherX() { return WW / 2 + Math.sin(clock * 1.5) * (WW / 2 - 48); }
  function step(dt) {
    var cy = WH - 46, cx = catcherX();
    for (var i = balls.length - 1; i >= 0; i--) {
      var b = balls[i], prev = b.y;
      b.age += dt;
      if (move(b, dt) && b.age > 0.05) tone(200, 0.05, 0.03, 'sine');
      collide(b);
      if (b.vy > 0 && prev <= cy && b.y > cy && Math.abs(b.x - cx) < 34) {
        ammo++; msg = '+1 top'; msgT = 1.1; rings.push({ x: cx, y: cy, t: 0, c: PAPER, to: 52 });
        tone(523, 0.15, 0.1); tone(784, 0.25, 0.1, 'triangle', 0.08); buzz(25);
        balls.splice(i, 1);
      } else if (b.y > WH + 30 || b.age > 14) balls.splice(i, 1);
    }
  }
  function fire() {
    var v = velocity(); aim = null;
    if (!v || state !== 'aim' || ammo <= 0) return;
    ammo--; shots++; combo = 0; msgT = 0; state = 'fly';
    balls = [{ x: WW / 2, y: launchY(), vx: v.x, vy: v.y, trail: [], squash: 1, age: 0 }];
    tone(150, 0.14, 0.12, 'sine'); buzz(12);
  }
  function endShot() {
    pegs = pegs.filter(function (p) { return !p.dead; });
    if (combo >= 6) { msg = combo >= 14 ? 'inanılmaz!' : combo >= 10 ? 'harika!' : 'güzel!'; msgT = 1.2; }
    if (!pegs.length) {
      state = 'win'; stateT = 0; score += ammo * 250;
      [0, 4, 7, 12].forEach(function (s, i) { tone(392 * Math.pow(2, s / 12), 0.3, 0.1, 'triangle', i * 0.09); });
    } else if (ammo <= 0) {
      state = 'over'; stateT = 0;
    } else state = 'aim';
    if (score > best) { best = score; newBest = true; store('sapan-best', best); }
    if (state !== 'win') save();
    else {
      var st = load('sapan-stars') || {};
      st[level] = Math.max(st[level] || 0, ammo >= 4 ? 3 : ammo >= 2 ? 2 : 1);
      store('sapan-stars', st);
      store('sapan-max', Math.max(load('sapan-max') || 1, level + 1));
      store('sapan-save', { l: level + 1, a: AMMO, s: 0, p: [] });
    }
  }

  /* ---------- Güncelleme ---------- */
  var acc = 0;
  function update(dt) {
    clock += dt; stateT += dt;
    if (state === 'fly') {
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      balls.forEach(function (b) {
        b.trail.push(b.x, b.y); if (b.trail.length > 24) b.trail.splice(0, 2);
        b.squash = Math.max(0, b.squash - dt * 7);
      });
    }
    for (var i = fuses.length - 1; i >= 0; i--) {
      fuses[i].t -= dt;
      if (fuses[i].t <= 0) blast(fuses.splice(i, 1)[0]);
    }
    if (state === 'fly' && !balls.length && !fuses.length) endShot();
        if (state === 'win' && stateT > 1.7) { level++; build(); save(); }
    pegs.forEach(function (p) { p.cool -= dt;
            p.pv = (p.pv || 0) + ((1 - p.pop) * 320 - (p.pv || 0) * 17) * dt; p.pop = Math.max(0, p.pop + p.pv * dt); });
    bits.forEach(function (q) { q.t += dt; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; });
    bits = bits.filter(function (q) { return q.t < 0.6; });
    rings.forEach(function (q) { q.t += dt; });
    rings = rings.filter(function (q) { return q.t < 0.35; });
    shake = Math.max(0, shake - dt * 30);
    pops.forEach(function (q) { q.t += dt; }); pops = pops.filter(function (q) { return q.t < 0.7; });
    comboT = Math.max(0, comboT - dt * 4);
    msgT = Math.max(0, msgT - dt);
    shown += (score - shown) * Math.min(1, dt * 12);
    if (score - shown < 1) shown = score;
  }

  /* ---------- Çizim ---------- */
  function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function text(s, x, y, size, color, align, weight) {
    g.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    g.fillStyle = color; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  function drawPeg(p) {
    var t = theme(), r = p.r * p.pop;
    disc(p.x + 3, p.y + 5, r, t[1]);
    if (p.type === 'b') { // bomba
      disc(p.x, p.y, r, INK);
      disc(p.x, p.y, r * (0.34 + 0.08 * Math.sin(clock * 6)), t[2]);
    } else if (p.type === 's') { // üçe bölen
      disc(p.x, p.y, r, PAPER);
      for (var i = 0; i < 3; i++) { var a = i / 3 * TAU + clock * 1.6; disc(p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a) * r * 0.45, r * 0.22, INK); }
    } else if (p.type === 'h') {
      disc(p.x, p.y, r + 2, INK); disc(p.x, p.y, r - 1, PAPER); disc(p.x, p.y, r - 5, '#8D93AD');
      g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
      if (p.hp > 1) { g.moveTo(p.x - 4, p.y - 4); g.lineTo(p.x + 4, p.y + 4); g.moveTo(p.x + 4, p.y - 4); g.lineTo(p.x - 4, p.y + 4); }
      else { g.moveTo(p.x - 2, p.y - r + 2); g.lineTo(p.x + 3, p.y - 3); g.lineTo(p.x - 3, p.y + 3); g.lineTo(p.x + 2, p.y + r - 2); } // çatlak
      g.stroke();
    } else {
      disc(p.x, p.y, r, t[p.col]);
    }
  }
  function draw() {
    var t = theme(), i;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = t[0]; g.fillRect(0, 0, W, H);
    var sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    g.setTransform(dpr * K, 0, 0, dpr * K, dpr * (OX + sx * K), dpr * (OY + sy * K));
    if (OX > 1) { g.fillStyle = t[1]; g.fillRect(-6, 0, 6, WH); g.fillRect(WW, 0, 6, WH); }

    pegs.forEach(function (p) { if (!p.dead) drawPeg(p); });
    rings.forEach(function (q) {
      var k = q.t / 0.35, r = 10 + (q.to - 10) * (1 - Math.pow(1 - k, 3));
      g.globalAlpha = 1 - k;
      if (q.fill) disc(q.x, q.y, r, q.c);
      else { g.strokeStyle = q.c; g.lineWidth = 4 * (1 - k); g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke(); }
      g.globalAlpha = 1;
    });
    bits.forEach(function (q) { disc(q.x, q.y, q.r * (1 - q.t / 0.6), q.c); });
    pops.forEach(function (q) { g.globalAlpha = 1 - q.t / 0.7; text('+' + q.v, q.x, q.y - 14 - q.t * 46, 15, PAPER); });
    g.globalAlpha = 1;

    /* yakalayıcı */
    var cx = catcherX(), cy = WH - 46;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 9;
    g.strokeStyle = PAPER; g.beginPath(); g.moveTo(cx - 34, cy - 3); g.quadraticCurveTo(cx, cy + 30, cx + 34, cy - 3); g.stroke();

    /* toplar */
    balls.forEach(function (b) {
      g.strokeStyle = PAPER;
      for (var j = 2; j < b.trail.length; j += 2) {
        var k = j / b.trail.length;
        g.globalAlpha = k * 0.5; g.lineWidth = BR * 1.6 * k;
        g.beginPath(); g.moveTo(b.trail[j - 2], b.trail[j - 1]); g.lineTo(b.trail[j], b.trail[j + 1]); g.stroke();
      }
      g.globalAlpha = 1;
      g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx));
      var s = Math.min(0.28, Math.hypot(b.vx, b.vy) / 3200) - b.squash * 0.3;
      g.scale(1 + s, 1 - s); disc(0, 0, BR, PAPER); g.restore();
    });

    /* sapan */
    var ly = launchY(), v = velocity(), px = WW / 2, py = ly;
    if (state !== 'aim') fork(ly);
    if (state === 'aim') {
      if (aim && v) { px -= v.x / Math.hypot(v.x, v.y) * v.p * 34; py -= v.y / Math.hypot(v.x, v.y) * v.p * 34; }
      fork(ly);
      g.strokeStyle = '#FF6B57'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(WW / 2 - 31, ly - 2); g.lineTo(px, py + 5); g.lineTo(WW / 2 + 31, ly - 2); g.stroke();
      disc(px, py + 5, 8, INK); disc(px, py, BR + 2, PAPER);
      disc(WW / 2 - 31, ly - 2, 5, INK); disc(WW / 2 + 31, ly - 2, 5, INK);
      if (v) { // yol tahmini
        var b = { x: WW / 2, y: ly, vx: v.x, vy: v.y }, n = 0;
        for (i = 1; i <= 170 && n < 14; i++) {
          move(b, STEP);
          if (pegs.some(function (p) { return Math.hypot(p.x - b.x, p.y - b.y) < p.r + BR; })) { disc(b.x, b.y, 6, PAPER); break; }
          if (i % 12 === 0) { g.globalAlpha = 1 - n / 16; disc(b.x, b.y, 3.6, PAPER); g.globalAlpha = 1; n++; }
        }
      } else if (shots === 0 && !aim) { // ilk açılışta el hareketi
        var k = (clock % 1.8) / 1.8, e = k < 0.7 ? Math.pow(k / 0.7, 0.7) : 1;
        g.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
        g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.arc(px, ly + e * 62, 17, 0, TAU); g.stroke();
        g.globalAlpha = 1;
        text('geri çek, bırak', WW / 2, ly - 46, 17, PAPER);
      }
    }

    /* üst bilgi */
    var hy = 74;
    g.fillStyle = INK; round(WW / 2 - 56, hy - 30, 112, 58, 20); g.fill();
    g.fillStyle = PAPER; round(WW / 2 - 56, hy - 35, 112, 58, 20); g.fill();
    text('BÖLÜM', WW / 2, hy - 20, 10, INK);
    text(String(level), WW / 2, hy + 4, 30, INK);
    text(String(Math.round(shown)), 20, hy - 9, 22, PAPER, 'left');
    text(pegs.filter(function (p) { return !p.dead; }).length + ' hedef', 20, hy + 13, 12, PAPER, 'left', 600);
    for (i = 0; i < Math.min(ammo, 12); i++) disc(20 + i * 15, launchY() + 30, 5.5, PAPER);

    if (state === 'fly' && combo > 1) text('x' + Math.min(combo, 20), WW / 2, launchY() - 40, 30 + comboT * 12, PAPER);
    else if (msgT > 0 && (shots > 0 || state !== 'aim') && state !== 'over' && state !== 'win') {
      g.globalAlpha = Math.min(1, msgT * 3); text(msg, WW / 2, launchY() - 70, 26, PAPER); g.globalAlpha = 1;
    }

    if (state === 'win' || state === 'over') {
      var o = 1 - Math.pow(1 - Math.min(1, stateT / 0.45), 3), y = WH * 0.46;
      g.save(); g.translate(WW / 2, y); g.scale(o, o);
      g.fillStyle = t[1]; round(-134, -88, 268, 196, 30); g.fill();
      g.fillStyle = PAPER; round(-140, -98, 268, 196, 30); g.fill();
      if (state === 'win') {
        text('temizlendi!', -6, -38, 30, INK);
        text('kalan top bonusu +' + ammo * 250, -6, 6, 15, INK, 'center', 600);
        text('sıradaki bölüm geliyor', -6, 48, 14, INK, 'center', 600);
      } else {
        text(String(score), -6, -44, 48, INK);
        text(newBest ? 'yeni rekor!' : 'en iyi ' + best, -6, 0, 16, INK);
        text('bölüm ' + level, -6, 26, 14, INK, 'center', 600);
        text('tekrar için dokun', -6, 66, 14, t[0]);
      }
      g.restore();
    }
  }
  function fork(y) {
    function path(dy, c, w) {
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
      g.moveTo(WW / 2 - 31, y - 4 + dy); g.bezierCurveTo(WW / 2 - 32, y + 34 + dy, WW / 2 + 32, y + 34 + dy, WW / 2 + 31, y - 4 + dy);
      g.moveTo(WW / 2, y + 25 + dy); g.lineTo(WW / 2, y + 50 + dy); g.stroke();
    }
    path(5, INK, 12); path(0, '#D99A5B', 11);
    g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath();
    for (var k = 0; k < 3; k++) { g.moveTo(WW / 2 - 6, y + 35 + k * 6); g.lineTo(WW / 2 + 6, y + 32 + k * 6); }
    g.stroke();
  }
  function round(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  /* ---------- Dokunma ---------- */
  function pos(e) { return { x: (e.offsetX - OX) / K, y: (e.offsetY - OY) / K }; }
  var pid = null;
  cv.addEventListener('pointerdown', function (e) {
    var p = pos(e);
    if (paused) return;
    if (state === 'over') { if (stateT > 0.8) newGame(); return; }
    if (state !== 'aim' || pid !== null) return;
    pid = e.pointerId;
    try { cv.setPointerCapture(pid); } catch (err) {}
    msgT = 0; aim = { sx: p.x, sy: p.y, x: p.x, y: p.y };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid || !aim) return;
    var p = pos(e); aim.x = p.x; aim.y = p.y;
    var v = velocity(), n = v ? Math.ceil(v.p * 5) : 0;
    if (n !== tick) { if (n > tick) { tone(180 + n * 45, 0.04, 0.04); buzz(n === 5 ? 14 : 4); } tick = n; }
  });
  cv.addEventListener('pointerup', function (e) { if (e.pointerId === pid) { pid = null; fire(); } });
  ['touchstart', 'touchmove', 'touchend'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  cv.addEventListener('pointercancel', function (e) { if (e.pointerId === pid) { pid = null; aim = null; } });


  var pauseBtn = document.createElement('label'), menu = document.createElement('div');
  pauseBtn.className = 'pause'; pauseBtn.setAttribute('aria-label', 'Duraklat');
  menu.className = 'menu';
  var hx = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
  pauseBtn.innerHTML = hx;
  menu.innerHTML = '<div><h2>Duraklatıldı</h2><label data-a="go"><span>Devam et</span>' + hx + '</label><label data-a="snd" class="snd" aria-label="Ses"><svg viewBox="0 0 32 32"><path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor"/><path class="w1" d="M21 12q3 4 0 8"/><path class="w2" d="M24.5 8.5q6 7.5 0 15"/><path class="x" d="M5 5l22 22"/></svg>' + hx + '</label><label data-a="exit"><span>Bölümler</span>' + hx + '</label><label data-a="home"><span>Ana menü</span>' + hx + '</label></div>';
  var retry = document.createElement('label');
  retry.className = 'retry'; retry.innerHTML = hx;
  retry.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return;
    setTimeout(function () { if (!dead && state === 'over') newGame(); }, 50);
  };
  root.appendChild(retry); root.appendChild(pauseBtn); root.appendChild(menu);
  var snd = menu.querySelector('.snd');
  function setPause(v) { paused = v; aim = null; pid = null; snd.classList.toggle('off', !soundOn); menu.classList.toggle('on', v); }
  pauseBtn.onclick = function () { setPause(true); };
  menu.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return; // anahtarın ikinci tıklaması
    var a = e.target.getAttribute('data-a'); if (!a) return;
    setTimeout(function () { // önce titreşim çalsın
      if (dead) return;
    if (a === 'snd') { soundOn = !soundOn; store('sapan-sound', soundOn); setPause(true); tone(523, 0.15, 0.1); return; }
    if (a === 'exit') { onExit(); return; }
    if (a === 'home') { onHome(); return; }
    setPause(false);
    }, 50);
  };
  function onHide() { if (document.hidden) setPause(true); }
  document.addEventListener('visibilitychange', onHide);
  var last = 0;
  function frame(now) {
    if (dead) return;
    var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
    if (!paused) update(dt);
    retry.style.display = state === 'over' && stateT > 0.8 && !paused ? 'block' : 'none';
    draw();
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', layout);
  
  layout();
  var had = restore();
  if (!had) level = start || load('sapan-max') || 1; else if (start && start !== level) { level = start; had = false; }
  if (!had) newGame();
  store('sapan-max', Math.max(load('sapan-max') || 1, level));
  requestAnimationFrame(frame);

  draw();
  var ro = window.ResizeObserver ? new ResizeObserver(layout) : null;
  if (ro) ro.observe(stage);
  return { destroy: function () {
    dead = true;
    if (state === "win") { level++; build(); save(); }
    window.removeEventListener('resize', layout);
    document.removeEventListener('visibilitychange', onHide);
    if (ac) ac.close();
    root.innerHTML = '';
  } };
}
