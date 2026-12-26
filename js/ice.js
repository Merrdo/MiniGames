// Buz topu küresi ('z'), buz kristalleri, buz kabuğu. p.ice: kabuk; çoğaltıcıda p.ice: kırağılı.
var TAU = Math.PI * 2, INK = '#1B1B2F', PAPER = '#FFF8EC', ICE = '#8FE3FF', DEEP = '#2477C9';
export var ICE_RULES = { from: 101, crystals: 7, radius: 135, speed: 330, frost: [0.25, 0.5] };

function path(g, pts) { g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
function gem(g, x, y, a, len, w) {
  g.save(); g.translate(x, y); g.rotate(a);
  path(g, [[len, 0], [0, w], [-len * 0.6, 0], [0, -w]]); g.fillStyle = ICE; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
  path(g, [[len, 0], [0, -w], [-len * 0.6, 0]]); g.fillStyle = PAPER; g.fill();
  g.restore();
}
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
export function drawCrystals(g, list) {
  list.forEach(function (c) {
    var k = Math.min(1, c.t / c.d), a = at(c, k), b = at(c, Math.max(0, k - 0.22));
    g.strokeStyle = 'rgba(143,227,255,.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.stroke();
    gem(g, a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), 10, 4.5);
  });
}
export function drawOrb(g, p, r, shadow, clock) {
  var k = r / 15, i;
  g.save(); g.translate(p.x, p.y); g.scale(k, k);
  function dot(x, y, rad, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
  dot(3, 5, 15, shadow);
  g.globalAlpha = 0.25 + 0.15 * Math.sin(clock * 3); dot(0, 0, 21, ICE); g.globalAlpha = 1;
  dot(0, 0, 16, INK); dot(0, 0, 13.5, DEEP); dot(-2, -3, 9, '#3E9BE0');
  g.rotate(clock * 0.7); g.strokeStyle = PAPER; g.lineWidth = 1.8; g.lineCap = 'round';
  for (i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -10); g.moveTo(-3, -9); g.lineTo(0, -6); g.lineTo(3, -9); g.stroke(); }
  g.rotate(clock * 0.8);
  for (i = 0; i < 3; i++) { var a = i / 3 * TAU; gem(g, Math.cos(a) * 20, Math.sin(a) * 20, a, 5, 2.8); }
  g.restore();
}
export function drawShell(g, p, r, clock) {
  var age = clock - (p.iceAt || 0); if (age < 0) return;
  var u = Math.min(1, age / 0.3), pop = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2), R = (r + 5) * (1.5 - 0.5 * pop), pts = [], i;
  for (i = 0; i < 8; i++) { var a = i / 8 * TAU + 0.39, m = i % 2 ? 1 : 1.12; pts.push([p.x + Math.cos(a) * R * m, p.y + Math.sin(a) * R * m]); }
  g.save(); g.globalAlpha *= u; g.lineJoin = 'round';
  path(g, pts); g.fillStyle = 'rgba(143,227,255,.42)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); g.strokeStyle = ICE; g.lineWidth = 1.8; g.stroke();
  g.strokeStyle = PAPER; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[3][0] * 0.8 + p.x * 0.2, pts[3][1] * 0.8 + p.y * 0.2); g.lineTo(pts[4][0] * 0.8 + p.x * 0.2, pts[4][1] * 0.8 + p.y * 0.2); g.stroke();
  var glint = (clock * 0.6 + p.x * 0.013) % 2; // ara sıra parıltı
  if (glint < 0.25) gem(g, p.x + R * 0.45, p.y - R * 0.55, -0.8, 6 * Math.sin(glint * 4 * Math.PI), 2);
  g.restore();
}
