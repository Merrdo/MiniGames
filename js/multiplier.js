// Çoğaltıcı: içinden top geçince puan topu üretir. Peg alanları: hp = model (1-3), col = kalan hak.
export var MULTI = { 13: 1, 19: 1, 28: 2, 37: 2, 45: 3, 59: 3, 77: 3 }; // bölüm: model
export var MR = 19, CHARGES = 3;
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC';

function between(a, b) { return a + (Math.random() * (b - a + 1) | 0); }
function free(list, x, y, gap, box) {
  if (x < 26 || x > 334 || y < box.top || y > box.bottom) return false;
  return !list.some(function (p) { return !p.dead && Math.hypot(p.x - x, p.y - y) < (p.type === 'm' ? gap + 6 : gap); });
}
function ring(x, y, r, n, turn) {
  var out = [];
  for (var i = 0; i < n; i++) out.push([x + Math.cos(i / n * TAU + turn) * r, y + Math.sin(i / n * TAU + turn) * r]);
  return out;
}

// bölümün ortasına yerleştirir; altında kalan normal toplar kaldırılır
export function addMachine(list, model, box) {
  var mid = (box.top + box.bottom) / 2, at = null, best = 1e9;
  list.forEach(function (p) { var d = Math.hypot(p.x - 180, p.y - mid); if (p.type === 'n' && d < best) { best = d; at = p; } });
  if (!at) return;
  var x = at.x, y = at.y;
  for (var i = list.length - 1; i >= 0; i--) if (list[i].type === 'n' && Math.hypot(list[i].x - x, list[i].y - y) < 36) list.splice(i, 1);
  list.push({ x: x, y: y, r: MR, type: 'm', hp: model, col: CHARGES, pop: 0, cool: 0 });
}

// Yeni parçaları pegs'e ekler; her biri sırayla makineden fırlar (wait saniye sonra yerine konar).
export function produce(m, pegs, box) {
  var model = m.hp, made = 0, spots = [], turn = Math.random() * TAU;
  var count = model === 1 ? between(5, 7) : model === 2 ? between(6, 10) : Math.random() < 0.3 ? between(11, 12) : between(9, 10);
  function put(x, y, type, gap) {
    if (!free(pegs, x, y, gap, box)) return false;
    pegs.push({ x: x, y: y, r: 15, type: type, hp: type === 'h' ? 2 : 1, col: y < (box.top + box.bottom) / 2 ? 2 : 3,
      pop: 0, cool: 0, wait: 0.45 + made * 0.07, from: { x: m.x, y: m.y } });
    made++; return true;
  }
  if (model === 3) { // önce engel: makinenin sapana bakan tarafı
    var blocks = between(1, 2), placed = 0;
    [90, 55, 125, 20, 160, 270].forEach(function (deg) {
      var a = deg * Math.PI / 180;
      if (placed < blocks && put(m.x + Math.cos(a) * 54, m.y + Math.sin(a) * 54, 'h', 31)) placed++;
    });
    made = placed;
  }
  var total = made + count;
  if (model === 1) { // tek öbek: makineden uzakta, en boş nokta
    var bestSpots = [];
    for (var cx = 70; cx <= 290; cx += 44) for (var cy = box.top + 40; cy <= box.bottom - 30; cy += 40) {
      if (Math.hypot(cx - m.x, cy - m.y) < 95) continue;
      var near = [[cx, cy]].concat(ring(cx, cy, 33, 6, 0), ring(cx, cy, 64, 12, 0.26))
        .filter(function (s) { return free(pegs, s[0], s[1], 31, box); });
      if (near.slice(0, count).length > bestSpots.length) bestSpots = near.slice(0, count);
    }
    spots = bestSpots;
  } else if (model === 2) { // halka, çarpı ya da iki yay
    var shape = between(0, 2);
    if (shape === 0) spots = ring(m.x, m.y, 58, 10, turn);
    else if (shape === 1) [46, 80, 114].forEach(function (r) { spots = spots.concat(ring(m.x, m.y, r, 4, Math.PI / 4)); });
    else for (var i = -2; i <= 2; i++) spots.push([m.x + i * 33, m.y - 50 - (4 - i * i) * 6], [m.x + i * 33, m.y + 50 + (4 - i * i) * 6]);
  } else spots = ring(m.x, m.y, 50, 9, turn).concat(ring(m.x, m.y, 84, 14, turn));
  // yer yetmezse halkalar genişler, böylece en az 5 top çıkar
  for (var r = 50; r <= 290; r += 24) spots = spots.concat(ring(m.x, m.y, r, Math.round(r / 6), turn));
  [34, 31].forEach(function (gap) { spots.forEach(function (s) { if (made < total) put(s[0], s[1], 'n', gap); }); });
}

export function drawMachine(g, p, r, t, clock) {
  function disc(x, y, rad, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, rad), 0, TAU); g.fill(); }
  var k = r / MR, model = p.hp, hot = p.burst || 0;
  var body = [PAPER, t[2], INK][model - 1], mark = model === 3 ? PAPER : INK, bead = [t[3], PAPER, '#FF5A45'][model - 1];
  var spin = clock * (0.5 + model * 0.35) + hot * hot * 14;
  g.save(); g.translate(p.x, p.y);
  disc(3 * k, 5 * k, r, t[1]);
  if (model === 3) for (var j = 0; j < 8; j++) { var a = j / 8 * TAU - spin * 0.6; disc(Math.cos(a) * r, Math.sin(a) * r, 4.2 * k, INK); }
  disc(0, 0, r, INK); disc(0, 0, r - 2.5 * k, body);
  for (var i = 0; i < model + 1; i++) { var b = i / (model + 1) * TAU + spin; disc(Math.cos(b) * 10.5 * k, Math.sin(b) * 10.5 * k, 3.4 * k, bead); }
  g.strokeStyle = mark; g.lineWidth = 3 * k; g.lineCap = 'round'; g.beginPath(); // ×
  g.moveTo(-4 * k, -4 * k); g.lineTo(4 * k, 4 * k); g.moveTo(4 * k, -4 * k); g.lineTo(-4 * k, 4 * k); g.stroke();
  for (var c = 0; c < CHARGES; c++) disc((c - 1) * 8 * k, r + 8 * k, 2.8 * k, c < p.col ? PAPER : t[1]); // kalan hak
  g.restore();
}
