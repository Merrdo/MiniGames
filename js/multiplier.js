// Çoğaltıcı: içinden top geçince puan topu üretir. Peg alanları: hp = model (1-3), col = kalan hak.
// Bölüm: model. Zor (8'in katı), boss (20'nin katı) ve özel bölümlerde yok; aralık 6'dan 4'e iner.
// 100. bölümden sonra daha sık çıkacak (o bölümler tasarlanırken eklenecek).
export var MULTI = { 13: 1, 18: 1, 23: 1, 31: 2, 37: 1, 43: 2, 49: 2, 55: 2, 61: 3, 66: 2, 71: 3, 77: 3, 83: 2, 87: 3, 91: 3, 95: 3, 99: 3 };
export var MR = 23, CHARGES = 3;
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC', STEP = 43; // petek aralığı
var BODY = ['#7A55D9', '#C9367F', '#D92A2F']; // modele özel renk: hiçbir topla karışmaz

function between(a, b) { return a + (Math.random() * (b - a + 1) | 0); }
function free(list, x, y, box) {
  if (x < 24 || x > 336 || y < box.top || y > box.bottom) return false;
  return !list.some(function (p) { return !p.dead && Math.hypot(p.x - x, p.y - y) < (p.type === 'm' ? 43 : 36); });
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
  for (var i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - x, list[i].y - y) < (list[i].type === 'n' ? 80 : 46)) list.splice(i, 1);
  list.push({ x: x, y: y, r: MR, type: 'm', hp: model, col: CHARGES, pop: 0, cool: 0 });
}

function put(m, pegs, box, s, type, order) {
  if (!free(pegs, s.x, s.y, box)) return false;
  pegs.push({ x: s.x, y: s.y, r: 15, type: type, hp: type === 'h' ? 2 : 1, col: s.y < (box.top + box.bottom) / 2 ? 2 : 3,
    pop: 0, cool: 0, wait: 0.42 + order * 0.07, from: { x: m.x, y: m.y } });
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
  spots.concat(cells({ x: m.x + STEP / 2, y: m.y + STEP * 0.29 }, pegs, box).sort(mirrored(m)))
    .forEach(function (s) { if (made < count && put(m, pegs, box, s, 'n', made)) made++; });
}

export function loseCharge(m) { m.col = Math.max(0, m.col - 1); m.pop = 1.4; m.burst = 1; }

// parçalanma: gövde dilimleri savrulur; 3. model ayrıca etrafa puan topu saçar
export function shatter(m, pegs, box, shards, scatter) {
  m.dead = true;
  shards.push({ x: m.x, y: m.y, c: BODY[m.hp - 1], t: 0 });
  if (!scatter || m.hp !== 3) return;
  var far = cells(m, pegs, box).filter(function (c) { return c.ring >= 3; }), n = between(6, 8);
  for (var k = 0; k < n && far.length; ) if (put(m, pegs, box, far.splice(Math.random() * far.length | 0, 1)[0], 'n', k)) k++;
}

function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
function fang(g, x, y, w, h) { g.fillStyle = PAPER; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.closePath(); g.fill(); }

// fırlatma: ağzından düz ve hızlı çıkar, iz bırakır, yerine oturur. k: 0..1
export function drawEject(g, from, p, k, paint) {
  var e = 1 - Math.pow(1 - k, 3), x = from.x + (p.x - from.x) * e, y = from.y + (p.y - from.y) * e;
  var tail = Math.max(0, e - 0.35 * (1 - k));
  g.strokeStyle = 'rgba(255,248,236,' + 0.55 * (1 - k) + ')'; g.lineCap = 'round'; g.lineWidth = 16 * (1 - k) + 2;
  g.beginPath(); g.moveTo(from.x + (p.x - from.x) * tail, from.y + (p.y - from.y) * tail); g.lineTo(x, y); g.stroke();
  paint({ x: x, y: y, r: 15, pop: 0.3 + 0.7 * e, type: p.type, hp: p.hp, col: p.col });
}

