// Alevli bölümler: yanan hedefler, yağmur barı, alev topu. Çizim ve sabitler burada.
export var FIRE = { need: 0.6, bounces: 3, torch: 3 };
var TAU = Math.PI * 2;
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }
// yuvarlak köklü, ucu dalgalanan alev; a: alevin uzandığı yön
function tongue(g, a, r, len, t, c) {
  var w = Math.sin(t * 9) * r * 0.35, w2 = Math.sin(t * 13 + 2) * r * 0.25;
  g.save(); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, -r);
  g.bezierCurveTo(len * 0.35, -r * 1.15 + w2, len * 0.55, -r * 0.1 + w, len, w);
  g.bezierCurveTo(len * 0.55, r * 0.35 + w, len * 0.3, r * 1.2 + w2, 0, r);
  g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); g.fill(); g.restore();
}
// yanan top: kendi rengi ortada, arkasında tek parça dalgalanan düz alev
function lick(g, x, y, r, t, seed, c) {
  g.fillStyle = c; g.beginPath();
  for (var n = 0; n <= 90; n++) {
    var a = n / 90 * TAU, up = Math.max(0, -Math.sin(a)), s = Math.pow(Math.abs(Math.sin(a * 3.5 + Math.sin(t * 4.2 + seed) * 1.1)), 4);
    var R = r * (1.16 + up * up * (0.15 + 0.95 * s));
    g[n ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R + up * up * Math.sin(t * 8.4 + a * 2 + seed) * r * 0.18, y + Math.sin(a) * R);
  }
  g.fill();
}
export function blaze(g, x, y, r, t, seed, color, shade) {
  if (shade) lick(g, x + 3, y + 5, r, t, seed, shade);
  lick(g, x, y, r, t, seed, '#FF7A2F'); dot(g, x, y, r * 0.9, color);
  g.save(); g.beginPath(); g.arc(x, y, r * 0.9, 0, TAU); g.clip(); g.globalAlpha *= 0.3; dot(g, x, y - r * 0.45, r, color); g.restore();
}
// alev topu: kor çekirdek + dönen çatlaklar; a: kuyruğun yönü
export function torch(g, r, t, a) {
  tongue(g, a, r * 1.28, r * 3.1, t, '#FF6B57');
  tongue(g, a + Math.sin(t * 7) * 0.08, r * 1.04, r * 2.25, t * 1.25 + 2, '#FFC93C');
  dot(g, 0, 0, r, '#7A2418'); dot(g, -r * 0.08, -r * 0.08, r * 0.82, '#B83A24');
  g.save(); g.rotate(t * 2.4); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#FFC93C'; g.lineWidth = r * 0.17;
  for (var i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(r * 0.08, 0); g.lineTo(r * 0.42, r * 0.2); g.lineTo(r * 0.76, r * 0.04); g.stroke(); }
  dot(g, 0, 0, r * (0.22 + Math.sin(t * 8) * 0.04), '#FFF6E4'); g.restore();
}
var img;
export function torchImage() {
  if (!img) { var c = document.createElement('canvas'); c.width = c.height = 160; var g = c.getContext('2d'); g.translate(80, 98); torch(g, 36, 0.3, -Math.PI / 2); img = c.toDataURL(); }
  return img;
}
export function newHeat(pegs) {
  var lit = pegs.some(function (p) { return p.fire; }), safe = pegs.filter(function (p) { return p.type === 'n' && !p.fire; }).length;
  return lit ? { need: Math.ceil(safe * FIRE.need), got: 0, done: false, rain: 0 } : null;
}
function rnd(n) { var v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }
export function drawRain(g, W, H, age) {
  var k = Math.min(1, age * 3, (3 - age) * 1.6);
  if (k <= 0) return;
  g.save(); g.globalAlpha = 0.22 * k; g.fillStyle = '#10213F'; g.fillRect(-W, -H, W * 3, H * 3);
  g.strokeStyle = '#BFE6FF'; g.lineCap = 'round';
  for (var i = 0; i < 130; i++) {
    var far = i % 3, v = 620 + far * 190, x = rnd(i) * (W + 120), y = (rnd(i + 200) * (H + 60) + age * v) % (H + 60) - 30;
    g.globalAlpha = k * (0.3 + far * 0.22); g.lineWidth = 1 + far * 0.6;
    g.beginPath(); g.moveTo(x - y * 0.16, y); g.lineTo(x - y * 0.16 - 3 - far, y + 15 + far * 7); g.stroke();
  }
  g.restore();
}
