// Köstebek boss'u: 4x4 delik. Oyundaki boss arayüzüyle aynı kalıp: update, scenery, draw, intro, collide, hits, busy.
export var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
var GOLD = '#FFC93C', CORAL = '#FF6B57';
var FUR = '#8B5B52', FUR_D = '#6A4140', FUR_L = '#A87467', BELLY = '#E9C3A0', PINK = '#FF8C94', PINK_D = '#D9606E', CLAW = '#FFF1D6';
var SOIL = '#8A5533', SOIL_D = '#5E3626', SOIL_L = '#B0764A', HOLE = '#2A1620';

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, k) { return a + (b - a) * k; }
function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
function back(k) { k = clamp(k, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; }
function rand(a, b) { return a + Math.random() * (b - a); }
function disc(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function oval(g, x, y, rx, ry, c, line, rot) {
  g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
  g.fillStyle = c; g.fill();
}
function shape(g, pts, fill, line) { // [x,y] köşe, [cx,cy,x,y] eğri, [c1x,c1y,c2x,c2y,x,y]
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) {
    var p = pts[i];
    if (p.length === 6) g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    else if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]);
  }
  g.closePath();
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function stroke(g, c, w, fn) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); fn(); g.stroke(); }

// h: { tone, shake, spark, ring, score } efektler · WH: sahne yüksekliği · launchY: sapanın hizası
export function createMole(WH, launchY, h, opt) {
  var goal = (opt && opt.goal) || 6;
  var time = 0, clock = 0, stop = 0, nextPop = 0.4, hitCount = (opt && opt.hits) || 0, over = false;
  var top = 248, bottom = launchY - 112, gap = (bottom - top) / 3;
  var holes = [], parts = [], stars = [], hats = [], eyesOn = { x: 180, y: launchY };
  for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
    var s = 0.86 + r * 0.055;
    holes.push({ r: r, c: c, s: s, x: 180 + (c - 1.5) * 84 * (0.93 + r * 0.033), y: top + r * gap, open: 0, ov: 0, m: null, shake: 0, cool: rand(0, 1) });
  }
  // açılış sırası: kazıcı satır satır kıvrılarak ilerler
  var trail = [];
  for (r = 0; r < 4; r++) for (c = 0; c < 4; c++) trail.push(holes[r * 4 + (r % 2 ? 3 - c : c)]);
  var DIG0 = 0.35, DIGS = 0.11, TITLE = 2.25, PEEK = 3.5, START = 4.7, played = 0;

  function makeMole(hat) {
    return { hat: hat, t: 0, state: 'warn', up: 0, v: 0, stay: rand(1.7, 2.5), blink: rand(1, 3), hit: 0, look: 0, lookY: 0, scare: 0, sq: 0, sv: 0, seed: rand(0, 9), taunt: Math.random() < 0.6 };
  }
  var HATS = ['baret', 'bandana', 'gozluk', 'sapka', 'yok'];
  function spawn(hole, stay, warn) {
    var m = makeMole(HATS[Math.random() * HATS.length | 0]); if (stay) m.stay = stay; if (warn != null) m.warn = warn; hole.m = m; return m;
  }

  /* ---------- parçacıklar ---------- */
  function dirt(x, y, n, power, wide) {
    for (var i = 0; i < n; i++) parts.push({ k: 'dirt', x: x + rand(-wide, wide), y: y + rand(-3, 4), vx: rand(-1, 1) * power * 0.6, vy: -rand(0.4, 1.2) * power, floor: y + rand(4, 16), r: rand(2, 4.6), a: rand(0, TAU), va: rand(-9, 9), t: 0, life: rand(0.5, 0.95), c: [SOIL, SOIL_D, SOIL_L][i % 3] });
  }
  function dust(x, y, n, wide) {
    for (var i = 0; i < n; i++) parts.push({ k: 'dust', x: x + rand(-wide, wide), y: y + rand(-2, 6), vx: rand(-34, 34), vy: rand(-26, -6), r: rand(5, 11), t: 0, life: rand(0.4, 0.75) });
  }
  function word(s, x, y, size, color) { parts.push({ k: 'word', s: s, x: x, y: y, size: size, c: color, t: 0, life: 0.8, a: rand(-0.14, 0.14) }); }

  /* ---------- güncelleme ---------- */
  function update(dt, balls) {
    clock += dt;
    if (stop > 0) { stop -= dt; return; } // vuruş anında kısa donma
    time += dt;
    var was = played; played = time;
    function at(t) { return was < t && time >= t; }
    trail.forEach(function (o, i) {
      var t = DIG0 + i * DIGS;
      if (at(t)) { o.open = 0.02; o.ov = 9; dirt(o.x, o.y, 9, 190, 18 * o.s); dust(o.x, o.y, 3, 20); if (!(i % 2)) { h.tone(75, 0.18, 0.08, 'sine'); h.shake(3); } }
    });
    if (at(TITLE)) { h.shake(13); h.tone(52, 0.5, 0.2, 'sine'); for (var i = -2; i <= 2; i++) { dirt(180 + i * 52, titleY() + 34, 10, 290, 22); dust(180 + i * 52, titleY() + 36, 3, 24); } }
    if (at(PEEK)) { [1, 6, 8, 11, 14].forEach(function (n, i) { spawn(holes[n], 0.75, i * 0.07).taunt = true; }); }
    var alive = 0;
    holes.forEach(function (o) {
      o.ov += ((o.open > 0 ? 1 : 0) - o.open) * 260 * dt - o.ov * 16 * dt; if (o.open > 0) o.open += o.ov * dt;
      o.cool -= dt; o.shake = Math.max(0, o.shake - dt * 4);
      var m = o.m; if (!m) return;
      alive++; m.t += dt; m.blink -= dt; if (m.blink < -0.13) m.blink = rand(1.4, 3.6);
      m.sv += (-m.sq * 420 - m.sv * 15) * dt; m.sq += m.sv * dt;
      var want = 0;
      if (m.state === 'warn') { // toprak titrer: oyuncuya nişan alma payı
        var w = m.warn != null ? m.warn : 0.55;
        o.shake = 1; if (Math.random() < dt * 16) dirt(o.x, o.y - 2, 1, 110, 22 * o.s);
        if (m.t >= w) { m.state = 'up'; m.t = 0; m.sv = 5; dirt(o.x, o.y, 10, 200, 20 * o.s); h.tone(200, 0.14, 0.07, 'sine'); }
      }
      if (m.state === 'up') { want = 1; if (m.t > m.stay) { m.state = m.taunt ? 'taunt' : 'duck'; m.t = 0; if (m.taunt) h.tone(990, 0.1, 0.03, 'triangle'); } }
      if (m.state === 'taunt') { want = 1; if (m.t > 0.55) { m.state = 'duck'; m.t = 0; } }
      if (m.state === 'duck') { // önce hafif uzanır, sonra kaçar
        want = m.t < 0.1 ? 1.12 : 0;
        if (m.t > 0.1 && !m.dusted && m.up < 0.35) { m.dusted = true; dust(o.x, o.y, 4, 18 * o.s); }
        if (m.t > 0.45) { o.m = null; o.cool = 0.7; return; }
      }
      if (m.state === 'bonk') { // yamulur, sersemler, sonra süzülerek iner
        want = m.t < 0.85 ? 0.72 : 0;
        if (m.t > 1.35) { o.m = null; o.cool = 0.9; return; }
      }
      if (m.state !== 'warn') {
        m.v += ((want - m.up) * (want ? 300 : 220) - m.v * (m.state === 'bonk' ? 14 : 21)) * dt; m.up = clamp(m.up + m.v * dt, 0, 1.25);
      }
      // en yakın topu izler; çok yaklaşırsa irkilir
      var best = null, near = 1e9;
      (balls || []).forEach(function (b) { var d = Math.hypot(b.x - o.x, b.y - o.y); if (d < near) { near = d; best = b; } });
      var tx = best || eyesOn, lx = clamp((tx.x - o.x) / 90, -1, 1), ly = clamp((tx.y - (o.y - 34)) / 140, -1, 1);
      if (!best && m.state === 'up') { lx = Math.sin(clock * 1.7 + m.seed) * 0.8; ly = 0.2; }
      m.look = lerp(m.look, lx, Math.min(1, dt * 9)); m.lookY = lerp(m.lookY, ly, Math.min(1, dt * 9));
      m.scare = lerp(m.scare, best && near < 105 && m.state !== 'bonk' ? 1 : 0, Math.min(1, dt * 14));
    });
    // yeni köstebek: aynı anda en çok 2, ısındıkça 3
    if (time > START && !over && (nextPop -= dt) <= 0) {
      var max = hitCount >= 3 ? 3 : 2, free = holes.filter(function (o) { return !o.m && o.cool <= 0; });
      if (alive < max && free.length) spawn(free[Math.random() * free.length | 0]);
      nextPop = rand(0.45, 0.95);
    }
    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
      if (p.k === 'dirt') { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.vy > 0 && p.y > p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; p.va *= 0.5; } }
      else if (p.k === 'dust') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.1, dt); }
    }
    for (i = hats.length - 1; i >= 0; i--) { var q = hats[i]; q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; if (q.y > WH + 60) hats.splice(i, 1); }
    for (i = stars.length - 1; i >= 0; i--) { stars[i].t += dt; if (stars[i].t > 0.3) stars.splice(i, 1); }
  }

  /* ---------- çarpışma ---------- */
  function circles(o) { // köstebeğin yerin üstünde kalan kısmı
    var m = o.m; if (!m || m.state === 'warn' || m.state === 'bonk' || m.up < 0.45) return [];
    var y = o.y - m.up * 52 * o.s;
    return [{ x: o.x, y: y + 4 * o.s, r: 23 * o.s }, { x: o.x, y: Math.min(o.y - 8, y + 28 * o.s), r: 22 * o.s }];
  }
  function collide(b) {
    var br = 9;
    for (var i = holes.length - 1; i >= 0; i--) {
      var o = holes[i], list = circles(o);
      for (var j = 0; j < list.length; j++) {
        var c = list[j], dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 1;
        if (d >= c.r + br) continue;
        var nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
        b.x = c.x + nx * (c.r + br); b.y = c.y + ny * (c.r + br);
        if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; }
        b.squash = 1; bonk(o, b); return;
      }
    }
  }
  function bonk(o, b) {
    var m = o.m, top = o.y - m.up * 52 * o.s;
    m.state = 'bonk'; m.t = 0; m.v = -5; m.sv = -11; m.hit = 1; hitCount++; b.combo = (b.combo || 0) + 1;
    stop = 0.075;
    stars.push({ x: o.x, y: top - 6, t: 0, a: rand(0, TAU) });
    if (m.hat !== 'yok') { hats.push({ k: m.hat, x: o.x, y: top - 18 * o.s, s: o.s, vx: clamp(b.vx * 0.22, -150, 150) + rand(-30, 30), vy: -rand(250, 320), a: 0, va: rand(-11, 11), t: 0 }); m.hat = 'yok'; }
    dirt(o.x, o.y, 12, 220, 22 * o.s);
    h.ring(o.x, top, PAPER, 58); h.spark(o.x, top, GOLD, 9); h.shake(7);
    h.tone(150, 0.16, 0.14, 'square'); h.tone(523, 0.15, 0.1); if (b.combo > 1) h.tone(784, 0.25, 0.1, 'triangle', 0.08);
    h.score(100 * b.combo, o.x, top - 8);
    word(b.combo > 2 ? 'MÜTHİŞ!' : b.combo > 1 ? 'ÇİFTE!' : 'TOK!', o.x, top - 36 * o.s, b.combo > 1 ? 24 : 19, b.combo > 1 ? GOLD : PAPER);
  }

  /* ---------- köstebek çizimi (0,0 = deliğin ortası) ---------- */
  function eye(g, x, y, m, shut) {
    if (m.state === 'bonk') { // sarmal göz
      disc(g, x, y, 7, PAPER); stroke(g, INK, 1.7, function () { for (var i = 0; i < 26; i++) { var a = i * 0.55 + clock * 12 * (x < 0 ? 1 : -1), rr = i * 0.24; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } });
      return;
    }
    if (shut) { stroke(g, INK, 2.4, function () { g.moveTo(x - 4.5, y); g.quadraticCurveTo(x, y + 3.5, x + 4.5, y); }); return; }
    var big = m.scare, rx = 5 + big * 1.8, ry = 6 + big * 2.4;
    oval(g, x, y, rx, ry, PAPER, 2);
    var px = x + m.look * 2, py = y + m.lookY * 2.4 + 0.6;
    disc(g, px, py, 3.3 - big * 1.1, INK); disc(g, px - 1, py - 1.2, 1.1, PAPER);
  }
  function hatShape(g, k) { // 0,0 = kafanın tepesi
    if (k === 'baret') {
      shape(g, [[-22, 6], [-21, -17, 0, -17], [21, -17, 22, 6]], GOLD, 3);
      shape(g, [[-9, -13], [-4, -17, 1, -15.5], [-5, -11, -9, -13]], '#FFE39A');
      shape(g, [[-26, 5], [0, -1, 26, 5], [27, 10], [0, 4, -27, 10]], '#F2A900', 3);
      oval(g, 0, -6, 7, 7, '#C3CCEA', 2.5); disc(g, 0, -6, 4, '#FFF3B0'); disc(g, -1.5, -7.5, 1.3, PAPER);
      var a = 0.18 + Math.sin(clock * 6) * 0.05; g.fillStyle = 'rgba(255,243,176,' + a + ')'; g.beginPath(); g.arc(0, -6, 12, 0, TAU); g.fill();
    } else if (k === 'bandana') {
      var f = Math.sin(clock * 7) * 3;
      shape(g, [[18, 3], [32, -3 + f, 36, 6 + f], [28, 6, 20, 9]], '#C9352B', 2.5);
      shape(g, [[18, 6], [29, 11, 29, 19 - f], [21, 15, 17, 10]], '#C9352B', 2.5);
      shape(g, [[-23, 9], [-20, -11, 0, -11], [20, -11, 23, 9], [0, -1, -23, 9]], CORAL, 3);
      [[-11, -2], [0, -6], [11, -2]].forEach(function (p) { disc(g, p[0], p[1], 1.8, PAPER); });
    } else if (k === 'sapka') {
      oval(g, 0, 4, 31, 8, '#E8B75B', 3);
      shape(g, [[-17, 3], [-15, -17, 0, -15], [15, -17, 17, 3], [0, 8, -17, 3]], '#F4CC74', 3);
      shape(g, [[-16.5, -3], [0, 2, 16.5, -3], [17, 3], [0, 8, -17, 3]], '#3E8E5A');
      stroke(g, '#C8953F', 1.3, function () { g.moveTo(-8, -13); g.lineTo(-10, -5); g.moveTo(3, -13); g.lineTo(3, -4); g.moveTo(-26, 5); g.lineTo(-19, 7); g.moveTo(20, 7); g.lineTo(27, 5); });
    }
  }
  function mole(g, m) { // baş tepesi y≈-30, gövde aşağı doğru delikte kaybolur
    var breathe = Math.sin(clock * 4.2 + m.seed) * 0.018;
    var sq = clamp(m.sq * 0.11 + (m.state === 'bonk' ? Math.max(0, 0.22 - m.t * 0.4) : 0) - clamp(m.v * 0.022, -0.14, 0.14) + breathe, -0.22, 0.34);
    g.save(); g.translate(0, 34); g.scale(1 + sq * 0.7, 1 - sq); g.translate(0, -34);
    var wob = m.state === 'bonk' ? Math.sin(m.t * 17) * 0.13 * Math.max(0, 1 - m.t) : m.state === 'taunt' ? Math.sin(m.t * 24) * 0.09 : Math.sin(clock * 2 + m.seed) * 0.025 + m.look * 0.04;
    g.rotate(wob);
    var shut = m.blink < 0 && m.scare < 0.3;
    // kulaklar
    [-1, 1].forEach(function (s) { var tw = Math.sin(clock * 3 + m.seed + s) > 0.93 ? 2 : 0; oval(g, s * 22, -18 - tw, 7.5, 8, FUR_D, 3); oval(g, s * 22, -17 - tw, 3.5, 4, PINK_D); });
    // gövde
    var body = [[0, -31], [18, -31, 26, -17, 25, 1], [31, 16, 31, 36, 29, 66], [-29, 66], [-31, 36, -31, 16, -25, 1], [-26, -17, -18, -31, 0, -31]];
    shape(g, body, FUR, 3.5);
    g.save(); g.beginPath(); g.moveTo(0, -31); g.bezierCurveTo(18, -31, 26, -17, 25, 1); g.bezierCurveTo(31, 16, 31, 36, 29, 66); g.lineTo(-29, 66); g.bezierCurveTo(-31, 36, -31, 16, -25, 1); g.bezierCurveTo(-26, -17, -18, -31, 0, -31); g.clip();
    shape(g, [[13, -34], [24, -8, 17, 16], [25, 34, 18, 70], [40, 70], [40, -34]], FUR_D);
    oval(g, -13, -20, 7, 4.5, FUR_L, 0, -0.7);
    oval(g, 0, 40, 19, 25, BELLY);
    g.restore();
    stroke(g, FUR_D, 2, function () { g.moveTo(-4, -30); g.lineTo(-6, -37); g.moveTo(1, -31); g.lineTo(3, -39); g.moveTo(6, -30); g.lineTo(10, -35); }); // perçem
    // yüz
    var fx = m.look * 2.6, fy = m.lookY * 1.6;
    g.save(); g.translate(fx, fy);
    eye(g, -10.5, -12, m, shut); eye(g, 10.5, -12, m, shut);
    if (m.state !== 'bonk') { // kaşlar duyguyu verir
      var lift = m.scare * 5, tilt = m.state === 'taunt' ? 3 : m.scare > 0.4 ? -2.5 : 1.2;
      stroke(g, INK, 3, function () { g.moveTo(-16, -21 - lift - tilt * 0.4); g.lineTo(-6, -20 - lift + tilt); g.moveTo(16, -21 - lift - tilt * 0.4); g.lineTo(6, -20 - lift + tilt); });
    }
    oval(g, 0, 5, 16, 11.5, BELLY, 0);
    var sniff = Math.max(0, Math.sin(clock * 9 + m.seed)) * (Math.sin(clock * 1.3 + m.seed) > 0.4 ? 1.2 : 0);
    // ağız
    if (m.state === 'taunt') {
      shape(g, [[-8, 8], [0, 12, 8, 8], [6, 19, 0, 19], [-6, 19, -8, 8]], '#4A1524', 2.2);
      shape(g, [[-4.5, 14], [-5, 24, 0, 24.5], [5, 24, 4.500, 14]], PINK, 2); stroke(g, PINK_D, 1.4, function () { g.moveTo(0, 15); g.lineTo(0, 21); });
    } else if (m.scare > 0.45 || m.state === 'bonk') oval(g, 0, 13, 4.5, 5.5, '#4A1524', 2.2);
    else {
      shape(g, [[-5.5, 9], [-5.5, 17], [-0.4, 17], [-0.4, 9]], PAPER, 1.8); shape(g, [[0.4, 9], [0.4, 17], [5.5, 17], [5.5, 9]], PAPER, 1.8);
      stroke(g, INK, 2, function () { g.moveTo(-9, 8); g.quadraticCurveTo(-4, 12, 0, 8.500); g.quadraticCurveTo(4, 12, 9, 8); });
    }
    oval(g, 0, 1 - sniff, 7.5, 5.8, PINK, 2.5); oval(g, -2.2, -1 - sniff, 2.4, 1.6, '#FFC0C4'); disc(g, -2.4, 3.2 - sniff, 1, PINK_D); disc(g, 2.4, 3.2 - sniff, 1, PINK_D);
    stroke(g, 'rgba(255,246,228,.85)', 1.300, function () {
      [-1, 1].forEach(function (s) { var k = Math.sin(clock * 9 + m.seed) * sniff; g.moveTo(s * 11, 3); g.quadraticCurveTo(s * 22, 0, s * 33, -2 + k); g.moveTo(s * 11, 7); g.quadraticCurveTo(s * 22, 8, s * 32, 10 + k); });
    });
    if (m.hat === 'gozluk') {
      stroke(g, INK, 2.4, function () { g.arc(-10.500, -12, 9, 0, TAU); g.moveTo(19.500, -12); g.arc(10.500, -12, 9, 0, TAU); g.moveTo(-2, -13); g.quadraticCurveTo(0, -16, 2, -13); });
      stroke(g, 'rgba(255,255,255,.7)', 2, function () { g.arc(-10.500, -12, 6, 3.500, 4.600); g.moveTo(5.500, -15.500); g.arc(10.500, -12, 6, 3.500, 4.600); });
    }
    g.restore();
    if (m.hat !== 'gozluk' && m.hat !== 'yok') { g.save(); g.translate(fx * 0.5, -27); g.rotate(m.hat === 'sapka' ? -0.1 : 0.04); hatShape(g, m.hat); g.restore(); }
    g.restore();
  }
  function paws(g, o, m) { // deliğin ön dudağına tutunan pençeler
    var k = smooth((m.up - 0.55) / 0.35); if (!k) return;
    [-1, 1].forEach(function (s) {
      var wave = m.state === 'taunt' && s > 0, x = s * 27, y = 1;
      if (m.state === 'bonk') { x = s * 31; y = 3; }
      if (wave) { x = 33; y = -24 + Math.sin(m.t * 22) * 4; }
      g.save(); g.translate(x, y + (1 - k) * 12); g.scale(k, k); g.rotate(wave ? 0.4 + Math.sin(m.t * 22) * 0.35 : s * 0.22);
      oval(g, 0, 0, 10, 7.5, PINK, 3);
      [-6, 0, 6].forEach(function (d) { shape(g, [[d - 2.6, 3], [d, 11.500], [d + 2.6, 3]], CLAW, 1.700); });
      oval(g, 0, -1.500, 8, 4.500, '#FFA9AE');
      g.restore();
    });
  }

  /* ---------- delik: arka kenar, köstebek, ön dudak ---------- */
  function holeDraw(g, o) {
    if (o.open <= 0) return;
    var m = o.m, sh = o.shake ? Math.sin(clock * 70 + o.x) * 2.200 : 0;
    g.save(); g.translate(o.x + sh, o.y); g.scale(o.s * o.open, o.s * o.open);
    oval(g, 0, 4, 44, 19, 'rgba(20,20,43,.22)');
    oval(g, 0, 0, 40, 17, SOIL_L, 3); oval(g, 0, 1, 32, 12.500, HOLE); oval(g, 0, 4, 27, 8, '#1C0E18');
    if (m && m.state !== 'warn' && m.up > 0.02) {
      g.save(); g.beginPath(); g.moveTo(-44, 1); g.lineTo(-44, -120); g.lineTo(44, -120); g.lineTo(44, 1); g.lineTo(32, 1); g.ellipse(0, 1, 32, 12.500, 0, 0, Math.PI); g.closePath(); g.clip();
      g.translate(0, 40 - m.up * 66); mole(g, m); g.restore();
    }
    // ön dudak: toprak yığını
    g.beginPath(); g.ellipse(0, 1, 32, 12.500, 0, Math.PI, 0, true); g.lineTo(40, 1);
    g.bezierCurveTo(44, 16, 24, 24, 0, 23); g.bezierCurveTo(-24, 24, -44, 16, -40, 1); g.closePath();
    g.fillStyle = SOIL; g.lineWidth = 3; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.fill();
    stroke(g, SOIL_L, 3, function () { g.ellipse(0, 1.500, 35, 14.500, 0, 0.45, Math.PI - 0.45); });
    [[-28, 13, 4], [-9, 19, 3], [13, 18, 4.500], [31, 11, 3]].forEach(function (p, i) { disc(g, p[0], p[1], p[2], i % 2 ? SOIL_L : SOIL_D); });
    if (m && m.state === 'warn') { // kabaran toprak
      var k = smooth(m.t / 0.45);
      shape(g, [[-26, 2], [-22, -18 * k, -6, -13 * k], [2, -24 * k, 11, -12 * k], [24, -15 * k, 27, 2], [0, 12, -26, 2]], SOIL, 3);
      stroke(g, HOLE, 2.400, function () { g.moveTo(-3, -12 * k); g.lineTo(2, -5 * k); g.lineTo(-3, 0); g.moveTo(2, -5 * k); g.lineTo(10, -2 * k); });
      disc(g, -13, -6 * k, 3, SOIL_L); disc(g, 14, -5 * k, 2.500, SOIL_D);
    }
    if (m && m.state !== 'warn') paws(g, o, m);
    g.restore();
    if (m && m.state === 'bonk') { // başında dönen yıldızlar
      var y = o.y - (m.up * 66 - 40 + 44) * o.s - 4, fade = clamp((1.1 - m.t) * 4, 0, 1);
      for (var i = 0; i < 3; i++) { var a = clock * 6 + i * TAU / 3; g.save(); g.globalAlpha = fade; g.translate(o.x + Math.cos(a) * 26 * o.s, y + Math.sin(a) * 8); g.rotate(a * 1.700); star(g, 6.500, GOLD); g.restore(); }
    }
  }
  function star(g, r, c) {
    var pts = []; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU - Math.PI / 2, d = i % 2 ? r * 0.48 : r; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    shape(g, pts, c, 2);
  }

  /* ---------- bahçe ---------- */
  var sky = null;
  function still(w, scale) { // değişmeyen zemin bir kez çizilir
    var c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil((WH + 80) * scale);
    var g = c.getContext('2d'); g.scale(scale, scale); g.translate(40, 40);
    var hz = 168;
    var gr = g.createLinearGradient(0, -40, 0, hz); gr.addColorStop(0, '#2B2462'); gr.addColorStop(0.55, '#7A3E82'); gr.addColorStop(1, '#FF9A62');
    g.fillStyle = gr; g.fillRect(-40, -40, 440, hz + 40);
    for (var i = 0; i < 26; i++) disc(g, (i * 97) % 400 - 20, (i * 53) % 90 - 24, i % 5 ? 1 : 1.800, 'rgba(255,246,228,.7)');
    disc(g, 292, 130, 34, '#FFD36B'); disc(g, 292, 130, 46, 'rgba(255,211,107,.22)');
    shape(g, [[-40, 172], [40, 118, 130, 160], [200, 122, 290, 158], [350, 134, 400, 150], [400, 230], [-40, 230]], '#4B3B73');
    shape(g, [[-40, 188], [60, 148, 170, 180], [280, 150, 400, 182], [400, 240], [-40, 240]], '#2F5E62');
    // çit
    stroke(g, INK, 11, function () { g.moveTo(-40, 178); g.lineTo(400, 178); }); stroke(g, '#C98A55', 6, function () { g.moveTo(-40, 178); g.lineTo(400, 178); });
    for (var x = -30; x < 400; x += 27) { var t = 156 + (x * 7 % 5); shape(g, [[x, 198], [x, t + 7], [x + 7, t], [x + 14, t + 7], [x + 14, 198]], '#E0A268', 2.500); stroke(g, '#B9774A', 2, function () { g.moveTo(x + 4.500, t + 12); g.lineTo(x + 4.500, 192); }); }
    // çimen: biçilmiş şeritler
    g.fillStyle = '#3C9457'; g.fillRect(-40, 192, 440, WH);
    for (var y = 192, n = 0; y < WH + 40; n++) { var hh = 26 + n * 5; if (n % 2) { g.fillStyle = '#44A05D'; g.fillRect(-40, y, 440, hh); } y += hh; }
    g.fillStyle = 'rgba(20,20,43,.22)'; g.fillRect(-40, 196, 440, 7);
    // tarla toprağı
    var y0 = top - 56, y1 = bottom + 42;
    shape(g, [[18, y0], [180, y0 - 10, 342, y0], [356, y0, 358, y0 + 18], [368, y1 - 16], [368, y1, 350, y1 + 2], [180, y1 + 14, 10, y1 + 2], [-8, y1, -8, y1 - 16], [2, y0 + 18], [4, y0, 18, y0]], '#2E7A48');
    // ot öbekleri, çiçekler, taşlar
    for (i = 0; i < 80; i++) {
      var px = (i * 131.7) % 372 - 6, py = 208 + (i * 89.3) % (launchY - 190);
      stroke(g, i % 3 ? '#2C7A47' : '#63BC6E', 2.200, function () { g.moveTo(px - 4, py - 5); g.lineTo(px - 1, py); g.lineTo(px, py - 7); g.moveTo(px + 1, py); g.lineTo(px + 5, py - 5); });
      if (i % 11 === 0) { for (var k = 0; k < 5; k++) disc(g, px + 10 + Math.cos(k * TAU / 5) * 3.400, py + Math.sin(k * TAU / 5) * 3.400, 2.600, i % 2 ? PAPER : '#FFB3C1'); disc(g, px + 10, py, 2.200, GOLD); }
    }
    // sapanın durduğu toprak yol
    shape(g, [[-40, launchY - 30], [90, launchY - 54, 180, launchY - 48], [280, launchY - 42, 400, launchY - 58], [400, WH + 40], [-40, WH + 40]], '#C98F5C', 3);
    shape(g, [[-40, launchY - 18], [90, launchY - 42, 180, launchY - 36], [280, launchY - 30, 400, launchY - 46], [400, WH + 40], [-40, WH + 40]], '#B97E4F');
    for (i = 0; i < 36; i++) oval(g, (i * 67.3) % 370 - 5, launchY - 10 + (i * 41.9) % (WH - launchY + 30), 3 + i % 3, 2, i % 2 ? '#A06A42' : '#D9A36C');
    // yanlarda sebzeler
    carrot(g, 16, launchY - 46, 1); carrot(g, 38, launchY - 38, 0.8); carrot(g, 343, launchY - 52, 0.95);
    pumpkin(g, 318, launchY - 38, 0.9); pumpkin(g, 72, launchY - 40, 0.6);
    return c;
  }
  function carrot(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    [-0.6, 0, 0.6].forEach(function (a) { g.save(); g.rotate(a); oval(g, 0, -17, 4.500, 11, '#58B368', 2.500); g.restore(); });
    shape(g, [[-9, -6], [0, -11, 9, -6], [6, 6, 0, 12], [-6, 6, -9, -6]], '#FF8A3D', 3);
    stroke(g, '#D9661F', 1.800, function () { g.moveTo(-5, -2); g.lineTo(0, -1); g.moveTo(2, 4); g.lineTo(5, 3); });
    g.restore();
  }
  function pumpkin(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    oval(g, 0, 15, 29, 6, 'rgba(20,20,43,.25)');
    oval(g, -12, 0, 15, 16, '#E8702A', 3); oval(g, 12, 0, 15, 16, '#E8702A', 3); oval(g, 0, 0, 14, 17.500, '#FF8F3A', 3);
    oval(g, -5, -7, 3, 6, '#FFB36B', 0, 0.3);
    shape(g, [[-3, -15], [-2, -26, 7, -25], [5, -20, 3, -15]], '#3E8E5A', 2.500);
    g.restore();
  }
  function scenery(g, W) {
    var m = g.getTransform(), scale = Math.max(1, m.a);
    if (!sky || sky.scale !== scale) { sky = still(440, scale); sky.scale = scale; }
    g.drawImage(sky, -40, -40, 440, WH + 80);
    // bulutlar
    for (var i = 0; i < 3; i++) {
      var x = ((clock * (6 + i * 3) + i * 170) % 520) - 80, y = 44 + i * 36;
      g.fillStyle = 'rgba(255,214,190,' + (0.34 - i * 0.06) + ')'; g.beginPath(); g.ellipse(x, y, 34, 8, 0, 0, TAU); g.ellipse(x + 14, y - 6, 17, 10, 0, 0, TAU); g.ellipse(x - 12, y - 4, 12, 8, 0, 0, TAU); g.fill();
    }
    scarecrow(g, 40, 158);
    // ateş böcekleri
    for (i = 0; i < 12; i++) {
      var fx = 180 + Math.sin(clock * 0.31 + i * 2.300) * 165 + Math.sin(clock * 0.9 + i) * 14, fy = 190 + (i * 47) % 300 + Math.cos(clock * 0.47 + i * 1.700) * 30;
      var a = Math.max(0, Math.sin(clock * 2.100 + i * 1.900));
      disc(g, fx, fy, 6, 'rgba(255,233,140,' + a * 0.18 + ')'); disc(g, fx, fy, 1.800, 'rgba(255,243,176,' + a + ')');
    }
  }
  function scarecrow(g, x, y) { // çite bağlı korkuluk rüzgârda sallanır; vuruşta zıplar
    var jump = 0; stars.forEach(function (s) { jump = Math.max(jump, Math.sin(s.t / 0.3 * Math.PI) * 6); });
    g.save(); g.translate(x, y + 22); g.rotate(Math.sin(clock * 1.300) * 0.05); g.translate(0, -jump);
    stroke(g, INK, 9, function () { g.moveTo(0, 6); g.lineTo(0, -44); g.moveTo(-26, -30); g.lineTo(26, -34); }); stroke(g, '#C98A55', 4.500, function () { g.moveTo(0, 6); g.lineTo(0, -44); g.moveTo(-26, -30); g.lineTo(26, -34); });
    shape(g, [[-13, -36], [13, -36], [16, -12], [8, -15], [3, -9], [-4, -15], [-15, -11]], '#3B6FB6', 3);
    stroke(g, '#F4CC74', 2.400, function () { [-1, 1].forEach(function (s) { var f = Math.sin(clock * 4 + s) * 2; g.moveTo(s * 26, -32); g.lineTo(s * 33, -36 + f); g.moveTo(s * 26, -32); g.lineTo(s * 34, -29 + f); }); });
    disc(g, 0, -47, 12, INK); disc(g, 0, -47, 10, '#F0D29A');
    disc(g, -4, -48, 2, INK); disc(g, 4, -48, 2, INK); stroke(g, INK, 1.500, function () { g.moveTo(-5, -42); g.lineTo(-2, -41); g.lineTo(1, -42.500); g.lineTo(5, -41); });
    g.save(); g.translate(0, -56); g.rotate(-0.12); oval(g, 0, 1, 18, 4.500, '#8A5533', 2.500); shape(g, [[-10, 0], [-9, -13, 0, -12], [9, -13, 10, 0]], '#A86B42', 2.500); g.restore();
    g.restore();
  }

  function draw(g) {
    holes.forEach(function (o) { holeDraw(g, o); }); // arkadan öne
    parts.forEach(function (p) {
      var k = p.t / p.life;
      if (p.k === 'dirt') { g.save(); g.globalAlpha = clamp((1 - k) * 3, 0, 1); g.translate(p.x, p.y); g.rotate(p.a); shape(g, [[-p.r, 0], [-p.r * 0.2, -p.r], [p.r, -p.r * 0.3], [p.r * 0.4, p.r * 0.8]], p.c, 1.600); g.restore(); }
      else if (p.k === 'dust') disc(g, p.x, p.y, p.r * (0.6 + k), 'rgba(240,210,170,' + 0.55 * (1 - k) + ')');
    });
    hats.forEach(function (q) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(q.s, q.s); if (q.k === 'gozluk') stroke(g, INK, 2.600, function () { g.arc(-10, 0, 9, 0, TAU); g.moveTo(19, 0); g.arc(10, 0, 9, 0, TAU); g.moveTo(-1, 0); g.lineTo(1, 0); }); else hatShape(g, q.k); g.restore(); });
    stars.forEach(function (q) { // darbe yıldızı
      var k = q.t / 0.3, R = 30 + k * 22; g.save(); g.translate(q.x, q.y); g.rotate(q.a + k * 0.5); g.globalAlpha = 1 - k * k;
      var pts = []; for (var i = 0; i < 16; i++) { var a = i / 16 * TAU, r = i % 2 ? R * 0.34 * (1 - k) + 4 : R * (i % 4 ? 0.66 : 1); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      shape(g, pts, PAPER, 2.500); g.restore();
    });
    parts.forEach(function (p) {
      if (p.k !== 'word') return;
      var k = p.t / p.life, s = back(p.t / 0.22);
      g.save(); g.globalAlpha = clamp((1 - k) * 3, 0, 1); g.translate(clamp(p.x, 48, 312), p.y - k * 24); g.rotate(p.a); g.scale(s, s);
      g.font = '900 ' + p.size + 'px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.strokeText(p.s, 0, 0); g.fillStyle = p.c; g.fillText(p.s, 0, 0); g.restore();
    });
  }

  /* ---------- açılış: kazıcı tümseği ve BOSS ---------- */
  function mound(g, x, y, w, ht, teeth) { // pürüzlü toprak yığını
    if (w < 2) return;
    var pts = [[x - w, y]];
    for (var i = 1; i < teeth * 2; i++) { var k = i / (teeth * 2), e = Math.pow(Math.sin(k * Math.PI), 0.55); pts.push([x - w + k * w * 2, y - ht * e * (i % 2 ? 1 : 0.68)]); }
    pts.push([x + w, y], [x, y + ht * 0.45, x - w, y]);
    shape(g, pts, SOIL, 3);
    for (i = 0; i < teeth * 2; i++) { var px = x - w * 0.82 + ((i * 0.618) % 1) * w * 1.64, py = y - ht * 0.3 * ((i * 0.37) % 1) + 1; disc(g, px, py, 2 + i % 3, i % 2 ? SOIL_L : SOIL_D); }
  }
  function titleY() { return WH * 0.4; }
  function intro(g, font) {
    if (time >= PEEK) return;
    var dim = smooth(time / 0.3) * (1 - smooth((time - 3.0) / 0.45));
    g.fillStyle = 'rgba(14,9,30,' + 0.4 * dim + ')'; g.fillRect(-40, -40, 440, WH + 80);
    var f = (time - DIG0) / DIGS; // toprağın altında gezen tümsek
    if (f > -3 && f < trail.length - 1) {
      var path = function (q) { q = clamp(q, 0, trail.length - 1); var i = Math.floor(q), a = trail[i], b = trail[Math.min(i + 1, trail.length - 1)], k = q - i; return [lerp(a.x, b.x, k) + Math.sin(q * 7.3) * 4, lerp(a.y, b.y, k) + 6 + Math.sin(q * 11) * 7 + Math.sin(q * 23) * 3]; };
      var line = function (w, c) { stroke(g, c, w, function () { for (var j = 0; j <= 30; j++) { var p = path(f + 1 - j * 0.07); g[j ? 'lineTo' : 'moveTo'](p[0], p[1]); } }); };
      line(19, INK); line(14, SOIL); line(4, SOIL_L); // kabarmış tünel izi
      for (var n = 0; n < 9; n++) { var c = path(f + 0.85 - n * 0.23); disc(g, c[0] + (n % 3 - 1) * 4, c[1] + (n % 2 ? -5 : 4), 2.5 + n % 3, n % 2 ? SOIL_L : SOIL_D); }
      var hd = path(f + 1), rr = 19 + Math.sin(clock * 40) * 1.5;
      mound(g, hd[0], hd[1] + 5, rr * 1.5, rr * 1.15, 3);
    }
    if (time < TITLE) return;
    var out = smooth((time - 3.05) / 0.4);
    g.save(); g.globalAlpha = 1 - out; g.translate(180, titleY() - out * 60); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    'BOSS'.split('').forEach(function (ch, i) { // harfler topraktan fırlar
      var t = time - TITLE - i * 0.08; if (t < 0) return;
      var up = back(t / 0.42), stretch = 1 + Math.sin(clamp(t / 0.42, 0, 1) * Math.PI) * 0.22;
      g.save(); g.translate((i - 1.5) * 66, 30); g.beginPath(); g.rect(-50, -200, 100, 208); g.clip();
      g.translate(0, (1 - up) * 90); g.rotate((i % 2 ? 1 : -1) * 0.05 + Math.sin(t * 18) * 0.12 * Math.max(0, 1 - t)); g.scale(1 / stretch, stretch);
      g.font = '900 88px ' + font; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(ch, 0, 0); g.strokeText(ch, 0, 6); g.fillStyle = '#C9352B'; g.fillText(ch, 0, 6); g.fillStyle = PAPER; g.fillText(ch, 0, 0);
      g.restore();
    });
    var m = smooth((time - TITLE - 0.2) / 0.3); // harflerin dibindeki toprak
    mound(g, 0, 46, 152 * m, 24 * m, 9); // harflerin dibinde yarılan toprak
    g.restore();
  }

  return {
    update: update, scenery: scenery, draw: draw, intro: intro, collide: collide,
    busy: function () { return time < START - 0.3; },
    ready: function () { return time >= START - 0.3; },
    left: function () { return Math.max(0, goal - hitCount); },
    count: function () { return Math.min(goal, hitCount); },
    mark: function () { return null; }, bars: function () { return []; }, shotEnd: function () {},
    finish: function (won) { // kazanınca köstebekler kaçışır, kaybedince dalga geçer
      over = true;
      holes.forEach(function (o) { var m = o.m; if (!m || m.state === 'bonk') return; if (m.state === 'warn') { o.m = null; return; } m.state = won ? 'duck' : 'taunt'; m.t = won ? 0 : -1.2; });
      if (!won) [5, 6, 9, 10].forEach(function (n, i) { if (!holes[n].m) { var m = spawn(holes[n], 0.01, i * 0.09); m.taunt = true; m.stay = 1.6; } });
    },
    portrait: function (hidden) { // bölümler sayfasındaki afiş
      var c = document.createElement('canvas'); c.width = 340; c.height = 352;
      var g = c.getContext('2d'); g.scale(4, 4); g.translate(42, 48);
      var m = makeMole('baret'); m.state = 'up'; m.up = 1; m.blink = 2; m.seed = 1;
      mole(g, m);
      if (hidden) { // yalnızca karaltı ve iki göz
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#2C2748'; g.fillRect(-60, -60, 140, 140); g.globalCompositeOperation = 'source-over';
        [-10.5, 10.5].forEach(function (x) { oval(g, x, -12, 5.5, 4, GOLD); oval(g, x, -12, 1.4, 3.4, INK); });
      }
      shape(g, [[-40, 38], [-30, 20, -12, 25], [0, 17, 14, 25], [32, 20, 40, 38]], hidden ? '#3A3358' : SOIL, 3);
      return c.toDataURL();
    },
    skip: function () { if (time < PEEK) { trail.forEach(function (o) { o.open = 1; }); time = played = PEEK - 0.01; parts.length = 0; } },
    aim: function (p) { eyesOn = p; },
    hits: function (x, y, r) { return holes.some(function (o) { return circles(o).some(function (c) { return Math.hypot(c.x - x, c.y - y) < c.r + r; }); }); },
    holes: holes, spawn: spawn
  };
}