// patlama: beyaz çakma, mürekkep sıçraması, gövde damlaları, dişler ve fırlayan göz. t: saniye
export function drawBurst(g, x, y, color, t) {
  if (t < 0 || t > 0.9) return;
  var e = 1 - Math.pow(1 - Math.min(1, t / 0.45), 3), fade = Math.min(1, (0.9 - t) * 3);
  g.save(); g.globalAlpha *= fade;
  for (var i = 0; i < 11; i++) {
    var a = i / 11 * TAU + 0.3, far = (38 + (i * 29 % 40)) * e, r = (9 - i % 4 * 1.6) * (1 - t * 0.6), px = x + Math.cos(a) * far, py = y + Math.sin(a) * far + 90 * t * t;
    g.strokeStyle = INK; g.lineWidth = r * 1.1 * (1 - e); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(px, py); g.stroke();
    dot(g, px, py, r + 2, INK); dot(g, px, py, r, color);
  }
  for (var j = -1; j <= 1; j++) { g.save(); g.translate(x + j * 90 * t, y - 130 * t + 260 * t * t + Math.abs(j) * 8); g.rotate(j * t * 11 + t * 4); fang(g, 0, -5, 5, 11); g.restore(); }
  var ey = y - 190 * t + 340 * t * t; dot(g, x + 34 * t, ey, 9, INK); dot(g, x + 34 * t, ey, 7, PAPER); dot(g, x + 34 * t + 2, ey + 2, 3, INK);
  g.restore();
  if (t < 0.12) dot(g, x, y, MR + t * 200, 'rgba(255,248,236,' + (1 - t / 0.12) + ')');
}
export function drawShards(g, shards) { shards.forEach(function (q) { drawBurst(g, q.x, q.y, q.c, q.t); }); }

// hırçın yaratık: tek göz topu izler, dişleri kalan haktır (her geçişte biri düşer). 3. model boynuzlu
export function drawMachine(g, p, r, t, clock) {
  var k = r / MR, model = p.hp, hot = p.burst || 0, body = BODY[model - 1];
  var wob = Math.sin((1 - hot) * 16) * hot * hot * 0.25, breathe = Math.sin(clock * 3 + p.x) * 0.025;
  g.save(); g.translate(p.x + (p.die > 0 ? Math.sin(clock * 70) * 3 : 0), p.y); g.scale(k * (1 + wob + breathe), k * (1 - wob - breathe));
  dot(g, 3, 5, MR, t[1]);
  if (model === 3) [-1, 1].forEach(function (s) { g.fillStyle = INK; g.beginPath(); g.moveTo(s * 7, -19); g.quadraticCurveTo(s * 22, -22, s * 21, -31); g.quadraticCurveTo(s * 25, -17, s * 18, -11); g.fill(); });
  dot(g, 0, 0, MR, INK); dot(g, 0, 0, MR - 3, body);
  var look = p.look ? Math.atan2(p.look.y - p.y, p.look.x - p.x) : Math.sin(clock * 0.9) * 2 + 1.6;
  dot(g, 0, -5, 9.5, INK); dot(g, 0, -5, 7.5, PAPER);
  g.fillStyle = INK; g.beginPath(); g.ellipse(Math.cos(look) * 3, -5 + Math.sin(look) * 2.5, hot > 0.4 ? 4.5 : 2.2, 4.5, 0, 0, TAU); g.fill();
  var brow = model === 1 ? 1 : 4.5; // kaş: model büyüdükçe çatılır
  g.fillStyle = body; g.beginPath(); g.moveTo(-12, -16); g.lineTo(12, -16); g.lineTo(12, -10 - brow); g.lineTo(0, -10); g.lineTo(-12, -10 - brow); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-11, -10 - brow); g.lineTo(0, -10); g.lineTo(11, -10 - brow); g.stroke();
  var open = 7 + hot * 5 + (p.die > 0 ? 3 : 0);
  g.fillStyle = INK; g.beginPath(); g.moveTo(-13, 7); g.quadraticCurveTo(0, 10, 13, 7); g.quadraticCurveTo(0, 9 + open * 1.7, -13, 7); g.fill();
  for (var c = 0; c < CHARGES; c++) if (c < p.col) fang(g, (c - 1) * 7, 8.3, 3, 5.5);
  g.restore();
}
