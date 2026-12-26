// Buz topu küresi ('z'), buz kristalleri, buz kabuğu. p.ice: kabuk; çoğaltıcıda p.ice: kırağılı.
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC', ICE = '#8FE3FF', DEEP = '#2477C9';
export var ICE_RULES = { from: 101, crystals: 7, radius: 135, speed: 330, frost: [0.25, 0.5] };

function path(g, pts) { g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
// altıgen buz prizması: kökü (x,y), a yönüne uzar; üst yüzü aydınlık
function prism(g, x, y, a, len, w) {
  if (len < 0.5) return;
  g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round';
  path(g, [[0, -w], [len * 0.68, -w * 0.85], [len, 0], [len * 0.68, w * 0.85], [0, w]]); g.fillStyle = ICE; g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke(); g.fill();
  path(g, [[0, -w], [len * 0.68, -w * 0.85], [len, 0], [0, -w * 0.1]]); g.fillStyle = '#E4F9FF'; g.fill();
  path(g, [[0, w * 0.45], [len * 0.7, w * 0.35], [len, 0], [len * 0.68, w * 0.85], [0, w]]); g.fillStyle = '#4FB4E8'; g.fill();
  g.restore();
}
function star(g, x, y, r, a, c) { // dört köşeli parıltı
  if (r <= 0) return;
  var pts = [], i; for (i = 0; i < 8; i++) { var d = i % 2 ? r * 0.22 : r, t = a + i * TAU / 8; pts.push([x + Math.cos(t) * d, y + Math.sin(t) * d]); }
  path(g, pts); g.fillStyle = c || PAPER; g.fill();
}
function flake(g, x, y, r, a) { // altı kollu kar tanesi
  g.save(); g.translate(x, y); g.rotate(a); g.lineCap = 'round';
  for (var i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(-r * 0.25, -r * 0.82); g.lineTo(0, -r * 0.55); g.lineTo(r * 0.25, -r * 0.82); g.stroke(); }
  g.restore();
}
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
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
  list.forEach(function (c, n) {
    var k = clamp(c.t / c.d), a = at(c, k), b = at(c, Math.max(0, k - 0.08)), ang = Math.atan2(a[1] - b[1], a[0] - b[0]), i;
    if (c.t < 0.28) { // küreden çıkan kar tanesi dalgası
      var w = c.t / 0.28;
      g.globalAlpha = (1 - w) * 0.5; g.strokeStyle = PAPER; g.lineWidth = 2.5; flake(g, c.x0, c.y0, 16 + 38 * w, w * 0.6 + n * 0.02); g.globalAlpha = 1;
    }
    for (i = 6; i >= 1; i--) { // incelen kuyruk ve dökülen kırağı
      var t = at(c, Math.max(0, k - i * 0.05));
      g.globalAlpha = (1 - i / 7) * 0.8; dot(g, t[0], t[1], 5 * (1 - i / 7), ICE);
      if (i % 2) star(g, t[0] + Math.sin(i * 7 + n) * 6, t[1] + Math.cos(i * 5 + n) * 6, 3.5, i);
    }
    g.globalAlpha = 0.3; dot(g, a[0], a[1], 11, ICE); g.globalAlpha = 1;
    var bx = a[0] - Math.cos(ang) * 7, by = a[1] - Math.sin(ang) * 7;
    prism(g, bx, by, ang + 2.6, 8, 2.5); prism(g, bx, by, ang - 2.6, 8, 2.5); prism(g, bx, by, ang, 18, 4.5);
    star(g, a[0], a[1], 4 + 2 * Math.sin(clock * 30 + n), clock * 4);
  });
  breaks = breaks.filter(function (q) { var t = clock - q.at; return t >= 0 && t < 0.6; });
  breaks.forEach(function (q) {
    var t = clock - q.at, e = 1 - Math.pow(1 - t / 0.6, 3), i;
    g.save(); g.globalAlpha = clamp((0.6 - t) * 4);
    if (t < 0.12) dot(g, q.x, q.y, 16 + t * 130, 'rgba(228,249,255,' + (1 - t / 0.12) * 0.8 + ')');
    for (i = 0; i < 8; i++) {
      var a = i / 8 * TAU + 0.3, d = 12 + e * (26 + i * 13 % 18), x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d + 130 * t * t;
      prism(g, x, y, a + t * (i % 2 ? 11 : -9), 12 - i % 3 * 2, 4);
    }
    g.restore();
  });
}
export function drawOrb(g, p, r, shadow, clock) {
  var k = r / 15, beat = Math.sin(clock * 3 + p.x), i;
  g.save(); g.translate(p.x, p.y); g.scale(k, k);
  dot(g, 3, 5, 16, shadow);
  var halo = g.createRadialGradient(0, 0, 12, 0, 0, 27); halo.addColorStop(0, 'rgba(143,227,255,' + (0.55 + 0.2 * beat) + ')'); halo.addColorStop(1, 'rgba(143,227,255,0)'); dot(g, 0, 0, 27, halo);
  function orbit(front) { // eğik yörünge: kristaller kürenin arkasından dolanır
    for (var j = 0; j < 3; j++) {
      var a = clock * 1.8 + j * TAU / 3, depth = Math.sin(a);
      if ((depth > 0) !== front) continue;
      var x = Math.cos(a) * 22, y = depth * 8 + Math.cos(a) * 6;
      prism(g, x, y + 4, -Math.PI / 2, 9 + depth * 2, 2.6 + depth * 0.6);
    }
  }
  orbit(false);
  for (i = 0; i < 6; i++) { var a = i / 6 * TAU + 0.52; prism(g, Math.cos(a) * 12, Math.sin(a) * 12, a, 7 + (i % 2) * 2 + beat, 3.5); }
  var glass = g.createRadialGradient(-5, -6, 1, 0, 0, 16); glass.addColorStop(0, '#BDF0FF'); glass.addColorStop(0.45, '#3FA3E6'); glass.addColorStop(1, '#14377A');
  dot(g, 0, 0, 16, INK); dot(g, 0, 0, 14, glass);
  g.globalAlpha = 0.9; prism(g, -2, 7, -1.95, 12, 3); prism(g, 2, 7, -1.15, 11, 3); prism(g, 0, 8, -1.57, 16 + beat, 4); g.globalAlpha = 1; // içteki kristal öbeği
  g.lineCap = 'round'; g.strokeStyle = 'rgba(255,248,236,.85)'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 10.5, Math.PI * 1.05, Math.PI * 1.42); g.stroke();
  for (i = 0; i < 4; i++) { var u = (clock * 0.45 + i / 4) % 1; dot(g, Math.sin(i * 2.4 + clock) * 8, 9 - u * 18, 1.3 * Math.sin(u * Math.PI), PAPER); } // camın içinde kar
  orbit(true);
  star(g, -8, -9, 5 * Math.max(0, Math.sin(clock * 2.2 + p.y)), 0);
  g.restore();
}
export function drawShell(g, p, r, clock) {
  var age = clock - (p.iceAt || 0); if (age < 0) return;
  var u = clamp(age / 0.35), grow = over(u), seed = p.x * 0.37 + p.y * 0.71, i;
  g.save(); g.translate(p.x, p.y); g.lineJoin = g.lineCap = 'round';
  if (age < 0.4) { g.globalAlpha = 1 - age / 0.4; g.strokeStyle = PAPER; g.lineWidth = 2.5; flake(g, 0, 0, r + 6 + age * 50, age * 2); g.globalAlpha = 1; }
  // dipten fışkıran kristaller, sırayla büyür
  [[2.55, 13, 4.5], [0.65, 11, 4], [-2.75, 8, 3], [-0.5, 9, 3.2]].forEach(function (c, j) {
    prism(g, Math.cos(c[0]) * r * 0.7, Math.sin(c[0]) * r * 0.7, c[0], c[1] * over(clamp((age - 0.08 - j * 0.05) / 0.3)), c[2]);
  });
  if (p.type !== 'm') { // yüzeyli buz bloğu; ortası saydam, içerik görünür
    var R = (r + 4) * (1.35 - 0.35 * grow), pts = [];
    for (i = 0; i < 9; i++) { var a = i / 9 * TAU - 1.75, m = 1 + 0.1 * Math.sin(seed + i * 2.6); pts.push([Math.cos(a) * R * m, Math.sin(a) * R * m]); }
    var inner = pts.map(function (q) { return [q[0] * 0.66 - 1, q[1] * 0.66 - 1]; });
    g.globalAlpha = u;
    path(g, pts); g.fillStyle = 'rgba(143,227,255,.26)'; g.fill();
    for (i = 0; i < 9; i++) { // pah yüzeyleri: ışık sol üstten
      var j = (i + 1) % 9, lit = -(pts[i][0] + pts[j][0] + pts[i][1] + pts[j][1]) / (R * 3);
      path(g, [pts[i], pts[j], inner[j], inner[i]]);
      g.fillStyle = lit > 0 ? 'rgba(240,252,255,' + (0.4 + lit * 0.45) + ')' : 'rgba(46,140,212,' + (0.4 - lit * 0.3) + ')'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.stroke();
    }
    path(g, pts); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    g.save(); path(g, pts); g.clip(); // ara ara üstünden geçen ışık
    var sweep = ((clock * 0.55 + seed * 0.11) % 2.4) * R * 3 - R * 1.8;
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(sweep + R * 0.6, -R * 1.3); g.lineTo(sweep - R * 0.6, R * 1.3); g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(R * 0.15, R * 0.6); g.lineTo(R * 0.34, R * 0.34); g.lineTo(R * 0.62, R * 0.3); g.moveTo(R * 0.34, R * 0.34); g.lineTo(R * 0.3, R * 0.1); g.stroke(); // çatlak damarı
  } else { // çoğaltıcıda yüz kapanmaz: tepesinde kırağı başlığı
    g.globalAlpha = u; g.beginPath(); g.arc(0, 0, r + 1, Math.PI * 1.08, Math.PI * 1.92);
    for (i = 3; i >= -3; i--) g.quadraticCurveTo(i * r * 0.24 + r * 0.12, -r * 0.45, i * r * 0.24, -r * (i % 2 ? 0.66 : 0.78));
    g.closePath(); g.fillStyle = '#E4F9FF'; g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.fill();
  }
  [-0.42, 0.02, 0.44].forEach(function (x, j) { // sarkıtlar ve damla
    prism(g, x * r, r * (p.type === 'm' ? 0.85 : 0.95), Math.PI / 2, (j === 1 ? 10 : 6) * u, 2.6);
  });
  var drip = (clock * 0.5 + seed * 0.07) % 1.8; if (drip < 0.5) dot(g, 0.02 * r, r + 10 + drip * drip * 60, 1.8 * (1 - drip * 2), ICE);
  star(g, r * 0.55, -r * 0.7, 6 * Math.max(0, Math.sin(clock * 2.4 + seed)) * u, clock);
  g.restore();
}
