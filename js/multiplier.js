// Çoğaltıcı: içinden top geçince puan topu üretir. Peg alanları: hp = model (1-3), col = kalan hak.
// Bölüm: model. Zor (8'in katı), boss (20'nin katı) ve özel bölümlerde yok; aralık 6'dan 4'e iner.
// 100. bölümden sonra daha sık çıkacak (o bölümler tasarlanırken eklenecek).
export var MULTI = { 13: 1, 18: 1, 23: 1, 31: 2, 37: 1, 43: 2, 49: 2, 55: 2, 61: 3, 66: 2, 71: 3, 77: 3, 83: 2, 87: 3, 91: 3, 95: 3, 99: 3 };
export var MR = 22, CHARGES = 3;
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC', STEP = 37; // petek aralığı
var BODY = ['#2FD4C4', '#9B6BFF', '#FF4D3D']; // modele özel renk: hiçbir topla karışmaz

function between(a, b) { return a + (Math.random() * (b - a + 1) | 0); }
function free(list, x, y, box) {
  if (x < 24 || x > 336 || y < box.top || y > box.bottom) return false;
  return !list.some(function (p) { return !p.dead && Math.hypot(p.x - x, p.y - y) < (p.type === 'm' ? 36 : 33); });
}
// makineye hizalı petek hücreleri: her üretim aynı ızgaraya oturur, dağınıklık olmaz
function cells(m, list, box) {
  var out = [];
  for (var r = -9; r <= 9; r++) for (var q = -12; q <= 12; q++) {
    var x = m.x + (q + r / 2) * STEP, y = m.y + r * STEP * 0.866;
    if ((q || r) && free(list, x, y, box)) out.push({ x: x, y: y, ring: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) });
  }
  return out;
}
// içten dışa, sağlı sollu eşleşerek
function mirrored(m) { return function (a, b) { return a.ring - b.ring || Math.round(Math.abs(a.x - m.x) - Math.abs(b.x - m.x)) || a.y - b.y || a.x - b.x; }; }

// bölümün tam ortasına yerleşir ve çevresini açar
export function addMachine(list, model, box) {
  var x = 180, y = Math.round((box.top + box.bottom) / 2);
  for (var i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - x, list[i].y - y) < (list[i].type === 'n' ? 80 : 44)) list.splice(i, 1);
  list.push({ x: x, y: y, r: MR, type: 'm', hp: model, col: CHARGES, pop: 0, cool: 0 });
}

function put(m, pegs, box, s, type, order) {
  if (!free(pegs, s.x, s.y, box)) return false;
  pegs.push({ x: s.x, y: s.y, r: 15, type: type, hp: type === 'h' ? 2 : 1, col: s.y < (box.top + box.bottom) / 2 ? 2 : 3,
    pop: 0, cool: 0, wait: 0.45 + order * 0.06, from: { x: m.x, y: m.y } });
  return true;
}

export function produce(m, pegs, box) {
  var model = m.hp, made = 0, all = cells(m, pegs, box), spots;
  var count = model === 1 ? between(5, 7) : model === 2 ? between(6, 10) : Math.random() < 0.3 ? between(11, 12) : between(9, 10);
  if (model === 1) { // makineden uzakta tek, sıkı bir öbek: en az dağılan tohum seçilir
    var best = 1e9;
    all.forEach(function (seed) {
      if (seed.ring < 3 || all.length < count) return;
      var d = function (s) { return Math.hypot(s.x - seed.x, s.y - seed.y); };
      var near = all.slice().sort(function (a, b) { return d(a) - d(b); }).slice(0, count);
      var spread = near.reduce(function (n, s) { return n + d(s); }, 0);
      if (spread < best) { best = spread; spots = near; }
    });
  } else if (model === 3) { // engeller alt iki köşeye, simetrik
    var low = all.filter(function (s) { return s.ring === 2 && s.y > m.y + 20; }).sort(mirrored(m));
    for (var h = between(1, 2), i = 0; i < low.length && h; i++) if (put(m, pegs, box, low[i], 'h', 0)) h--;
  }
  if (!spots) { // model 2 dış çemberden, model 3 dibinden başlar
    var first = model === 2 ? 2 : 1;
    spots = all.filter(function (s) { return s.ring >= first; }).sort(mirrored(m));
  }
  spots.forEach(function (s) { if (made < count && put(m, pegs, box, s, 'n', made)) made++; });
}

