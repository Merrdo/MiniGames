// Buz topu küresi ('z'), buz kristalleri, buz kabuğu. p.ice: kabuk; çoğaltıcıda p.ice: kırağılı.
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC', ICE = '#8FE3FF', DEEP = '#2477C9';
export var ICE_RULES = { from: 101, crystals: 7, radius: 135, speed: 330, frost: [0.25, 0.5] };

function path(g, pts) { g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
// Çizim dili bomba ve çoğaltıcıyla aynı: düz renk, mürekkep kontur, tek gölge, tek ışık.
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
function shard(g, x, y, a, size) { // iki tonlu buz parçası
  g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round';
  path(g, [[size, 0], [-size * 0.6, size * 0.6], [-size * 0.6, -size * 0.6]]); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); g.fillStyle = ICE; g.fill();
  path(g, [[size, 0], [-size * 0.6, -size * 0.6], [-size * 0.6, 0]]); g.fillStyle = PAPER; g.fill();
  g.restore();
}
function over(u) { return 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); }
function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
var breaks = []; // kırılan kabukların parçaları
export function shatterIce(p, clock) { breaks.push({ x: p.x, y: p.y, at: clock }); }
function freeze(p, at) { p.ice = 1; p.iceAt = at; }

// kürenin çevresine kristal saçar; en yakınlar hedeflenir, artanlar boşa uçar. Çoğaltıcı önceliklidir.
export function burst(list, orb, pegs) {
  var near = pegs.filter(function (p) { return p !== orb && !p.dead && !p.ice && !(p.wait > 0) && p.type !== 'z' && p.type !== 'q' && Math.hypot(p.x - orb.x, p.y - orb.y) < ICE_RULES.radius; });
  function rank(p) { return p.type === 'm' ? 0 : Math.hypot(p.x - orb.x, p.y - orb.y); }
  near.sort(function (a, b) { return rank(a) - rank(b); });
  for (var i = 0; i < ICE_RULES.crystals; i++) {
    var p = near[i], a = i / ICE_RULES.crystals * TAU + 0.4;
    var to = p || { x: orb.x + Math.cos(a) * 80, y: orb.y + Math.sin(a) * 80 };
    list.push({ x0: orb.x, y0: orb.y, x: to.x, y: to.y, p: p, t: 0, d: Math.max(0.22, Math.hypot(to.x - orb.x, to.y - orb.y) / ICE_RULES.speed), bow: i % 2 ? 22 : -22 });
  }
}
export function fly(list, dt, clock, onHit) {
  for (var i = list.length - 1; i >= 0; i--) {
    var c = list[i];
    if ((c.t += dt) < c.d) continue;
    list.splice(i, 1);
    if (c.p && !c.p.dead) { freeze(c.p, clock); onHit(c.p); }
  }
}
// çoğaltıcı kırağılıysa yeni topların %25-%50'si buzlu gelir
export function frostNew(made, clock) {
  var balls = made.filter(function (p) { return p.type === 'n'; }), f = ICE_RULES.frost;
  var n = Math.round(balls.length * (f[0] + Math.random() * (f[1] - f[0])));
  while (n-- > 0 && balls.length) { var p = balls.splice(Math.random() * balls.length | 0, 1)[0]; freeze(p, clock + (p.wait || 0)); }
}

