// Boss bölümleri (20'nin katları). İlk boss: üç başlı ejderha + etrafında dönen kılıçlar.
// Amaç kılıçları kırmak; ejderha alev toplarıyla atılan topları yakmaya çalışır.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
var SKIN = '#2FB083', SKIN_D = '#1D7A60', SKIN_L = '#58D3A2', BELLY = '#FFD98A', BELLY_D = '#E8AE55', HORN = '#F6E7C8', HORN_D = '#CBB084', MOUTH = '#5A1330';

export var BOSS_THEME = ['#33205A', '#1F1240', '#FFC93C', '#FF6B57'];
export function isBoss(n) { return n % 20 === 0; }

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, k) { return a + (b - a) * k; }
function turn(a, b, k) { var d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; }
function outBack(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
function disc(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function shape(g, pts, fill, line) { // [x,y] köşe, [cx,cy,x,y] eğri
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) { var p = pts[i]; if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]); else g.lineTo(p[0], p[1]); }
  g.closePath();
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
  g.fillStyle = fill; g.fill();
}

// h: { tone, shake, spark, ring, score } oyun tarafındaki efektler
export function createBoss(level, WH, launchY, h) {
  var tier = level / 20 - 1;
  var top = 134, bottom = launchY - 138, cy = (top + bottom) / 2, cx = 180;
  var RX = 138, RY = clamp((bottom - top) / 2 - 8, 104, 158), S = clamp(RY / 132, 0.82, 1.12);
  var time = 0, spin = 0, dieT = -1, cool = 0.7, roar = 0;
  var swords = [], fires = [], embers = [], puffs = [];
  var COUNT = 6, HP = 2;
  for (var i = 0; i < COUNT; i++) swords.push({ a: i / COUNT * TAU, hp: HP, cool: 0, flash: 0, x: 0, y: 0, ang: 0, dead: false });
  for (i = 0; i < 26; i++) embers.push({ x: Math.random() * 360, y: Math.random() * WH, v: 10 + Math.random() * 26, r: 0.8 + Math.random() * 2, p: Math.random() * TAU });

  // side: -1 sol, 0 orta (önden), 1 sağ
  var heads = [
    { side: -1, ang: Math.PI - 0.35, x: 0, y: 0, neck: [], open: 0, hurt: 0, kx: 0, ky: 0, charge: 0, blink: 1.3 },
    { side: 1, ang: 0.35, x: 0, y: 0, neck: [], open: 0, hurt: 0, kx: 0, ky: 0, charge: 0, blink: 2.6 },
    { side: 0, ang: Math.PI / 2, x: 0, y: 0, neck: [], open: 0, hurt: 0, kx: 0, ky: 0, charge: 0, blink: 3.4 }
  ];

  function pose() {
    var intro = clamp((time - 0.15) / 1.0, 0, 1), up = intro ? outBack(intro) : 0;
    var die = dieT < 0 ? 0 : dieT;
    var bx = cx, by = cy + 82 * S;
    heads.forEach(function (d, i) {
      var sway = Math.sin(time * 1.5 + i * 2.1), bob = Math.sin(time * 2.2 + i * 1.7);
      var tx = d.side ? d.side * 66 : 0, ty = d.side ? 2 : -54;
      tx += sway * 5 + d.kx; ty += bob * 5 + d.ky;
      if (die) { // ölüm: çırpınır, sonra yere yığılır
        var fall = Math.max(0, die - 0.7 - i * 0.18);
        tx += Math.sin(die * 34 + i) * 7 * Math.max(0, 1 - die); ty += fall * fall * 150;
      }
      var hx = bx + tx * S * up, hy = by + (ty - 82) * S * up + (1 - intro) * 60;
      var sx = bx + d.side * 20 * S, sy = by + (d.side ? 8 : 14) * S;
      var mx = bx + (d.side ? d.side * 74 + sway * 9 : -sway * 16) * S;
      var my = by + (d.side ? -4 + bob * 6 : -40) * S;
      d.neck.length = 0;
      for (var k = 0; k <= 12; k++) {
        var t = k / 12, u = 1 - t;
        d.neck.push({ x: u * u * sx + 2 * u * t * mx + t * t * hx, y: u * u * sy + 2 * u * t * my + t * t * hy, r: lerp(19, 11.5, t) * S });
      }
      d.x = hx; d.y = hy;
    });
  }

  function placeSwords() {
    var intro = clamp((time - 0.5) / 1.1, 0, 1), k = intro ? outBack(intro) : 0;
    swords.forEach(function (s, i) {
      var a = s.a + spin, grow = 1 + (1 - k) * 1.4;
      s.x = cx + Math.cos(a) * RX * grow; s.y = cy + Math.sin(a) * RY * grow + Math.sin(time * 3 + i) * 3;
      // kılıç yörüngeye teğet durur, hafifçe salınır
      s.ang = Math.atan2(Math.cos(a) * RY, -Math.sin(a) * RX) + Math.sin(time * 2.4 + i * 1.3) * 0.16 + (1 - k) * 5;
    });
  }

  function left() { return swords.filter(function (s) { return !s.dead; }).length; }
  function mouth(d) {
    if (!d.side) return { x: d.x, y: d.y + 27 * S };
    return { x: d.x + Math.cos(d.ang) * 34 * S, y: d.y + Math.sin(d.ang) * 34 * S };
  }

  function update(dt, balls) {
    time += dt; if (dieT >= 0) dieT += dt;
    var alive = left(), rage = 1 - alive / COUNT;
    if (time > 1.4) spin += dt * (0.42 + rage * 0.42 + Math.min(0.2, tier * 0.05));
    cool -= dt; roar = Math.max(0, roar - dt);
    heads.forEach(function (d) {
      d.hurt = Math.max(0, d.hurt - dt); d.kx *= Math.pow(0.02, dt); d.ky *= Math.pow(0.02, dt);
      d.blink -= dt; if (d.blink < -0.12) d.blink = 1.8 + Math.random() * 3;
    });
    // hedef: en yüksekteki top
    var aim = null;
    balls.forEach(function (b) { if (b.y < launchY - 84 && b.age > 0.16 && (!aim || b.y < aim.y)) aim = b; });
    var charging = heads.filter(function (d) { return d.charge > 0; })[0];
    if (aim && !charging && cool <= 0 && dieT < 0) { // topa en yakın baş ateşe hazırlanır
      var best = null, bd = 1e9;
      heads.forEach(function (d) { var v = Math.hypot(aim.x - d.x, aim.y - d.y) + (d.side && (aim.x - cx) * d.side < 0 ? 120 : 0); if (v < bd && d.hurt <= 0) { bd = v; best = d; } });
      if (best) { best.charge = 0.001; h.tone(120, 0.4, 0.07, 'sawtooth'); }
    }
    heads.forEach(function (d) {
      var want = d.side < 0 ? Math.PI - 0.3 : d.side > 0 ? 0.3 : Math.PI / 2;
      if (d.side && aim) { // yan başlar topu gözüyle izler (kendi tarafında)
        var a = Math.atan2(aim.y - d.y, aim.x - d.x), off = Math.atan2(Math.sin(a - (d.side < 0 ? Math.PI : 0)), Math.cos(a - (d.side < 0 ? Math.PI : 0)));
        want = (d.side < 0 ? Math.PI : 0) + clamp(off, -1.1, 1.1);
      } else if (d.side) want += Math.sin(time * 0.9 + d.side) * 0.18;
      d.ang = turn(d.ang, want, Math.min(1, dt * 7));
      var open = dieT >= 0 ? 0.8 : d.hurt > 0 ? 0.55 : roar > 0 ? 1 : 0.14 + Math.max(0, Math.sin(time * 1.3 + d.side * 2)) * 0.1;
      if (d.charge > 0) {
        d.charge += dt; open = 1;
        if (!aim) { d.charge = 0; cool = 0.4; }
        else if (d.charge >= 0.48) { // ateş: topun gideceği yere nişan alır (biraz hatalı)
          var m = mouth(d), sp = 285 + tier * 18, lead = Math.hypot(aim.x - m.x, aim.y - m.y) / sp;
          var px = aim.x + aim.vx * lead * 0.75 + (Math.random() - 0.5) * 34;
          var py = aim.y + aim.vy * lead * 0.75 + 0.3 * 620 * lead * lead + (Math.random() - 0.5) * 34;
          var an = Math.atan2(py - m.y, px - m.x);
          fires.push({ x: m.x, y: m.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t: 0, trail: [] });
          d.charge = 0; d.kx = -Math.cos(an) * 12; d.ky = -Math.sin(an) * 12;
          cool = Math.max(1.0, 2.1 - rage * 0.7 - tier * 0.15);
          h.tone(90, 0.3, 0.14, 'sine'); h.shake(3);
        }
      }
      d.open = lerp(d.open, open, Math.min(1, dt * 12));
    });
    pose(); placeSwords();
    swords.forEach(function (s) { s.cool -= dt; s.flash = Math.max(0, s.flash - dt * 4); });
    for (var i = fires.length - 1; i >= 0; i--) {
      var f = fires[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      f.trail.push(f.x, f.y); if (f.trail.length > 20) f.trail.splice(0, 2);
      var gone = f.t > 1.7 || f.x < -20 || f.x > 380 || f.y < 90 || f.y > launchY - 40;
      for (var j = balls.length - 1; j >= 0 && !gone; j--) {
        var b = balls[j];
        if (Math.hypot(b.x - f.x, b.y - f.y) > (b.iron ? 11.5 : 9) + 10) continue;
        gone = true; burst(f.x, f.y, 1);
        if (b.iron) { b.vx = b.vx * 0.6 + f.vx * 0.25; b.vy = b.vy * 0.6 + f.vy * 0.25; h.shake(5); h.tone(75, 0.2, 0.12, 'sine'); } // demir top yanmaz
        else { balls.splice(j, 1); h.shake(7); h.tone(60, 0.45, 0.16, 'sawtooth'); h.score(0, b.x, b.y, 'yandı!'); }
      }
      if (gone) { if (f.t <= 1.7) burst(f.x, f.y, 0.5); fires.splice(i, 1); }
    }
    for (i = puffs.length - 1; i >= 0; i--) { var q = puffs[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 90 * dt; if (q.t > q.life) puffs.splice(i, 1); }
    embers.forEach(function (e) { e.y -= e.v * dt * (1 + rage); e.p += dt; if (e.y < -5) { e.y = WH + 5; e.x = Math.random() * 360; } });
  }

  function burst(x, y, k) {
    for (var i = 0; i < 12 * k; i++) {
      var a = Math.random() * TAU, v = 30 + Math.random() * 110;
      puffs.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.3 + Math.random() * 0.3, r: 4 + Math.random() * 6 * k });
    }
  }

  function damage(s, iron) {
    s.hp -= iron ? HP : 1; s.cool = 0.3; s.flash = 1;
    if (s.hp > 0) { h.tone(880, 0.12, 0.1); h.tone(1320, 0.18, 0.06, 'triangle', 0.04); h.spark(s.x, s.y, PAPER, 6); h.score(30, s.x, s.y); h.shake(3); return; }
    s.dead = true; h.score(150, s.x, s.y); h.shake(8); h.ring(s.x, s.y, PAPER, 56);
    h.spark(s.x, s.y, '#DDE6FF', 12); h.spark(s.x, s.y, '#FFC93C', 6);
    h.tone(1175, 0.25, 0.11); h.tone(587, 0.35, 0.09, 'triangle', 0.08);
    roar = 0.8; heads.forEach(function (d) { d.hurt = 0.45; });
    if (!left()) { dieT = 0; fires = []; h.tone(65, 1.4, 0.2, 'sawtooth'); h.shake(12); }
  }

  // yüzeyden sekme; en az "least" hızla ayrılır, top üstte takılı kalmaz
  function bounce(b, nx, ny, px, py, min, e, least) {
    b.x = px + nx * min; b.y = py + ny * min;
    var vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
    var out = b.vx * nx + b.vy * ny;
    if (out < least) { b.vx += nx * (least - out) + (Math.random() - 0.5) * 50; b.vy += ny * (least - out); }
    b.squash = 1;
  }

  function collide(b) {
    var br = b.iron ? 11.5 : 9, i, s;
    for (i = 0; i < swords.length; i++) {
      s = swords[i]; if (s.dead) continue;
      var ux = Math.cos(s.ang), uy = Math.sin(s.ang);
      var t = clamp((b.x - s.x) * ux + (b.y - s.y) * uy, -27, 30);
      var px = s.x + ux * t, py = s.y + uy * t, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), min = br + 8;
      if (d >= min) continue;
      bounce(b, dx / (d || 1), dy / (d || 1) || -1, px, py, min, b.iron ? 0.35 : 0.85, b.iron ? 110 : 200);
      if (s.cool <= 0) damage(s, b.iron);
    }
    if (dieT >= 0) return;
    heads.forEach(function (d) {
      var hit = null, r = (d.side ? 21 : 27) * S;
      var list = [{ x: d.x, y: d.y, r: r, head: true }];
      if (d.side) list.push({ x: d.x + Math.cos(d.ang) * 20 * S, y: d.y + Math.sin(d.ang) * 20 * S, r: 12 * S, head: true });
      list = list.concat(d.neck);
      for (var i = 0; i < list.length && !hit; i++) { var c = list[i]; if (Math.hypot(b.x - c.x, b.y - c.y) < c.r + br) hit = c; }
      if (!hit) return;
      var dx = b.x - hit.x, dy = b.y - hit.y, n = Math.hypot(dx, dy) || 1, speed = Math.hypot(b.vx, b.vy);
      bounce(b, dx / n, dy / n, hit.x, hit.y, hit.r + br, b.iron ? 0.3 : 0.7, b.iron ? 110 : 170);
      if (hit.head && d.hurt <= 0 && speed > 160) { d.hurt = 0.35; d.kx -= dx / n * 9; d.ky -= dy / n * 9; h.tone(140, 0.12, 0.08, 'square'); h.shake(b.iron ? 6 : 2); }
      else h.tone(180, 0.05, 0.03, 'sine');
    });
  }

  /* ---------- Çizim ---------- */
  function neck(g, d) {
    var n = d.neck, i, p, q, nx, ny, len;
    function normal(i) {
      var a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i + 1)];
      nx = -(b.y - a.y); ny = b.x - a.x; len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
      var back = d.side ? -d.side : 1; // sırt dışa bakar
      if (nx * back > 0) { nx = -nx; ny = -ny; }
    }
    var edge = []; // her noktada sırt yönü
    for (i = 0; i < n.length; i++) { normal(i); edge.push([nx, ny]); }
    for (i = 2; i < n.length - 1; i += 2) { // sırt dikenleri
      p = n[i]; nx = edge[i][0]; ny = edge[i][1];
      var tx = -ny, ty = nx, w = p.r * 0.45;
      shape(g, [[p.x + nx * p.r * 0.8 + tx * w, p.y + ny * p.r * 0.8 + ty * w], [p.x + nx * (p.r + 10 * S), p.y + ny * (p.r + 10 * S)], [p.x + nx * p.r * 0.8 - tx * w, p.y + ny * p.r * 0.8 - ty * w]], HORN, 3);
    }
    function at(i, k) { return [n[i].x + edge[i][0] * n[i].r * k, n[i].y + edge[i][1] * n[i].r * k]; }
    function band(from, to) { // boynun iki genişlik çizgisi arasını pürüzsüz doldurur
      var pts = [];
      for (var i = 0; i < n.length; i++) pts.push(at(i, from));
      for (i = n.length - 1; i >= 0; i--) pts.push(at(i, to));
      return pts;
    }
    shape(g, band(1, -1), SKIN, 5);
    shape(g, band(1, 0.34), SKIN_D);
    shape(g, band(-0.12, -0.92), BELLY);
    g.strokeStyle = BELLY_D; g.lineWidth = 2.2; g.lineCap = 'round';
    for (i = 1; i < n.length - 1; i++) { // karın plakaları
      var u = at(i, -0.16), v = at(i, -0.88), c = at(i - 1, -0.52);
      g.beginPath(); g.moveTo(u[0], u[1]); g.quadraticCurveTo(c[0], c[1], v[0], v[1]); g.stroke();
    }
  }
  function eye(g, x, y, r, closed, angry) {
    if (closed) { g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y + 1); g.stroke(); return; }
    disc(g, x, y, r + 1.6, INK); disc(g, x, y, r, angry ? '#FF6B57' : '#FFC93C');
    g.fillStyle = INK; g.beginPath(); g.ellipse(x + 0.6, y, r * 0.22, r * 0.82, 0, 0, TAU); g.fill();
    disc(g, x - r * 0.35, y - r * 0.38, r * 0.22, PAPER);
  }
  function glow(g, x, y, r) {
    var q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,246,228,.95)'); q.addColorStop(0.3, 'rgba(255,201,60,.85)'); q.addColorStop(1, 'rgba(255,107,87,0)');
    disc(g, x, y, r, q);
  }
  function sideHead(g, d) { // profil: +x burun yönü
    var o = d.open, angry = left() <= 3;
    g.save(); g.translate(d.x, d.y); g.rotate(d.ang); if (Math.cos(d.ang) < 0) g.scale(1, -1); g.scale(S, S);
    shape(g, [[-10, -13], [-28, -20, -38, -36], [-18, -30, 0, -17]], HORN_D, 3);
    shape(g, [[-14, -4], [-34, -8], [-22, 1], [-33, 8], [-12, 10]], SKIN_D, 3); // yanak yelesi
    g.save(); g.translate(-2, 6); g.rotate(o * 0.55); // alt çene
    shape(g, [[-6, -2], [14, 0], [34, 1], [30, 10, 14, 11], [-2, 12, -8, 4]], SKIN_D, 3);
    shape(g, [[0, -1], [32, 1], [14, 5, 2, 4]], MOUTH);
    shape(g, [[24, 1], [27, -6], [30, 1]], PAPER, 1.5); shape(g, [[13, 0], [15.500, -5], [18, 0]], PAPER, 1.5);
    g.restore();
    shape(g, [[-18, -6], [-14, -21, 4, -19], [14, -18, 18, -10], [28, -9, 38, -8], [46, -5, 41, 4], [30, 8, 8, 7], [-10, 14, -18, -6]], SKIN, 3);
    shape(g, [[-4, -18], [4, -19], [14, -18, 18, -10], [28, -9, 36, -8], [26, -4, 14, -6], [6, -12, -4, -18]], SKIN_L);
    shape(g, [[20, 7], [23, 14], [26, 7]], PAPER, 1.5); shape(g, [[32, 6], [35, 12], [38, 5]], PAPER, 1.5);
    shape(g, [[-6, -16], [-16, -34, -34, -40], [-12, -38, 6, -19]], HORN, 3);
    eye(g, 5, -8, 5.2, d.hurt > 0 || d.blink < 0 || dieT > 0.5, angry);
    shape(g, [[-5, -16], [12, -15], [13, -11], [-2, -12]], SKIN_D, 2.5); // kaş
    disc(g, 36, -3, 2.2, INK);
    g.restore();
    if (d.charge > 0) { var m = mouth(d), k = d.charge / 0.48; glow(g, m.x, m.y, (6 + 18 * k) * S); }
  }
  function frontHead(g, d) {
    var o = d.open, angry = left() <= 3, shut = d.hurt > 0 || d.blink < 0 || dieT > 0.5;
    g.save(); g.translate(d.x, d.y); g.rotate(Math.sin(time * 1.1) * 0.06 + d.kx * 0.02); g.scale(S, S);
    [-1, 1].forEach(function (s) {
      g.save(); g.scale(s, 1);
      shape(g, [[10, -22], [34, -30, 32, -56], [46, -30, 23, -10]], HORN, 3);
      shape(g, [[20, -8], [42, -18], [34, -4], [44, 6], [22, 10]], SKIN_D, 3);
      g.restore();
    });
    var drop = o * 12;
    shape(g, [[-18, 10], [-16, 30 + drop, 0, 33 + drop], [16, 30 + drop, 18, 10]], SKIN_D, 3); // alt çene
    shape(g, [[-13, 12], [-11, 25 + drop, 0, 27 + drop], [11, 25 + drop, 13, 12]], MOUTH);
    if (o > 0.4) { g.fillStyle = '#FF7A8A'; g.beginPath(); g.ellipse(0, 22 + drop, 7, 4, 0, 0, TAU); g.fill(); }
    shape(g, [[-9, 27 + drop], [-7, 20 + drop], [-4, 28 + drop]], PAPER, 1.5); shape(g, [[9, 27 + drop], [7, 20 + drop], [4, 28 + drop]], PAPER, 1.5);
    shape(g, [[0, -32], [20, -32, 27, -14], [30, 0, 18, 8], [16, 20, 0, 21], [-16, 20, -18, 8], [-30, 0, -27, -14], [-20, -32, 0, -32]], SKIN, 3);
    shape(g, [[0, -30], [8, -18], [6, 2], [0, 8], [-6, 2], [-8, -18]], SKIN_L);
    shape(g, [[-13, 6], [0, 0, 13, 6], [14, 17, 0, 18], [-14, 17, -13, 6]], SKIN_L);
    disc(g, -5.500, 10, 2.2, INK); disc(g, 5.500, 10, 2.2, INK);
    [-1, 1].forEach(function (s) {
      eye(g, s * 13.500, -8, 5.8, shut, angry);
      g.save(); g.scale(s, 1); shape(g, [[4, -12], [23, -21], [24, -15], [6, -7]], SKIN_D, 2.5); g.restore();
    });
    shape(g, [[-10, 17], [-7, 25], [-4, 18]], PAPER, 1.5); shape(g, [[10, 17], [7, 25], [4, 18]], PAPER, 1.5);
    shape(g, [[-5, -30], [0, -44], [5, -30]], HORN, 3);
    g.restore();
    if (d.charge > 0) { var m = mouth(d), k = d.charge / 0.48; glow(g, m.x, m.y, (7 + 22 * k) * S); }
  }
  function sword(g, x, y, ang, scale, hurt, flash) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(scale, scale);
    shape(g, [[-9, -5.500], [23, -4.500], [34, 0], [23, 4.500], [-9, 5.500]], '#C3CCEA', 3);
    shape(g, [[-9, -5.500], [23, -4.500], [34, 0], [-9, 0]], '#F4F7FF');
    g.strokeStyle = '#8C97C2'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, 0); g.lineTo(22, 0); g.stroke();
    if (hurt) { g.strokeStyle = '#E5432F'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(9, -5); g.lineTo(13, -1); g.lineTo(8, 1); g.lineTo(12, 5); g.stroke(); }
    shape(g, [[-24, -3.500], [-12, -3.500], [-12, 3.500], [-24, 3.500]], '#8E3B46', 2.5);
    g.strokeStyle = '#D9807A'; g.lineWidth = 1.5; g.beginPath(); for (var i = -21; i < -13; i += 4) { g.moveTo(i, -3); g.lineTo(i + 2, 3); } g.stroke();
    shape(g, [[-13, -13], [-8, -12, -7, -6], [-7, 6], [-8, 12, -13, 13], [-11, 0, -13, -13]], '#FFC93C', 2.5);
    disc(g, -27.500, 0, 6, INK); disc(g, -27.500, 0, 4.200, '#FFC93C'); disc(g, -9.800, 0, 2.6, '#E5432F');
    if (flash > 0) { g.globalAlpha = flash * 0.8; shape(g, [[-9, -5.500], [23, -4.500], [34, 0], [23, 4.500], [-9, 5.500]], '#fff'); g.globalAlpha = 1; }
    g.restore();
  }

  function backdrop(g) { // ay, hale, korlar
    var pulse = Math.sin(time * 1.2) * 3;
    disc(g, cx, cy, RY + 46 + pulse, 'rgba(255,255,255,.035)');
    disc(g, cx, cy, RY * 0.72 + pulse, 'rgba(255,255,255,.045)');
    g.setLineDash([2, 10]); g.lineCap = 'round'; g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,246,228,.16)';
    g.beginPath(); g.ellipse(cx, cy, RX, RY, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    embers.forEach(function (e) { g.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(e.p * 2)); disc(g, e.x + Math.sin(e.p) * 8, e.y, e.r, '#FF9F5C'); });
    g.globalAlpha = 1;
  }

  function draw(g) {
    backdrop(g);
    var fade = dieT < 1.2 ? 1 : Math.max(0, 1 - (dieT - 1.2) / 0.9);
    if (fade > 0 && time > 0.15) {
      g.save(); g.globalAlpha = Math.min(fade, (time - 0.15) * 4);
      var by = cy + 82 * S + (dieT > 0.7 ? (dieT - 0.7) * (dieT - 0.7) * 120 : 0);
      neck(g, heads[0]); neck(g, heads[1]); neck(g, heads[2]);
      // boyunların çıktığı kaya
      shape(g, [[cx - 62 * S, by + 34 * S], [cx - 52 * S, by + 8 * S], [cx - 30 * S, by + 14 * S], [cx - 10 * S, by + 2 * S], [cx + 14 * S, by + 12 * S], [cx + 38 * S, by + 4 * S], [cx + 62 * S, by + 34 * S], [cx, by + 46 * S, cx - 62 * S, by + 34 * S]], '#4B3380', 3);
      shape(g, [[cx - 52 * S, by + 8 * S], [cx - 30 * S, by + 14 * S], [cx - 10 * S, by + 2 * S], [cx - 16 * S, by + 22 * S], [cx - 40 * S, by + 26 * S]], '#62459F');
      sideHead(g, heads[0]); sideHead(g, heads[1]); frontHead(g, heads[2]);
      g.restore();
    }
    swords.forEach(function (s) {
      if (s.dead || time < 0.5) return;
      var a = s.a + spin; // hareket izi
      g.lineCap = 'round';
      for (var k = 1; k <= 3 && time > 1.6; k++) { g.strokeStyle = 'rgba(200,214,255,' + (0.2 - k * 0.05) + ')'; g.lineWidth = 9 - k * 2; g.beginPath(); g.ellipse(cx, cy, RX, RY, 0, a - k * 0.13 - 0.12, a - (k - 1) * 0.13 - 0.12); g.stroke(); }
      sword(g, s.x + 3, s.y + 6, s.ang, 1, false, 0); // gölge yerine koyu kopya
      g.globalAlpha = 0.55; g.save(); g.translate(s.x + 3, s.y + 6); g.rotate(s.ang); shape(g, [[-33, -7], [-7, -14], [-4, -6], [36, 0], [-4, 6], [-7, 14], [-33, 7]], '#1F1240'); g.restore(); g.globalAlpha = 1;
      sword(g, s.x, s.y, s.ang, 1, s.hp < HP, s.flash);
    });
    fires.forEach(function (f) {
      for (var i = 0; i < f.trail.length; i += 2) { var k = i / f.trail.length; disc(g, f.trail[i] + Math.sin(i + time * 30) * 2, f.trail[i + 1], 3 + 7 * k, 'rgba(255,' + Math.round(80 + 100 * k) + ',60,' + (0.2 + 0.5 * k) + ')'); }
      glow(g, f.x, f.y, 22); disc(g, f.x, f.y, 9 + Math.sin(time * 40), '#FF6B57'); disc(g, f.x, f.y, 6, '#FFC93C'); disc(g, f.x, f.y, 3, PAPER);
    });
    puffs.forEach(function (q) { var k = q.t / q.life; disc(g, q.x, q.y, q.r * (1 - k) + 0.1, k < 0.3 ? '#FFF6E4' : k < 0.6 ? '#FFC93C' : '#FF6B57'); });
  }

  pose(); placeSwords();
  return {
    update: update, collide: collide, draw: draw, left: left,
    total: COUNT,
    hp: function () { return swords.map(function (s) { return s.dead ? 0 : s.hp; }); },
    restore: function (list) { if (list) list.forEach(function (v, i) { if (swords[i]) { swords[i].hp = v; swords[i].dead = !v; } }); if (!left()) dieT = 9; },
    health: function () { return swords.reduce(function (n, s) { return n + (s.dead ? 0 : s.hp); }, 0) / (COUNT * HP); },
    busy: function () { return (dieT >= 0 && dieT < 2.2) || fires.length > 0; },
    hits: function (x, y, r) { // yol tahmini için
      return swords.some(function (s) { return !s.dead && Math.hypot(s.x - x, s.y - y) < r + 14; }) || heads.some(function (d) { return Math.hypot(d.x - x, d.y - y) < r + 22 * S; });
    },
    icon: function (g, x, y, k) { sword(g, x, y, -Math.PI / 2, k, false, 0); }
  };
}
