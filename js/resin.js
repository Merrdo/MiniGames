// Reçine top ve yapışkan dokusu: top, yapışma lekesi, uzayan reçine ipi. (0,0) ya da dünya koordinatı.
var TAU = Math.PI * 2, INK = '#14142B';
export var AMBER = { deep: '#A84E0B', body: '#F08512', light: '#FFB13B', pale: '#FFE0A0' };
function dot(g, x, y, r, c) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function blob(g, r, t, amp) { // yumuşak, ağır ağır kıpırdayan damla çevresi
  g.beginPath();
  for (var i = 0; i <= 28; i++) {
    var a = i / 28 * TAU, k = 1 + amp * (Math.sin(a * 3 + t * 2.6) * 0.6 + Math.sin(a * 5 - t * 1.9) * 0.4);
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * k, Math.sin(a) * r * k);
  }
  g.closePath();
}
export function paintResin(g, r, t) {
  t = t || 0;
  g.save(); g.lineJoin = 'round';
  blob(g, r, t, 0.075); g.lineWidth = r * 0.3; g.strokeStyle = INK; g.stroke(); g.fillStyle = AMBER.body; g.fill();
  g.save(); blob(g, r, t, 0.075); g.clip();
  dot(g, r * 0.34, r * 0.46, r * 0.92, AMBER.deep); dot(g, -r * 0.06, -r * 0.02, r * 0.82, AMBER.body); // yoğun alt taraf
  dot(g, -r * 0.14, r * 0.12, r * 0.46, AMBER.light); // içten geçen ışık
  dot(g, r * 0.24, -r * 0.12, r * 0.13, AMBER.pale); dot(g, -r * 0.2, r * 0.34, r * 0.08, AMBER.pale); dot(g, r * 0.08, r * 0.16, r * 0.05, AMBER.pale); // hapsolmuş kabarcıklar
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineCap = 'round'; g.lineWidth = r * 0.2;
  g.beginPath(); g.arc(0, 0, r * 0.66, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  dot(g, r * 0.02, -r * 0.68, r * 0.09, '#fff');
  g.restore();
}
// engelin yüzeyine yayılan leke. (x,y): engel merkezi, n: topa bakan yön, grow 0-1, weak: ikinci tutuş
export function splat(g, x, y, r, nx, ny, grow, weak, alpha) {
  if (grow <= 0 || alpha <= 0) return;
  var a = Math.atan2(ny, nx), e = 1 + 2.2 * Math.pow(grow - 1, 3) + 1.2 * Math.pow(grow - 1, 2), wide = (weak ? 0.8 : 1.25) * e;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(a); g.lineCap = 'round';
  function arc(rad, w, span, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, rad, -span, span); g.stroke(); }
  arc(r, 9, wide, INK); arc(r, 5.5, wide, AMBER.body); arc(r + 1, 1.8, wide * 0.6, AMBER.pale);
  [[-1.05, 6, 4], [-0.45, 9, 3], [0.55, 8, 3.400], [1.1, 5, 4.200]].forEach(function (f, i) { // yana sızan parmaklar
    if (weak && i % 2) return;
    var an = f[0] * wide, len = f[1] * e;
    g.strokeStyle = INK; g.lineWidth = f[2] + 3; g.beginPath(); g.moveTo(Math.cos(an) * r, Math.sin(an) * r); g.lineTo(Math.cos(an) * (r - len), Math.sin(an) * (r - len)); g.stroke();
    g.strokeStyle = AMBER.body; g.lineWidth = f[2]; g.stroke();
  });
  g.restore();
}
// engelden topa uzanan reçine ipi: uzadıkça incelir
export function strand(g, x0, y0, x1, y1, w0, w1) {
  var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, px = -dy / d, py = dx / d;
  var neck = Math.max(1, Math.min(w0, w1) * 0.9 - d * 0.14), mx = x0 + dx * 0.5, my = y0 + dy * 0.5;
  g.beginPath();
  g.moveTo(x0 + px * w0, y0 + py * w0);
  g.quadraticCurveTo(mx + px * neck * 0.6, my + py * neck * 0.6, x1 + px * w1, y1 + py * w1);
  g.lineTo(x1 - px * w1, y1 - py * w1);
  g.quadraticCurveTo(mx - px * neck * 0.6, my - py * neck * 0.6, x0 - px * w0, y0 - py * w0);
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = AMBER.body; g.fill();
  g.strokeStyle = AMBER.pale; g.lineWidth = 1.400; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + px * neck * 0.25, my + py * neck * 0.25, x1, y1); g.stroke();
}
export function drip(g, x, y, r) { // damlayan reçine
  if (r <= 0.3) return;
  g.beginPath(); g.moveTo(x, y - r * 2.1); g.quadraticCurveTo(x + r * 1.25, y - r * 0.2, x + r, y); g.arc(x, y, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.25, y - r * 0.2, x, y - r * 2.1);
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = AMBER.body; g.fill(); dot(g, x - r * 0.3, y - r * 0.1, r * 0.26, AMBER.pale);
}