function at(c, k) { // kavisli yol
  var dx = c.x - c.x0, dy = c.y - c.y0, l = Math.hypot(dx, dy) || 1, s = Math.sin(k * Math.PI) * c.bow;
  return [c.x0 + dx * k - dy / l * s, c.y0 + dy * k + dx / l * s];
}
export function drawCrystals(g, list, clock) {
  list.forEach(function (c) {
    var k = clamp(c.t / c.d), a = at(c, k), b = at(c, Math.max(0, k - 0.18));
    g.strokeStyle = 'rgba(255,248,236,.55)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.stroke();
    shard(g, a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), 9);
  });
  breaks = breaks.filter(function (q) { var t = clock - q.at; return t >= 0 && t < 0.45; });
  breaks.forEach(function (q) {
    var t = clock - q.at, e = 1 - Math.pow(1 - t / 0.45, 3);
    g.save(); g.globalAlpha = clamp((0.45 - t) * 6);
    for (var i = 0; i < 5; i++) { var a = i / 5 * TAU - 1.2; shard(g, q.x + Math.cos(a) * (10 + 24 * e), q.y + Math.sin(a) * (10 + 24 * e) + 120 * t * t, a + t * 6, 7); }
    g.restore();
  });
}
export function drawOrb(g, p, r, shadow, clock) {
  var k = r / 15, i;
  g.save(); g.translate(p.x, p.y); g.scale(k, k);
  dot(g, 3, 5, 15, shadow); dot(g, 0, 0, 16, INK); dot(g, 0, 0, 13.5, ICE);
  g.save(); g.beginPath(); g.arc(0, 0, 13.5, 0, TAU); g.clip();
  g.fillStyle = '#2E8FD0'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.arc(-3, -5, 14, 0, TAU, true); g.fill('evenodd'); g.restore();
  g.rotate(Math.sin(clock * 1.5 + p.x) * 0.3); g.lineCap = 'round';
  [[INK, 4.5], [PAPER, 2]].forEach(function (l) { // konturlu kar tanesi
    g.strokeStyle = l[0]; g.lineWidth = l[1]; g.beginPath();
    for (i = 0; i < 3; i++) { var a = i * TAU / 6 + Math.PI / 2; g.moveTo(Math.cos(a) * -8, Math.sin(a) * -8); g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); }
    g.stroke();
  });
  g.restore();
}
// buz kabuğu: içeriğin kendi gövde ölçüsüne oturur (yol, gövde yarıçapı 24 kabul edilerek çizildi)
export function drawShell(g, p, r, clock) {
  var age = clock - (p.iceAt || 0); if (age < 0) return;
  var u = clamp(age / 0.3), o = over(u), bomb = p.type === 'b', R = bomb ? r * 14 / 15 : r, s = R / 24 * (1.3 - 0.3 * o);
  g.save(); g.translate(p.x, p.y + (bomb ? r * 2 / 15 : 0)); g.lineJoin = g.lineCap = 'round'; g.globalAlpha *= u;
  if (p.type === 'm') { // çoğaltıcının yüzü kapanmaz: başında kırağı takkesi
    g.beginPath(); g.arc(0, 0, r + 1, Math.PI * 1.15, Math.PI * 1.85); g.quadraticCurveTo(0, -r * 0.55, Math.cos(Math.PI * 1.15) * (r + 1), Math.sin(Math.PI * 1.15) * (r + 1));
    g.fillStyle = ICE; g.strokeStyle = INK; g.lineWidth = 2.5; g.fill(); g.stroke(); g.restore(); return;
  }
  g.scale(s, s);
  function curve(c) { g.bezierCurveTo(c[0], c[1], c[2], c[3], c[4], c[5]); }
  function quad(c) { g.quadraticCurveTo(c[0], c[1], c[2], c[3]); }
  g.beginPath(); // dış çizgi: yuvarlak tepe, altta sarkıtlar
  g.moveTo(-28, 0); g.arc(0, 0, 28, Math.PI, 0); quad([28, 14, 20, 20]);
  [[15, 33], [10, 27], [5, 28], [0, 40], [-5, 28], [-10, 27], [-15, 33], [-20, 20]].forEach(function (q) { g.lineTo(q[0], q[1]); });
  quad([-28, 14, -28, 0]); g.closePath();
  g.moveTo(-22, 0); // iç pencere: içeriğin kenarına biner, arada boşluk kalmaz
  quad([-22, 10, -14, 15]); quad([-7, 11, 0, 15]); quad([7, 19, 14, 14]); quad([22, 10, 22, 0]);
  curve([22, -12, 14, -19, 7, -17]); quad([1, -15, -4, -18]); curve([-13, -21, -22, -12, -22, 0]); g.closePath();
  g.fillStyle = '#BEEEFF'; g.fill('evenodd'); g.strokeStyle = INK; g.lineWidth = 2.6 / s; g.stroke();
  g.strokeStyle = '#5FB8E8'; g.lineWidth = 3; g.beginPath(); g.moveTo(25, 3); quad([24, 13, 17, 19]); g.lineTo(14, 28); g.stroke();
  g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-21, -12); quad([-16, -22, -6, -24]); g.stroke();
  g.restore();
}
