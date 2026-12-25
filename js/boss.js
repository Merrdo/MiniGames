// Boss bölümleri (20'nin katları). İlk boss: üç başlı ejderha.
// Üç aşama: işaretli kafaya vurup canını bitir, kafa kopsun. Orta kafa en sona kalır.
// Dönen kılıçlar kalkandır: 3 darbede kırılır, her aşamada yenilenir.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
var SKIN = '#2FB083', SKIN_D = '#1D7A60', SKIN_L = '#58D3A2', BELLY = '#FFD98A', BELLY_D = '#E8AE55', HORN = '#F6E7C8', HORN_D = '#CBB084', MOUTH = '#5A1330';

export var BOSS_THEME = ['#241A4D', '#17102F', '#FFC93C', '#FF6B57'];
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

var ORDER = [0, 1, 2];          // sol, sağ, orta
var SWORDS = [5, 5, 6];         // aşamaya göre kılıç sayısı
var HEAD_HP = 3, SWORD_HP = 3;
export var BOSS_RULES = { headHp: HEAD_HP, swordHp: SWORD_HP, swords: SWORDS }; // wiki okur

// h: { tone, shake, spark, ring, score, say, bonus } oyun tarafındaki efektler
export function createBoss(level, WH, launchY, h) {
  var tier = level / 20 - 1;
  var top = 134, bottom = launchY - 138, cy = (top + bottom) / 2, cx = 180;
  var RX = 140, RY = clamp((bottom - top) / 2 - 8, 104, 158), S = clamp(RY / 132, 0.82, 1.12);
  var time = 0, spin = 0, phase = 0, born = 0.5, nextAt = 0, dieT = -1, flashT = 0;
  var fires = [], fireT = 2, booms = [];
  var wounded = false, miss = 0; // üst üste 2 boş atışta kafa 1 can yeniler
  var swords = [], debris = [], hits = [];

  // side: -1 sol, 0 orta (önden), 1 sağ
  function makeHead(side, ang, blink) { return { side: side, ang: ang, x: 0, y: 0, neck: [], open: 0, hurt: 0, kx: 0, ky: 0, blink: blink, hp: HEAD_HP, dying: 0, gone: 0, cool: 0 }; }
  var heads = [makeHead(-1, Math.PI - 0.35, 1.3), makeHead(1, 0.35, 2.6), makeHead(0, Math.PI / 2, 3.4)];

  function current() { return phase < 3 ? heads[ORDER[phase]] : null; }
  function forge() { // yeni aşamanın kılıçları dışarıdan döne döne gelir
    var n = SWORDS[phase]; swords = []; born = time;
    for (var i = 0; i < n; i++) swords.push({ a: i / n * TAU, hp: SWORD_HP, cool: 0, flash: 0, x: 0, y: 0, ang: 0, kr: 0, vr: 0, kw: 0, vw: 0, dead: false });
  }
  forge();

  function pose() {
    var intro = clamp((time - 0.15) / 1.0, 0, 1), up = intro ? outBack(intro) : 0;
    var bx = cx, by = cy + 82 * S + slump() * slump() * 34 * S;
    heads.forEach(function (d, i) {
      var sway = Math.sin(time * 1.5 + i * 2.1), bob = Math.sin(time * 2.2 + i * 1.7);
      var tx = d.side ? d.side * 86 : 0, ty = d.side ? 14 : -58;
      tx += sway * 5 + d.kx; ty += bob * 5 + d.ky;
      if (d.roam) { tx += Math.sin(time * 1.6) * (24 + 10 * Math.min(phase, 2)) * d.roam * (d.side ? 0.6 : 1); ty += Math.sin(time * 2.7) * 14 * d.roam; } // hedef kafa kaçınır
      if (d.gone && dieT > 2) { var f = slump(); tx += (d.side ? d.side * 50 : 100) * f; ty += (d.side ? 112 : 165) * f * f; } // yığılan boyun
      if (d.dying && !d.gone) { tx += Math.sin(d.dying * 70) * 5 * d.dying; ty -= d.dying * 10; } // patlamadan önce titrer
      if (d.gone) { ty += Math.min(1, d.gone / 0.5) * 14; tx += Math.sin(d.gone * 16) * 12 * Math.max(0, 1 - d.gone); } // kesilen boyun geri teper
      var hx = bx + tx * S * up, hy = by + (ty - 82) * S * up + (1 - intro) * 60;
      var sx = bx + d.side * 20 * S, sy = by + (d.side ? 8 : 14) * S;
      var arch = d.gone ? slump() * 34 * S : 0;
      var mx = bx + (d.side ? d.side * 96 + sway * 9 : -sway * 16) * S;
      var my = by + (d.side ? -4 + bob * 6 : -40) * S - arch;
      d.neck.length = 0;
      for (var k = 0; k <= (d.gone ? 9 : 12); k++) {
        var t = k / 12, u = 1 - t;
        d.neck.push({ x: u * u * sx + 2 * u * t * mx + t * t * hx, y: u * u * sy + 2 * u * t * my + t * t * hy, r: lerp(19, 11.5, t) * S });
      }
      d.x = hx; d.y = hy;
    });
  }

  function placeSwords() {
    swords.forEach(function (s, i) {
      var intro = clamp((time - born - i * 0.09) / 0.8, 0, 1), k = intro ? outBack(intro) : 0;
      var a = s.a + spin - (1 - k) * 1.8, grow = 1 + (1 - k) * 1.3 + s.kr;
      s.in = intro;
      s.x = cx + Math.cos(a) * RX * grow; s.y = cy + 20 * S + Math.sin(a) * (RY + 24) * grow + Math.sin(time * 3 + i) * 3;
      // kılıç yörüngeye teğet durur; darbe alınca savrulup toparlanır
      s.ang = Math.atan2(Math.cos(a) * RY, -Math.sin(a) * RX) + Math.sin(time * 2.4 + i * 1.3) * 0.1 + s.kw + (1 - k) * 6 + (phase === 1 ? Math.PI : 0); // ters dönerken uç yine önde
    });
  }

  function left() { return heads.filter(function (d) { return !d.dying; }).length; }
  function chunk(x, y, vx, vy, kind, c, r) { debris.push({ x: x, y: y, vx: vx, vy: vy, a: Math.random() * TAU, va: (Math.random() - 0.5) * 14, t: 0, life: 1.1, kind: kind, c: c, r: r }); }
  function shatter(s) { // kılıç üç parçaya ayrılır: uç, gövde, kabza
    var ux = Math.cos(s.ang), uy = Math.sin(s.ang);
    [[12, 40], [-9, 12], [-36, -9]].forEach(function (p, i) {
      var v = (i - 1) * 120;
      debris.push({ x: s.x, y: s.y, vx: ux * v + (Math.random() - 0.5) * 120 - uy * 40, vy: uy * v - 140 - Math.random() * 90, a: s.ang, va: (i - 1 || 0.6) * (5 + Math.random() * 5), t: 0, life: 1.2, kind: 'blade', from: p[0], to: p[1] });
    });
    for (var i = 0; i < 9; i++) { var an = Math.random() * TAU; chunk(s.x, s.y, Math.cos(an) * (80 + Math.random() * 170), Math.sin(an) * (80 + Math.random() * 170) - 60, 'metal', i % 3 ? '#C3CCEA' : '#FFC93C', 3 + Math.random() * 4); }
  }
  function explode(d) { // boyun kesilir: kafa kopup düşer, boyun yerinde kalır
    d.gone = 0.001;
    d.fx = d.x; d.fy = d.y; d.fa = 0; d.vx = d.side ? d.side * 95 : 55; d.vy = -250; d.va = (d.side || 1) * 4.2;
    var last = phase > 2 && d === heads[2]; if (last) { d.vx = 45; d.vy = 0; d.va = 1.5; }
    for (var i = 0; i < 12; i++) { var an = -Math.PI * Math.random(), v = 90 + Math.random() * 170; chunk(d.x, d.y + 22 * S, Math.cos(an) * v, Math.sin(an) * v, 'scale', i % 2 ? SKIN_L : '#E8746A', (3 + Math.random() * 4) * S); }
    h.ring(d.x, d.y + 22 * S, PAPER, 70); h.shake(12);
    h.tone(1500, 0.09, 0.1, 'sawtooth'); h.tone(90, 0.5, 0.2, 'sine', 0.05); h.tone(784, 0.3, 0.08, 'triangle', 0.15);
    h.score(500, d.x, d.y);
  }

  var CARD = 4.5, card = 0; // giriş kartı bitene kadar dövüş zamanı başlamaz
  var stage = null; // kartta oyundaki ejderhanın kendisi: karanlıktan yavaşça çıkar
  function portrait(light) {
    if (!stage) { stage = document.createElement('canvas'); stage.width = 1080; stage.height = 1020; }
    var g = stage.getContext('2d'); g.setTransform(3, 0, 0, 3, 0, 0); g.clearRect(0, 0, 360, 340);
    [[-1, 76, 172, Math.PI - 0.2, 1.55], [1, 284, 172, 0.2, 1.55], [0, 180, 116, 0, 1.9]].forEach(function (p) {
      var side = p[0], d = { x: p[1], y: p[2], side: side, ang: p[3], open: 0, hurt: 0, kx: 0, blink: 1, hp: 9, dying: 0, neck: [] };
      var sx = 180 + side * 22, mx = side ? 180 + side * 135 : 180, my = side ? 300 : 230;
      for (var i = 0; i <= 12; i++) { var t = i / 12, u = 1 - t; d.neck.push({ x: u * u * sx + 2 * u * t * mx + t * t * p[1], y: u * u * 350 + 2 * u * t * my + t * t * p[2], r: lerp(27, 16, t) }); }
      neck(g, d);
      g.save(); g.translate(d.x, d.y); g.scale(p[4] / S, p[4] / S); d.x = d.y = 0; (side ? sideHead : frontHead)(g, d); g.restore();
    });
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,8,28,' + (1 - light) + ')'; g.fillRect(0, 0, 360, 340);
    g.globalCompositeOperation = 'destination-out'; // boyunlar aşağıda karanlığa karışır
    var fade = g.createLinearGradient(0, 230, 0, 335); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, '#000');
    g.fillStyle = fade; g.fillRect(0, 230, 360, 110);
    g.globalCompositeOperation = 'source-over';
    return stage;
  }
  function trophy() { // bölüm haritasındaki kazanılmış kapak: oyundaki üç kafa, yenik
    var c = document.createElement('canvas'); c.width = 720; c.height = 644;
    var g = c.getContext('2d'); g.scale(2, 2);
    [[-1, 84, 204, Math.PI + 0.22, 1.55], [1, 276, 204, -0.22, 1.55], [0, 180, 130, 0, 2.05]].forEach(function (p) {
      var side = p[0], d = { x: p[1], y: p[2], side: side, ang: p[3], open: 0.55, hurt: 0, kx: 0, blink: 1, hp: 9, dying: 0, dead: true, neck: [] };
      var sx = 180 + side * 24, mx = side ? 180 + side * 120 : 180, my = side ? 300 : 240;
      for (var i = 0; i <= 12; i++) { var t = i / 12, u = 1 - t; d.neck.push({ x: u * u * sx + 2 * u * t * mx + t * t * p[1], y: u * u * 350 + 2 * u * t * my + t * t * p[2], r: lerp(30, 18, t) }); }
      neck(g, d);
      g.save(); g.translate(d.x, d.y); g.scale(p[4] / S, p[4] / S); d.x = d.y = 0; (side ? sideHead : frontHead)(g, d); g.restore();
    });
    return c.toDataURL();
  }
  function intro(g, W, H, font) {
    if (card >= CARD) return;
    function k(a, b) { var v = clamp((card - a) / b, 0, 1); return v * v * (3 - 2 * v); }
    var light = k(2, 1.1), top = Math.max(100, H * 0.4 - 190) + (1 - k(0.6, 2.8)) * 26;
    g.save(); g.globalAlpha = 1 - k(3.9, 0.6);
    g.fillStyle = 'rgba(12,8,28,' + k(0, 0.5) + ')'; g.fillRect(-W, -H, W * 3, H * 3);
    var glow = g.createRadialGradient(W / 2, top + 140, 20, W / 2, top + 140, 230);
    glow.addColorStop(0, 'rgba(201,84,110,' + 0.55 * light + ')'); glow.addColorStop(1, 'rgba(201,84,110,0)');
    g.fillStyle = glow; g.fillRect(0, top - 100, W, 480);
    g.drawImage(portrait(light), W / 2 - 180, top, 360, 340);
    function eye(x, y, r, at, slant) { // karanlıkta açılan göz
      var o = k(at, 0.3), a = 1 - light; if (!o || !a) return;
      g.save(); g.globalAlpha *= a; g.translate(W / 2 - 180 + x, top + y); g.rotate(slant);
      g.shadowColor = '#FFB020'; g.shadowBlur = 24; g.fillStyle = '#FFC93C'; g.beginPath(); g.ellipse(0, 0, r, r * 0.62 * o, 0, 0, TAU); g.fill();
      g.shadowBlur = 0; g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, r * 0.18, r * 0.55 * o, 0, 0, TAU); g.fill();
      g.restore();
    }
    eye(76 - 10, 172 - 11, 9, 0.7, 0.3); eye(284 + 10, 172 - 11, 9, 1.1, -0.3);
    eye(180 - 25.5, 116 - 15, 12, 1.55, 0.3); eye(180 + 25.5, 116 - 15, 12, 1.55, -0.3);
    var a = k(2.7, 0.6);
    if (a) {
      g.globalAlpha *= a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PAPER;
      g.font = '800 72px ' + font; g.fillText('BOSS', W / 2, top + 362);
      g.font = '700 17px ' + font; g.fillStyle = '#FF6B57'; g.fillText('üç başlı ejderha', W / 2, top + 410);
    }
    g.restore();
  }

  function update(dt) {
    if (card < CARD) {
      var was0 = card; card += dt;
      [[0.7, 70], [1.1, 62], [1.55, 52], [2.7, 44]].forEach(function (c) { if (was0 < c[0] && card >= c[0]) { h.tone(c[1], 0.3, 0.16, 'sine'); if (c[0] > 2) h.shake(6); } });
      return;
    }
    if (time < 1.8 && time + dt >= 1.8) { h.shake(10); h.tone(48, 0.45, 0.22, 'sine'); } // yere konma
    time += dt; flashT = Math.max(0, flashT - dt * 3.5);
    if (dieT >= 0) {
      var was = dieT; dieT += dt;
      var at = function (t) { return was < t && dieT >= t; };
      [0.15, 0.55, 0.88].forEach(function (t, i) { if (at(t)) { h.tone(52, 0.3, 0.2, 'sine'); h.shake(4 + i * 3); } }); // kalp atışı
      if (at(1.31)) h.tone(1400, 0.08, 0.07, 'triangle');
      if (at(2.7)) { h.shake(10); [392, 523, 659, 784].forEach(function (f, i) { h.tone(f, 0.7, 0.09, 'triangle', i * 0.1); }); }
    }
    var live = swords.length ? swords.filter(function (s) { return !s.dead; }).length : 0;
    if (time - born > 0.9) spin += dt * (phase === 1 ? -1 : 1) * (0.55 + phase * 0.2 + Math.min(0.2, tier * 0.05) + (SWORDS[Math.min(phase, 2)] - live) * 0.04);
    var cur = current();
    heads.forEach(function (d) {
      d.roam = lerp(d.roam || 0, d === cur && !d.dying && time > 1.4 ? 1 : 0, Math.min(1, dt * 1.8));
      d.cool -= dt; d.hurt = Math.max(0, d.hurt - dt); d.kx *= Math.pow(0.02, dt); d.ky *= Math.pow(0.02, dt);
      d.blink -= dt; if (d.blink < -0.12) d.blink = 1.8 + Math.random() * 3;
      if (d.dying) { d.dying = Math.min(1, d.dying + dt / (phase > 2 ? 1.3 : 0.65)); if (d.dying >= 1 && !d.gone) explode(d); }
      if (d.gone) {
        d.gone += dt;
        var last = phase > 2 && d === heads[2]; // son kafa: kısa donma, sonra yere çakılır
        if (last && d.gone < 0.7) { var k = d.gone / 0.7; d.fx = d.x + 24 * k * k; d.fy = d.y + 7 * k * k; d.fa = 0.14 * k * k; }
        else if (last ? !d.rest : d.gone < 1.6) {
          d.vy += (last ? 520 : 700) * dt; d.fx += d.vx * dt; d.fy += d.vy * dt; d.fa += d.va * dt;
          if (last && d.fy > launchY - 6 && d.vy > 0) {
            d.fy = launchY - 6; var hard = d.vy;
            d.vy *= -0.32; d.vx *= 0.6; d.va *= 0.45; if (hard < 90) d.rest = true;
            h.shake(Math.min(20, hard / 28)); h.tone(48, 0.5, Math.min(0.22, hard / 2000), 'sine'); h.ring(d.fx, d.fy + 14, PAPER, hard / 5);
            for (var j = 0; j < hard / 40; j++) chunk(d.fx + (Math.random() - 0.5) * 70, d.fy + 24, (Math.random() - 0.5) * 320, -60 - Math.random() * 180, 'scale', j % 2 ? '#6B4FA8' : '#4B3380', 4 + Math.random() * 6);
          }
        }
      }
      d.ping = Math.max(0, (d.ping || 0) - dt * 2.5);
      var want = d.side < 0 ? Math.PI - 0.3 : d.side > 0 ? 0.3 : Math.PI / 2;
      if (d.side) want += Math.sin(time * 0.9 + d.side) * 0.18;
      d.ang = turn(d.ang, want, Math.min(1, dt * 7));
      var open = d.dying || d.hurt > 0 ? 0.9 : d === cur ? 0.3 + Math.max(0, Math.sin(time * 2.6)) * 0.3 : 0.08;
      d.open = lerp(d.open, open, Math.min(1, dt * 12));
    });
    if (nextAt && time >= nextAt) { nextAt = 0; forge(); h.say(phase === 2 ? 'son kafa!' : (phase + 1) + '. aşama'); h.tone(392, 0.2, 0.09); h.tone(523, 0.3, 0.09, 'triangle', 0.12); }
    swords.forEach(function (s) {
      s.cool -= dt; s.flash = Math.max(0, s.flash - dt * 3);
      s.vr += (-s.kr * 260 - s.vr * 11) * dt; s.kr += s.vr * dt;
      s.vw += (-s.kw * 140 - s.vw * 7) * dt; s.kw += s.vw * dt;
    });
    heads.forEach(function (d) { // miğfer yerçekimiyle iner, kafaya çarpıp seker
      d.helm = d === cur && !d.dying && !nextAt && time > 1.4; d.lid = d.lid || 0;
      if (!d.dying && (d.guard || (d === cur && capped()))) {
        d.lv = (d.lv || 0) + 34 * dt; d.lid += d.lv * dt;
        if (d.lid >= 1) { d.lid = 1; if (d.lv > 2.5) { d.ky += 11; h.tone(620, 0.06, 0.07, 'square'); h.tone(190, 0.14, 0.09, 'triangle'); d.lv *= -0.28; } else d.lv = 0; }
      } else { d.lv = 0; d.lid = d.dying ? 0 : Math.max(0, d.lid - dt * 4.5); }
    });
    for (var q = booms.length - 1; q >= 0; q--) if ((booms[q].t += dt) > 0.8) booms.splice(q, 1);
    if (cur && phase > 0 && !nextAt && !cur.dying && (fireT -= dt) <= 0) { // 2. aşamadan itibaren alev tükürür
      fireT = phase > 1 ? 1.5 : 2.2; var aim = (Math.random() - 0.5) * 150;
      fires.push({ x: cur.x, y: cur.y + 24 * S, vx: aim, vy: 125 + phase * 35 }); h.tone(130, 0.25, 0.08, 'sawtooth');
    }
    for (var j = fires.length - 1; j >= 0; j--) { var f = fires[j]; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > launchY - 30 || !cur) fires.splice(j, 1); }
    pose(); placeSwords();
    for (var i = debris.length - 1; i >= 0; i--) { var q = debris[i]; q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; if (q.t > q.life) debris.splice(i, 1); }
    for (i = hits.length - 1; i >= 0; i--) { hits[i].t += dt; if (hits[i].t > 0.22) hits.splice(i, 1); }
  }

  function strike(s, b, px, py) {
    var power = b.iron ? 2 : 1;
    s.hp -= power; s.cool = 0.3; s.flash = 1;
    s.vr += 2.4; s.vw += (Math.random() < 0.5 ? -1 : 1) * (7 + power * 3);
    hits.push({ x: px, y: py, t: 0, a: Math.random() * TAU, big: s.hp <= 0 });
    for (var i = 0; i < 5; i++) { var an = Math.atan2(b.vy, b.vx) + (Math.random() - 0.5) * 1.8; chunk(px, py, Math.cos(an) * (90 + Math.random() * 150), Math.sin(an) * (90 + Math.random() * 150), 'metal', i % 2 ? '#F4F7FF' : '#FFC93C', 2 + Math.random() * 2.5); }
    if (s.hp > 0) { var f = s.hp === 2 ? 880 : 660; h.tone(f, 0.12, 0.1, 'square'); h.tone(f * 1.51, 0.22, 0.07, 'triangle', 0.02); h.score(20, s.x, s.y); h.shake(3 + power); return; }
    s.dead = true; shatter(s); h.score(100, s.x, s.y); h.shake(9); h.ring(s.x, s.y, PAPER, 50);
    h.tone(1175, 0.22, 0.11); h.tone(587, 0.4, 0.09, 'triangle', 0.07); h.tone(240, 0.2, 0.08, 'square');
  }

  function wound(d, b) {
    wounded = true; d.hp -= b.iron ? 2 : 1; d.cool = 0.4; d.hurt = 0.4;
    hits.push({ x: (b.x + d.x) / 2, y: (b.y + d.y) / 2, t: 0, a: Math.random() * TAU, big: true });
    h.spark(b.x, b.y, SKIN_L, 7); h.shake(b.iron ? 9 : 6); h.tone(150, 0.16, 0.14, 'square'); h.tone(95, 0.3, 0.12, 'sine');
    if (d.hp > 0) { d.guard = true; h.score(60, d.x, d.y - 20); return; }
    d.hp = 0; d.dying = 0.001; h.tone(70, 0.8, 0.18, 'sawtooth');
    swords.forEach(function (s) { if (!s.dead) { s.dead = true; shatter(s); } });
    phase++;
    if (phase < 3) { nextAt = time + 1.6; h.bonus(4, d.x, d.y); } else dieT = 0;
  }

  function shotEnd() {
    var d = current();
    heads.forEach(function (x) { x.guard = false; });
    miss = wounded ? 0 : miss + 1; wounded = false;
    if (miss < 2 || !d || nextAt || d.hp >= HEAD_HP) return;
    miss = 0; d.hp++; h.ring(d.x, d.y, SKIN_L, 60); h.say('kafa iyileşti!'); h.tone(330, 0.25, 0.1, 'triangle'); h.tone(494, 0.35, 0.09, 'sine', 0.1);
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
    if (b.slip) return; // arada kalan top kılıca da çarpmadan süzülüp düşer
    var br = b.iron ? 11.5 : 9, i, s;
    for (i = fires.length - 1; i >= 0; i--) {
      if (Math.hypot(b.x - fires[i].x, b.y - fires[i].y) > br + 11) continue;
      booms.push({ x: fires[i].x, y: fires[i].y, t: 0 }); h.shake(11); h.tone(62, 0.45, 0.22, 'sine'); h.tone(130, 0.22, 0.12, 'sawtooth'); h.tone(48, 0.3, 0.12, 'square', 0.04);
      for (var k = 0; k < 9; k++) { var an = k / 9 * TAU; chunk(b.x, b.y, Math.cos(an) * (110 + Math.random() * 130), Math.sin(an) * (110 + Math.random() * 130) - 80, 'scale', b.iron ? '#8C97C2' : k % 3 ? PAPER : '#14142B', 3 + Math.random() * 4); }
      fires.splice(i, 1);
      if (!b.iron) { for (var c = debris.length - 9; c < debris.length; c++) debris[c].life = 0.8; b.y = WH + 100; b.trail = []; h.say('topun yandı!'); return; } // balyoz alevi ezer
    }
    for (i = 0; i < swords.length; i++) {
      s = swords[i]; if (s.dead || s.in < 0.9) continue;
      var ux = Math.cos(s.ang), uy = Math.sin(s.ang);
      var t = clamp((b.x - s.x) * ux + (b.y - s.y) * uy, -27, 30);
      var px = s.x + ux * t, py = s.y + uy * t, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), min = br + 8;
      if (d >= min) continue;
      bounce(b, dx / (d || 1), dy / (d || 1) || -1, px, py, min, b.iron ? 0.35 : 0.85, b.iron ? 110 : 200);
      if (s.cool <= 0) strike(s, b, px, py);
    }
    var cur = current();
    heads.forEach(function (d) {
      if (d.dying || b.slip) return; // sıkışan top ejderhanın önünden süzülüp düşer
      var hit = null, r = (d.side ? 22 : 28) * S;
      var list = [{ x: d.x, y: d.y, r: r, head: true }];
      if (d.side) list.push({ x: d.x + Math.cos(d.ang) * 20 * S, y: d.y + Math.sin(d.ang) * 20 * S, r: 13 * S, head: true });
      list = list.concat(d.neck);
      for (var i = 0; i < list.length && !hit; i++) { var c = list[i]; if (Math.hypot(b.x - c.x, b.y - c.y) < c.r + br) hit = c; }
      if (!hit) return;
      if (!hit.head) { if (!(time - b.neckAt < 0.1)) b.necks = (b.necks || 0) + 1; b.neckAt = time; if (b.vy > 0 || b.necks >= 3) { b.slip = true; return; } }
      var dx = b.x - hit.x, dy = b.y - hit.y, n = Math.hypot(dx, dy) || 1;
      bounce(b, dx / n, dy / n, hit.x, hit.y, hit.r + br, b.iron ? 0.3 : hit.head ? 0.65 : 0.45, hit.head ? (b.iron ? 110 : 150) : 60); // boyun sekmeyi emer
      if (!(time - b.knockAt < 0.1)) { b.knockAt = time; b.knocks = (b.knocks || 0) + 1; if (b.knocks >= 5) b.slip = true; }
      if (hit.head && d.cool <= 0) {
        d.kx -= dx / n * 10; d.ky -= dy / n * 10;
        var again = b.struck && b.struck.indexOf(d) >= 0; // bir atış bir kafaya en fazla bir kez hasar verir
        if (d === cur && !again && !nextAt && time > 1 && !capped()) { (b.struck || (b.struck = [])).push(d); wound(d, b); } else { d.cool = 0.3; if (d.guard || (d === cur && capped())) { d.ping = 1; h.tone(990, 0.18, 0.09, 'square'); h.spark(b.x, b.y, '#C3CCEA', 5); } else h.tone(320, 0.08, 0.05, 'square'); }
      } else h.tone(180, 0.05, 0.03, 'sine');
    });
  }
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
    for (i = 5; d.side && i < n.length - 2; i += 2) { // sırt dikenleri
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
    var hi = d.side ? -0.12 : 0.52, lo = d.side ? -0.92 : -0.52;
    if (d.side) shape(g, band(1, 0.34), SKIN_D);
    shape(g, band(hi, lo), BELLY);
    g.strokeStyle = BELLY_D; g.lineWidth = 1.8; g.lineCap = 'butt';
    for (i = 2; i < n.length - 1; i += 2) { // karın plakaları: kenardan kenara, hafif kavisli
      var u = at(i, hi), v = at(i, lo), a = at(i, (hi + lo) / 2), b = at(i - 1, (hi + lo) / 2);
      g.beginPath(); g.moveTo(u[0], u[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, v[0], v[1]); g.stroke();
    }
  }
  function eye(g, x, y, r, closed, angry) {
    if (closed === 'x') { g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); return; }
    if (closed) { g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y + 1); g.stroke(); return; }
    disc(g, x, y, r + 1.6, INK); disc(g, x, y, r, angry ? '#FF6B57' : '#FFC93C');
    g.fillStyle = INK; g.beginPath(); g.ellipse(x + 0.6, y, r * 0.22, r * 0.82, 0, 0, TAU); g.fill();
    disc(g, x - r * 0.35, y - r * 0.38, r * 0.22, PAPER);
  }
  function sideHead(g, d) { // profil: +x burun yönü
    var o = d.open, angry = d.hp <= 2;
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
    eye(g, 5, -8, 5.2, d.dead ? 'x' : d.hurt > 0 || d.blink < 0 || d.dying > 0, angry);
    shape(g, [[-5, -16], [12, -15], [13, -11], [-2, -12]], SKIN_D, 2.5); // kaş
    disc(g, 36, -3, 2.2, INK);
    helm(g, d, true);
    g.restore();
  }
  function frontHead(g, d) {
    var o = d.open, angry = d.hp <= 2, shut = d.dead ? 'x' : d.hurt > 0 || d.blink < 0 || d.dying > 0;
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
    helm(g, d, false);
    g.restore();
  }
  function blade(g, hurt) { // hasar arttıkça çentik ve çatlak artar
    var edge = [[-9, -6], [2, -5.6]];
    if (hurt > 1) edge.push([5, -1], [8, -5.3]);
    if (hurt > 1) edge.push([23, -4.8], [28, -3], [24.5, 0], [28.5, 3.5]); else edge.push([23, -4.8], [35, 0], [23, 4.8]); // uç kopuk
    if (hurt > 0) edge.push([17, 5], [14, 1], [11, 5.2]);
    edge.push([-9, 6]);
    shape(g, edge, '#C3CCEA', 3);
    shape(g, hurt > 1 ? [[-9, -5], [2, -4.6], [5, 0], [8, -4.3], [23, -4], [27, -2.6], [24.5, 0], [-9, 0]] : [[-9, -5], [2, -4.6], [23, -4], [34, 0], [-9, 0]], '#F4F7FF');
    g.strokeStyle = '#8C97C2'; g.lineWidth = 1.500; g.beginPath(); g.moveTo(-6, 0); g.lineTo(22, 0); g.stroke();
  }
  function crack(g, pts) {
    function path() { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); }
    g.lineJoin = 'miter'; path(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
  }
  function sword(g, x, y, ang, hurt, flash, k) {
    g.save(); g.translate(x, y); g.rotate(ang); if (k) g.scale(k, k);
    blade(g, hurt);
    if (hurt > 0) crack(g, [[14, 1], [11, -1.5], [13, -3], [10, -5]]);
    if (hurt > 1) crack(g, [[5, -1], [2, 1.5], [4, 3], [1, 6]]);
    shape(g, [[-24, -3.500], [-12, -3.500], [-12, 3.500], [-24, 3.500]], '#8E3B46', 2.500);
    g.strokeStyle = '#D9807A'; g.lineWidth = 1.500; g.beginPath(); for (var i = -21; i < -13; i += 4) { g.moveTo(i, -3); g.lineTo(i + 2, 3); } g.stroke();
    shape(g, [[-13, -13], [-8, -12, -7, -6], [-7, 6], [-8, 12, -13, 13], [-11, 0, -13, -13]], '#FFC93C', 2.500);
    disc(g, -27.500, 0, 6, INK); disc(g, -27.500, 0, 4.200, '#FFC93C'); disc(g, -9.800, 0, 2.600, '#E5432F');
    if (flash > 0.45) { g.globalAlpha *= (flash - 0.45) * 1.800; shape(g, [[-30, -7], [-13, -15], [-6, -6], [36, 0], [-6, 6], [-13, 15], [-30, 7]], '#FFFFFF'); }
    g.restore();
  }

  /* ---------- Sahne: ay, dağlar, yıkık kale (bir kez çizilir) ---------- */
  var sky = null;
  function paintSky() {
    var k = 3, c = document.createElement('canvas'); c.width = 420 * k; c.height = (WH + 80) * k;
    var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 30 * k, 40 * k);
    var floor = launchY + 52, mid = cy + 70 * S;
    g.fillStyle = BOSS_THEME[0]; g.fillRect(-30, -40, 420, WH + 80);
    function poly(pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
    function star(x, y, r) { poly([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28], '#8E7CC9'); }
    [[24, 122, 4], [62, 164, 2.500], [318, 118, 3], [342, 188, 4.500], [14, 250, 2], [300, 156, 2], [96, 112, 2], [258, 108, 2.500], [350, 290, 2.500], [20, 340, 3]].forEach(function (s) { star(s[0], s[1], s[2]); });
    var mr = RY * 0.86; // kızıl ay
    disc(g, cx, cy - 14, mr, '#B9476A');
    g.save(); g.beginPath(); g.arc(cx, cy - 14, mr, 0, TAU); g.clip();
    disc(g, cx - mr * 0.16, cy - 14 - mr * 0.18, mr * 0.95, '#C9546E');
    [[-0.52, -0.3, 0.17], [0.5, -0.45, 0.11], [0.62, 0.2, 0.2], [-0.66, 0.34, 0.09], [0.1, -0.72, 0.07]].forEach(function (m) { disc(g, cx + m[0] * mr, cy - 14 + m[1] * mr, m[2] * mr, '#B9476A'); });
    g.restore();
    poly([-30, mid + 40, 20, mid - 26, 52, mid + 4, 92, mid - 44, 140, mid + 30, 190, mid + 8, 244, mid + 36, 292, mid - 40, 326, mid - 8, 356, mid - 34, 390, mid + 10, 390, WH + 40, -30, WH + 40], '#3A2866');
    function tower(x, w, y, broken) { // yıkık kule
      var pts = broken ? [x, floor, x, y + 12, x + w * 0.22, y, x + w * 0.4, y + 16, x + w * 0.62, y + 6, x + w * 0.8, y + 24, x + w, y + 18, x + w, floor]
        : [x, floor, x, y, x + w * 0.2, y, x + w * 0.2, y + 9, x + w * 0.4, y + 9, x + w * 0.4, y, x + w * 0.6, y, x + w * 0.6, y + 9, x + w * 0.8, y + 9, x + w * 0.8, y, x + w, y, x + w, floor];
      poly(pts, '#2B1C50');
      g.fillStyle = '#FFC93C'; [[0.5, 40], [0.5, 82]].forEach(function (o, i) { if (i && broken) return; var wx = x + w * o[0] - 3.500, wy = y + o[1]; g.beginPath(); g.moveTo(wx, wy + 13); g.lineTo(wx, wy + 3.500); g.arc(wx + 3.500, wy + 3.500, 3.500, Math.PI, 0); g.lineTo(wx + 7, wy + 13); g.fill(); });
    }
    tower(-14, 44, mid - 4, false); tower(30, 24, mid + 52, true); tower(330, 46, mid + 18, true); tower(304, 26, mid + 66, false);
    var deck = floor - 118; // yıkık kemerli köprü
    function arch(x, w) { g.fillStyle = '#3A2866'; g.beginPath(); g.moveTo(x + 9, floor); g.lineTo(x + 9, deck + 44); g.arc(x + w / 2, deck + 44, w / 2 - 9, Math.PI, 0); g.lineTo(x + w - 9, floor); g.fill(); }
    poly([40, floor, 40, deck, 138, deck, 146, deck + 14, 156, deck + 9, 164, deck + 30, 164, floor], '#2F2059');
    poly([206, floor, 206, deck + 26, 214, deck + 8, 222, deck + 13, 232, deck, 320, deck, 320, floor], '#2F2059');
    arch(46, 56); arch(102, 56); arch(216, 52); arch(266, 52);
    g.fillStyle = '#44307A'; g.fillRect(40, deck, 98, 6); g.fillRect(232, deck, 88, 6);
    function tree(x, y, k) { g.strokeStyle = '#1B1138'; g.lineCap = 'round'; g.lineJoin = 'round'; [[6, [0, 0, 1, -30, -3, -52]], [3.5, [1, -30, 14, -46, 15, -60]], [3, [-1, -40, -14, -50, -17, -64]], [2, [13, -46, 22, -50]]].forEach(function (l) { g.lineWidth = l[0] * k; g.beginPath(); g.moveTo(x + l[1][0] * k, y + l[1][1] * k); for (var i = 2; i < l[1].length; i += 2) g.lineTo(x + l[1][i] * k, y + l[1][i + 1] * k); g.stroke(); }); }
    tree(92, floor - 38, 1.1); tree(276, floor - 34, 0.85);
    poly([-30, floor - 46, 14, floor - 58, 58, floor - 34, 112, floor - 46, 150, floor - 26, 214, floor - 26, 250, floor - 48, 306, floor - 34, 350, floor - 60, 390, floor - 48, 390, WH + 40, -30, WH + 40], '#1F143E');
    g.fillStyle = BOSS_THEME[1]; g.fillRect(-30, floor, 420, WH + 40 - floor); // taş zemin
    g.fillStyle = '#2B1C50'; g.fillRect(-30, floor, 420, 5);
    for (var row = 0; floor + 12 + row * 26 < WH + 40; row++) for (var x = -40 + (row % 2) * 28; x < 390; x += 56) { g.fillStyle = '#1E153B'; g.beginPath(); g.moveTo(x + 4, floor + 12 + row * 26); g.arcTo(x + 52, floor + 12 + row * 26, x + 52, floor + 32 + row * 26, 5); g.arcTo(x + 52, floor + 32 + row * 26, x + 4, floor + 32 + row * 26, 5); g.arcTo(x + 4, floor + 32 + row * 26, x + 4, floor + 12 + row * 26, 5); g.arcTo(x + 4, floor + 12 + row * 26, x + 52, floor + 12 + row * 26, 5); g.fill(); }
    return c;
  }
  function scenery(g) {
    if (!sky) sky = paintSky();
    g.drawImage(sky, -30, -40, 420, WH + 80);
  }

  function marker(g, d) { // sıradaki hedef: kafanın üstünde zıplayan ok
    var y = d.y - (d.side ? 70 : 90) * S + Math.sin(time * 6) * 4;
    var x = d.x + d.side * 18 * S;
    shape(g, [[x - 10, y - 11], [x + 10, y - 11], [x, y + 3]], '#FFC93C', 3);
  }

  function poly(g, p, fill, line, x, y) { shape(g, p.map(function (q) { return q.map(function (v, i) { return (i % 2 ? y : x) + v * S; }); }), fill, line); }
  function oval(g, x, y, rx, ry, c, a) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); g.fill(); }
  function slump() { return dieT < 0 ? 0 : clamp((dieT - 2) / 0.8, 0, 1); } // ölünce gövde çöker
  function wings(g, y) {
    var k = slump();
    [-1, 1].forEach(function (m) {
      g.save(); g.translate(cx + m * 30 * S, y + 24 * S); g.scale(m * S, S); g.rotate(Math.sin(time * 3.2) * 0.14 * (1 - k) + k * 0.75);
      shape(g, [[0, -6], [30, -44, 98, -40], [86, -18, 92, 4], [72, -6, 62, 18], [46, 2, 32, 24], [18, 12, 0, 18]], SKIN_D, 3.5);
      g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
      [[92, 4], [62, 18], [32, 24]].forEach(function (p) { g.moveTo(4, -2); g.quadraticCurveTo(44, -28, p[0], p[1]); }); g.stroke();
      g.restore();
    });
  }
  function body(g, y) { // oturan ejderha: arkada kalçalar, önde göğüs ve patiler
    shape(g, [[cx + 40 * S, y + 58 * S], [cx + 88 * S, y + 82 * S, cx + 112 * S, y + 50 * S], [cx + 96 * S, y + 94 * S, cx + 36 * S, y + 74 * S]], SKIN_D, 3.5); // kuyruk
    [-1, 1].forEach(function (m) { // kalça
      g.fillStyle = SKIN_D; g.strokeStyle = INK; g.lineWidth = 3.5;
      g.beginPath(); g.ellipse(cx + m * 40 * S, y + 46 * S, 23 * S, 28 * S, m * -0.25, 0, TAU); g.fill(); g.stroke();
    });
    poly(g, [[0, -6], [30, -6, 38, 18], [52, 70, 0, 72], [-52, 70, -38, 18], [-30, -6, 0, -6]], SKIN, 3.5, cx, y);
    poly(g, [[0, 4], [20, 4, 25, 26], [34, 62, 0, 64], [-34, 62, -25, 26], [-20, 4, 0, 4]], BELLY, 0, cx, y);
    g.save(); g.clip(); g.strokeStyle = BELLY_D; g.lineWidth = 1.8;
    [20, 34, 48].forEach(function (v) { g.beginPath(); g.moveTo(cx - 36 * S, y + v * S); g.quadraticCurveTo(cx, y + (v + 6) * S, cx + 36 * S, y + v * S); g.stroke(); });
    g.restore();
    [-1, 1].forEach(function (m) { // pati
      var x = m * 40;
      poly(g, [[x - 19, 78], [x - 19, 62, x, 62], [x + 19, 62, x + 19, 78], [x, 82, x - 19, 78]], SKIN, 3.5, cx, y);
      [-11, 0, 11].forEach(function (t) { poly(g, [[x + t - 4, 77], [x + t, 72, x + t + 4, 77], [x + t, 86]], HORN, 2, cx, y); });
    });
  }
  function flesh(g, x, y, a, r) { oval(g, x, y, r * 0.55 + 2.5, r + 2.5, INK, a); oval(g, x, y, r * 0.55, r, '#E8746A', a); oval(g, x, y, r * 0.2, r * 0.36, PAPER, a); }
  function stump(g, d) { var n = d.neck, e = n[n.length - 1], p = n[n.length - 2]; flesh(g, e.x, e.y, Math.atan2(e.y - p.y, e.x - p.x), e.r); }
  function slash(g, d) { // kesik izi: kılıç darbesi gibi parlak bir çizgi
    var k = d.gone ? 1 : clamp((d.dying - 0.55) / 0.4, 0, 1), a = d.gone ? 1 - d.gone / 0.3 : 1;
    if (!k || a <= 0) return;
    var p = d.neck[9], x0 = p.x - 24 * S, y0 = p.y + 6 * S, x1 = x0 + 48 * S * k, y1 = y0 - 12 * S * k;
    g.save(); g.globalAlpha *= a; g.lineCap = 'round';
    [[6, INK], [2.5, PAPER]].forEach(function (w) { g.lineWidth = w[0]; g.strokeStyle = w[1]; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
    g.restore();
  }
  function fallen(g, d) {
    g.save(); g.translate(d.fx, d.fy); g.rotate(d.fa); g.translate(-d.x, -d.y);
    var a = d.side ? d.ang + Math.PI : Math.PI / 2, far = (d.side ? 18 : 28) * S;
    flesh(g, d.x + Math.cos(a) * far, d.y + Math.sin(a) * far, a, 12 * S);
    (d.side ? sideHead : frontHead)(g, d); g.restore();
  }
  function capped() { var open = 1.9 - 0.3 * Math.min(phase, 2); return (time % (open + 1.5)) > open; } // miğfer iner kalkar
  function helm(g, d, side) {
    var lid = d.lid || 0; if (!d.helm && lid < 0.02) return;
    var t = time % (3.4 - 0.3 * Math.min(phase, 2)), open = 1.9 - 0.3 * Math.min(phase, 2), up = Math.max(0, 1 - lid);
    g.save(); g.translate(lid < 0.1 && t > open - 0.35 && t < open ? Math.sin(time * 45) * 2 : 0, -up * (side ? 11 : 20));
    if (side) g.translate(-up * 9, 0);
    g.rotate(-up * (side ? 0.3 : 0) + Math.sin((d.ping || 0) * 22) * 0.12);
    var w = side ? 21 : 31, base = side ? -5 : -6, top = side ? -30 : -43;
    shape(g, [[-w, base], [-w - 1, top, 0, top], [w + 1, top, w, base], [w * 0.45, base + 3], [0, base - 3], [-w * 0.45, base + 3]], '#7D86AD', 3);
    shape(g, [[-w + 5, base - 8], [-w + 5, top + 10, -3, top + 6], [-w * 0.45, top + 16, -w * 0.45, base - 8]], '#AEB7DA');
    if (side) shape(g, [[1, -12], [18, -12], [18, -7], [1, -7]], INK);
    else [-1, 1].forEach(function (m) { shape(g, [[m * 5, -15], [m * 23, -18], [m * 21, -11], [m * 6, -10]], INK); disc(g, m * 13, -13, 1.8, '#FFC93C'); });
    g.strokeStyle = '#4F567C'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, top + 2); g.lineTo(0, base - 5); if (!side) g.stroke();
    [-1, 1].forEach(function (m) { disc(g, m * (w - 5), base - 4, 2.2, INK); });
    g.restore(); g.save(); // boynuzlar kafada sabit kalır
    if (!side) [-1, 1].forEach(function (m) { g.save(); g.scale(m, 1); shape(g, [[10, -22], [34, -30, 32, -56], [46, -30, 23, -10]], HORN, 3); g.restore(); });
    g.restore();
  }
  function fireball(g, f) {
    g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.vy, f.vx));
    shape(g, [[10, 0], [8, 13, -5, 10], [-12, 6], [-26, 7], [-15, 0], [-24, -8], [-10, -6], [8, -13, 10, 0]], '#E5432F', 2.5);
    disc(g, 1, 0, 6.5, '#FFC93C'); g.restore();
  }
  function burst(g, x, y, r, c, rot) {
    g.beginPath(); for (var i = 0; i < 18; i++) { var a = i / 18 * TAU + rot, k = r * (i % 2 ? 0.62 : 1 + (i % 6 ? 0 : 0.25)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill();
  }
  function boom(g, f) { // düz renkli çizgi film patlaması, ardından duman
    var t = f.t;
    if (t > 0.1) for (var i = 0; i < 6; i++) { var a = i / 6 * TAU + 0.4, k = (t - 0.1) / 0.7, d = 14 + 30 * Math.sqrt(k), rr = (14 - (i % 3) * 2) * (1 - k); if (rr < 1) continue; var px = f.x + Math.cos(a) * d, py = f.y + Math.sin(a) * d - k * 26; disc(g, px, py, rr + 2.5, INK); disc(g, px, py, rr, '#8A7FB0'); }
    if (t < 0.28) { var p = outBack(Math.min(1, t / 0.14)) * (t > 0.18 ? 1 - (t - 0.18) / 0.1 : 1); burst(g, f.x, f.y, 36 * p, '#E5432F', 0.2); burst(g, f.x, f.y, 24 * p, '#FF8A3D', 0.7); burst(g, f.x, f.y, 13 * p, '#FFC93C', 0.1); }
  }

  function shadow(g, x, y, ang, hurt) { // kılıcın kendi silueti; tek dolgu, parçalar üst üste koyulaşmaz
    g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha *= 0.25; g.fillStyle = '#0D0820'; g.beginPath();
    var tip = hurt > 1 ? [[23, -6], [29, -4], [25.5, 0], [30, 4], [23, 6]] : [[23, -6], [37, 0], [23, 6]];
    [[-9, -7]].concat(tip, [[-9, 7]]).forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); // namlu
    g.moveTo(-24, -5); g.lineTo(-9, -5); g.lineTo(-9, 5); g.lineTo(-24, 5); g.closePath(); // kabza
    g.moveTo(-14, -14); g.quadraticCurveTo(-7, -13, -6, -6); g.lineTo(-6, 6); g.quadraticCurveTo(-7, 13, -14, 14); g.quadraticCurveTo(-12, 0, -14, -14); g.closePath(); // siper
    g.moveTo(-21.5, 0); g.arc(-27.5, 0, 6, 0, TAU);
    g.fill(); g.restore();
  }
  function drawSwords(g) {
    swords.forEach(function (s) {
      if (s.dead || !s.in ) return;
      var hurt = SWORD_HP - s.hp;
      shadow(g, s.x + 3, s.y + 5, s.ang, hurt);
      sword(g, s.x, s.y, s.ang, hurt, s.flash);
    });
  }

  function draw(g) {
    if (time > 0.15) {
      g.save(); g.globalAlpha = Math.min(1, (time - 0.15) * 4);
      var drop = 1 - clamp((time - 0.15) / 1.65, 0, 1);
      g.translate(0, -drop * drop * (cy + 200));
      var by = cy + 82 * S;
      by += slump() * slump() * 34 * S;
      wings(g, cy + 82 * S + slump() * slump() * 34 * S);
      heads.slice().sort(function (a, b) { return Math.abs(b.side) - Math.abs(a.side); }).forEach(function (d) { neck(g, d); if (d.gone) stump(g, d); });
      body(g, by);
      heads.forEach(function (d, i) {
        if (d.gone) return;
        g.save(); if (d.dying && phase > 2) g.translate(Math.sin(dieT * 55) * 4 * d.dying, 0);
        (d.side ? sideHead : frontHead)(g, d); g.restore();
        
      });
      heads.forEach(function (d, i) { if (d.dying) slash(g, d); if (d.gone && (d.gone < 1.6 || (phase > 2 && i === 2))) fallen(g, d); });
      fires.forEach(function (f) { fireball(g, f); });
      booms.forEach(function (f) { boom(g, f); });
      g.restore();
    }
    var cur = current(); if (cur && !nextAt && time > 2) marker(g, cur);
    drawSwords(g);
    debris.forEach(function (q) {
      g.save(); g.globalAlpha = Math.min(1, (q.life - q.t) * 3);
      g.translate(q.x, q.y); g.rotate(q.a);
      if (q.kind === 'blade') { // kırık kenarlı parça
        g.beginPath(); g.moveTo(q.from - 3, -18); g.lineTo(q.to + 3, -18); g.lineTo(q.to - 3, -4); g.lineTo(q.to + 2, 3); g.lineTo(q.to - 2, 18); g.lineTo(q.from + 2, 18); g.lineTo(q.from - 2, 4); g.lineTo(q.from + 3, -5); g.closePath(); g.clip();
        sword(g, 0, 0, 0, 2, 0);
      } else if (q.kind === 'horn') shape(g, [[-q.r, q.r * 0.500], [0, -q.r * 0.200, q.r * 1.300, -q.r], [q.r * 0.200, q.r * 0.700, -q.r, q.r * 0.500]], q.c, 2.500);
      else if (q.kind === 'eye') { disc(g, 0, 0, q.r + 2, INK); disc(g, 0, 0, q.r, q.c); disc(g, 1, 0, q.r * 0.400, INK); }
      else if (q.kind === 'scale') shape(g, [[-q.r, -q.r * 0.300], [q.r * 0.200, -q.r], [q.r, q.r * 0.200], [-q.r * 0.200, q.r * 0.800]], q.c, 2.500);
      else shape(g, [[-q.r, 0], [q.r * 0.600, -q.r * 0.700], [q.r * 0.200, q.r * 0.800]], q.c, 1.500);
      g.restore();
    });
    hits.forEach(function (q) { // darbe yıldızı
      var k = q.t / 0.22, R = (q.big ? 34 : 24) * (0.500 + k * 0.700), inner = R * 0.220 * (1 - k);
      g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = 1 - k * k;
      var pts = []; for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, r = i % 2 ? inner : R * (i % 4 ? 0.600 : 1); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      shape(g, pts, PAPER, 2); disc(g, 0, 0, R * 0.200 * (1 - k), '#FFC93C'); g.restore();
    });
    if (flashT > 0) { g.fillStyle = 'rgba(255,246,228,' + flashT * 0.450 + ')'; g.fillRect(-40, -40, 440, WH + 80); }
  }

  pose(); placeSwords();
  return {
    trophy: trophy, update: update, intro: intro, busy: function () { return card < CARD || time < 2; }, collide: collide, draw: draw, scenery: scenery, left: left, total: 3, shotEnd: shotEnd,
    state: function () { return { ph: phase, ms: miss, hp: heads.map(function (d) { return d.hp; }), sw: swords.map(function (s) { return s.dead ? 0 : s.hp; }) }; },
    restore: function (v) {
      phase = v.ph; miss = v.ms || 0; if (phase > 0 || v.hp.some(function (n) { return n < HEAD_HP; })) card = CARD; // yarım dövüşte kart tekrarlanmaz
      if (phase > 2) return;
      v.hp.forEach(function (n, i) { heads[i].hp = n; if (!n) { heads[i].dying = 1; heads[i].gone = 9; } });
      forge(); if (v.sw.length === swords.length && v.sw.some(Boolean)) v.sw.forEach(function (n, i) { swords[i].hp = n; swords[i].dead = !n; });
    },
    bars: function () { return ORDER.map(function (i) { return heads[i].hp / HEAD_HP; }); },
    busy: function () { return (dieT >= 0 && dieT < 4) || nextAt > 0 || heads.some(function (d) { return d.dying && !d.gone; }); },
    hits: function (x, y, r) { // yol tahmini için
      return swords.some(function (s) { return !s.dead && Math.hypot(s.x - x, s.y - y) < r + 14; }) || heads.some(function (d) { return !d.dying && Math.hypot(d.x - x, d.y - y) < r + 22 * S; });
    },
    icon: function (g, x, y, k) { // küçük ejderha başı
      g.save(); g.translate(x, y); g.scale(k / S, k / S); frontHead(g, { x: 0, y: 0, side: 0, open: 0, hurt: 0, kx: 0, blink: 1, hp: 9, dying: 0 }); g.restore();
    }
  };
}
