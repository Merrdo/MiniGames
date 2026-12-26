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
// içeriğin kendi yüzeyindeki buzlanma: hafif buz rengi, kenardan içeri yürüyen kırağı, iki ince buz dalı. k: 0..1
function frost(g, R, k, face) {
  if (k <= 0) return;
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
  g.fillStyle = 'rgba(143,227,255,' + 0.13 * k + ')'; g.fillRect(-R, -R, 2 * R, 2 * R);
  var rim = g.createRadialGradient(0, 0, R * (1 - 0.34 * k), 0, 0, R);
  rim.addColorStop(0, 'rgba(232,250,255,0)'); rim.addColorStop(1, 'rgba(232,250,255,' + 0.7 * k + ')');
  g.fillStyle = rim; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = R * 0.065; g.lineCap = 'round'; g.beginPath();
  (face ? [[-0.55, 0.36]] : [[2.35, 0.48], [-0.55, 0.36]]).forEach(function (f) { // [açı, boy]
    var cx = Math.cos(f[0]), cy = Math.sin(f[0]), len = R * f[1] * k;
    function at(d, side) { return [cx * (R - d) - cy * side, cy * (R - d) + cx * side]; }
    function line(a, b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
    line(at(0, 0), at(len, 0));
    [0.35, 0.68].forEach(function (m) { [-1, 1].forEach(function (side) { line(at(len * m, 0), at(len * (m + 0.2), side * len * 0.24 * (1 - m * 0.4))); }); });
  });
  g.stroke();
  g.restore();
}

// donmuş çoğaltıcı: kırık yüzlü, simetrik olmayan buz kütlesi. Buz alttan yukarı yürür, sonra üstünden bir kez ışık geçer.
var BLOCK = [[-32, 31], [-34, 22], [-28, 17], [-30, 2], [-26, -4], [-27, -17], [-18, -22], [-13, -29], [-2, -27], [8, -31], [18, -24], [20, -20], [28, -12], [26, -2], [31, 8], [28, 17], [35, 23], [32, 31], [21, 34], [8, 31], [-7, 35], [-20, 32]];
var HOLE = [[-20, -3], [-17, -13], [-8, -19], [3, -20], [13, -16], [19, -8], [21, 3], [17, 13], [9, 19], [-3, 21], [-13, 17], [-20, 8]];
function frozenMachine(g, p, k, age) {
  g.scale(k, k);
  function quad(a, b, c, d) { g.quadraticCurveTo(a, b, c, d); }
  function add(pts) { pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
  function body() { g.beginPath(); add(BLOCK); add(HOLE); }
  function face(c, pts) { g.fillStyle = c; path(g, pts); g.fill(); }
  function line(c, w, pts) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
  var u = clamp(age / 0.7), e = u * u * (3 - 2 * u), top = 47 - 81 * e, jag = 1 - e;
  g.save();
  if (u < 1) { // donma cephesi kırık kırık ilerler
    g.beginPath(); add([[-42, 44], [-42, top], [-29, top - 6 * jag], [-18, top + 3 * jag], [-7, top - 4 * jag], [5, top + 5 * jag], [17, top - 5 * jag], [28, top + 2 * jag], [42, top - 3 * jag], [42, 44]]); g.clip();
  }
  frost(g, 21, e, true);
  body(); g.fillStyle = '#BEEEFF'; g.fill('evenodd');
  g.save(); body(); g.clip('evenodd');
  face('#E4F9FF', [[-27, -17], [-13, -29], [-2, -27], [-8, -19], [-17, -13], [-20, -3], [-30, 2]]); // ışık alan yüzler
  face('#E4F9FF', [[-2, -27], [8, -31], [18, -24], [3, -20]]);
  face('#94D8F7', [[28, -12], [26, -2], [31, 8], [28, 17], [17, 13], [21, 3], [19, -8]]); // gölge yüzler
  face('#94D8F7', [[-30, 2], [-20, 8], [-13, 17], [-28, 17]]);
  face('#7CCBF0', [[-34, 22], [-19, 26], [-7, 23], [-7, 35], [-32, 31]]); // taban: kırık ön yüz
  face('#5FB8E8', [[-7, 23], [12, 27], [8, 31], [-7, 35]]);
  face('#7CCBF0', [[12, 27], [35, 23], [32, 31], [21, 34], [8, 31]]);
  line('#FFFFFF', 1.8, [[-34, 22], [-19, 26], [-7, 23], [12, 27], [35, 23]]);
  line('#2477C9', 1.3, [[26, -2], [21, 1], [24, 7], [20, 10]]); // çatlaklar
  line('#2477C9', 1.3, [[-20, 32], [-17, 27], [-21, 23], [-16, 20]]); line('#2477C9', 1, [[-17, 27], [-12, 28]]);
  g.fillStyle = '#FFFFFF'; [[-25, 9, 1.8], [-23, 14, 1], [23, -13, 1.2], [19, 29, 1.6]].forEach(function (b) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); }); // hapsolmuş kabarcık
  var sweep = (age - 0.7) / 0.45;
  if (sweep > 0 && sweep < 1) { var x = -55 + 110 * sweep; face('rgba(255,255,255,.75)', [[x, -36], [x + 11, -36], [x - 9, 38], [x - 20, 38]]); }
  g.restore();
  body(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
  line('#FFFFFF', 2.6, [[-24, -7], [-23, -15], [-17, -19]]);
  [[[-39, 34], [-37, 27], [-31, 29], [-30, 35]], [[29, 35], [32, 29], [39, 30], [38, 35]]].forEach(function (c) { // dipte kopmuş parçalar
    face('#BEEEFF', c); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
  });
  g.restore();
  if (p.hp < 2 || u < 1) return; // boynuzlar buz tepeye varana dek makinenin kendisininkiler
  var long = p.hp === 3, w = long ? 6 : 5.5, h = long ? 15 : 10, bend = long ? -4 : 0;
  [-1, 1].forEach(function (side) {
    g.save(); g.scale(side, 1); g.translate(18, -21); g.rotate(long ? 0.72 : 0.68);
    g.beginPath(); g.moveTo(-w, 0); quad(-w * 0.7, -h * 0.75, bend, -h); quad(w, -h * 0.5, w, 0); quad(0, 3, -w, 0); g.closePath();
    g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 2.5; g.fill(); g.stroke();
    g.restore();
  });
}

// buz kabuğu: içeriğin kendi gövde ölçüsüne oturur (yol, gövde yarıçapı 24 kabul edilerek çizildi)
export function drawShell(g, p, r, clock) {
  var age = clock - (p.iceAt || 0); if (age < 0) return;
  var u = clamp(age / 0.3), o = over(u), bomb = p.type === 'b', R = bomb ? r * 14 / 15 : r, s = R / 24 * (1.3 - 0.3 * o);
  g.save(); g.translate(p.x, p.y + (bomb ? r * 2 / 15 : 0)); g.lineJoin = g.lineCap = 'round'; if (p.type !== 'm') g.globalAlpha *= u;
  if (p.type === 'm') { frozenMachine(g, p, r / 23 * 0.93, age); g.restore(); return; }
  g.scale(s, s);
  frost(g, p.type === 'h' ? 24 * (r + 2) / r : 24, clamp(age / 0.5));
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