export function loseCharge(m) { m.col = Math.max(0, m.col - 1); m.pop = 1.4; m.burst = 1; }

// parçalanma: gövde dilimleri savrulur; 3. model ayrıca etrafa puan topu saçar
export function shatter(m, pegs, box, shards, scatter) {
  m.dead = true;
  for (var i = 0; i < 6; i++) {
    var a = (i + 0.5) / 6 * TAU, s = 130 + Math.random() * 90;
    shards.push({ x: m.x, y: m.y, a: i / 6 * TAU, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 110, rot: 0, vr: (Math.random() - 0.5) * 14, t: 0, c: BODY[m.hp - 1] });
  }
  if (!scatter || m.hp !== 3) return;
  var far = cells(m, pegs, box).filter(function (c) { return c.ring >= 3; }), n = between(6, 8);
  for (var k = 0; k < n && far.length; ) if (put(m, pegs, box, far.splice(Math.random() * far.length | 0, 1)[0], 'n', k)) k++;
}

export function drawShards(g, shards) {
  shards.forEach(function (q) {
    g.save(); g.globalAlpha *= Math.min(1, (0.9 - q.t) * 3); g.translate(q.x, q.y); g.rotate(q.rot);
    var cx = Math.cos(q.a + TAU / 12) * 14, cy = Math.sin(q.a + TAU / 12) * 14;
    g.beginPath(); g.moveTo(-cx, -cy); g.lineTo(Math.cos(q.a) * MR - cx, Math.sin(q.a) * MR - cy);
    g.lineTo(Math.cos(q.a + TAU / 6) * MR - cx, Math.sin(q.a + TAU / 6) * MR - cy); g.closePath();
    g.fillStyle = q.c; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
  });
}

// altıgen makine: köşeli gövde, cam hazne (içinde toplar döner), çevresinde hak göstergesi
export function drawMachine(g, p, r, t, clock) {
  function disc(x, y, rad, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, rad), 0, TAU); g.fill(); }
  function hex(x, y, rad, c) {
    g.beginPath(); for (var i = 0; i < 6; i++) g.lineTo(x + Math.cos(i / 6 * TAU) * rad, y + Math.sin(i / 6 * TAU) * rad);
    g.closePath(); g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = rad * 0.2; g.fill(); g.stroke();
  }
  var k = r / MR, model = p.hp, hot = p.burst || 0, body = BODY[model - 1];
  var spin = clock * (0.8 + model * 0.4) + hot * hot * 14, shake = p.die > 0 ? Math.sin(clock * 70) * 3 : 0;
  g.save(); g.translate(p.x + shake, p.y);
  hex(3 * k, 5 * k, r, t[1]);
  for (var j = 0; model > 1 && j < 6; j++) { // 2: ağızlıklar, 3: dikenler
    g.save(); g.rotate(j / 6 * TAU + (model === 3 ? clock * 0.5 : 0));
    g.fillStyle = INK; g.beginPath();
    if (model === 2) g.rect(r * 0.7, -5 * k, r * 0.55 + hot * 5, 10 * k);
    else { g.moveTo(r * 0.7, -6 * k); g.lineTo(r * 1.45 + hot * 5, 0); g.lineTo(r * 0.7, 6 * k); }
    g.fill(); g.restore();
  }
  hex(0, 0, r, INK); hex(0, 0, r - 4 * k, body);
  disc(0, 0, 12.5 * k, INK); disc(0, 0, 10 * k, PAPER);
  for (var i = 0; i < 3; i++) { var b = i / 3 * TAU + spin; disc(Math.cos(b) * 4.8 * k, Math.sin(b) * 4.8 * k, 3.8 * k, [t[2], t[3], body][i]); }
  g.lineCap = 'round'; g.lineWidth = 3.5 * k; // kalan hak: üstte üç ışık
  for (var c = 0; c < CHARGES; c++) { g.strokeStyle = c < p.col ? PAPER : INK; g.beginPath(); g.arc(0, 0, r + 9 * k, -2.45 + c * 0.6, -2.05 + c * 0.6); g.stroke(); }
  if (p.die > 0) { g.strokeStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.7, -5); g.lineTo(-4, 2); g.lineTo(1, -8); g.lineTo(9, 5); g.lineTo(r * 0.7, 2); g.stroke(); }
  g.restore();
}
