// Top çantası: sağ alttaki çanta düğmesi ve açılınca yaylanarak çıkan top kartları.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4', GOLD = '#FFC93C';
function back(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function box(g, x, y, w, h, r, c, line) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
}
// dükkan ikonuyla aynı dilde: renkli, kalın konturlu deri çanta. open 0-1: kapak kalkar
export function bagIcon(g, open) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(0, -8, 10, Math.PI, TAU); g.stroke(); // sap
  g.strokeStyle = '#B4622D'; g.lineWidth = 3; g.stroke();
  box(g, -18, -8, 36, 26, 8, '#D9843B', 2.5); // gövde
  box(g, -13, 4, 26, 10, 4, '#B4622D', 0);
  g.save(); g.translate(0, -9); g.scale(1, 1 - open * 1.6); // kapak
  g.beginPath(); g.moveTo(-18, 1); g.quadraticCurveTo(-18, -3, -13, -3); g.lineTo(13, -3); g.quadraticCurveTo(18, -3, 18, 1); g.lineTo(17, 9); g.quadraticCurveTo(0, 17, -17, 9); g.closePath();
  g.fillStyle = '#F2A24E'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  box(g, -4.5, 8, 9, 9, 3, GOLD, 2);
  g.restore();
  g.restore();
}
// kartların yeri: kalem sayısına göre ortalanır
export function slots(n, baseY) {
  var w = 96, gap = 10, x = 180 - (n * w + (n - 1) * gap) / 2;
  return Array.apply(null, Array(n)).map(function (_, i) { return { x: x + i * (w + gap), y: baseY - 196, w: w, h: 122 }; });
}
export function hit(n, baseY, p) {
  var list = slots(n, baseY);
  for (var i = 0; i < n; i++) if (p.x >= list[i].x && p.x <= list[i].x + list[i].w && p.y >= list[i].y - 8 && p.y <= list[i].y + list[i].h + 8) return i;
  return -1;
}
// items: [{name, count, on, paint(g)}], t: açılalı geçen süre, out: kapanma süresi (-1 açık)
export function drawTray(g, items, baseY, t, out, font, WH) {
  var shut = out < 0 ? 0 : clamp(out / 0.18), list = slots(items.length, baseY), n = items.length;
  g.fillStyle = 'rgba(20,20,43,' + 0.55 * clamp(t / 0.18) * (1 - shut) + ')'; g.fillRect(-360, -WH, 1080, WH * 3);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  items.forEach(function (it, i) {
    var u = clamp((t - (n - 1 - i) * 0.05) / 0.34); if (!u) return;
    var k = back(u) * (1 - shut), s = list[i], fx = 314, fy = baseY; // kartlar çantanın içinden fırlar
    var cx = fx + (s.x + s.w / 2 - fx) * k, cy = fy + (s.y + s.h / 2 - fy) * k - (it.on ? 8 : 0);
    g.save(); g.translate(cx, cy); g.scale(Math.max(0.05, 0.25 + 0.75 * k), Math.max(0.05, 0.25 + 0.75 * k)); g.rotate((1 - u) * 0.35); g.globalAlpha = clamp(u * 3) * (1 - shut);
    box(g, -48, -55, 96, 122, 24, INK, 0);
    box(g, -48, -61, 96, 122, 24, it.on ? GOLD : PAPER, 3);
    g.fillStyle = 'rgba(20,20,43,.14)'; g.beginPath(); g.ellipse(0, 8, 22, 5, 0, 0, TAU); g.fill();
    g.save(); g.translate(0, -18 + Math.sin(t * 3.2 + i * 1.7) * 2.5); it.paint(g); g.restore();
    g.fillStyle = INK; g.font = '800 14px ' + font; g.fillText(it.name, 0, 27);
    box(g, -22, 38, 44, 18, 9, INK, 0);
    g.fillStyle = PAPER; g.font = '800 12px ' + font; g.fillText('×' + it.count, 0, 47.5);
    g.restore();
  });
}
