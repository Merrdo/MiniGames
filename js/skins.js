// Top kaplamaları: oyun ve dükkan aynı çizimi kullanır. (0,0) merkezli, r yarıçaplı.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

var PAINT = {
  klasik: function (g, r) { dot(g, 0, 0, r, PAPER); },
  iron: function (g, r) { dot(g, 0, 0, r, '#666C85'); dot(g, -r * 0.34, -r * 0.34, r * 0.22, '#C9CEDF'); }, // dükkan resmi
  glue: function (g, r) { // reçine
    var c = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    c.addColorStop(0, '#FFD978'); c.addColorStop(0.55, '#F28C18'); c.addColorStop(1, '#A8480A');
    dot(g, r * 0.55, r * 0.68, r * 0.3, '#C25E0C'); dot(g, -r * 0.78, r * 0.42, r * 0.2, '#D9700F'); dot(g, 0, 0, r, c);
    dot(g, r * 0.25, r * 0.22, r * 0.17, 'rgba(255,226,150,.55)'); dot(g, -r * 0.2, r * 0.48, r * 0.09, 'rgba(255,226,150,.6)');
    dot(g, -r * 0.38, -r * 0.42, r * 0.2, 'rgba(255,255,255,.85)');
  },
  karpuz: function (g, r) {
    dot(g, 0, 0, r, '#2FA45A'); dot(g, 0, 0, r * 0.82, '#E9F7C9'); dot(g, 0, 0, r * 0.68, '#F4533F');
    for (var i = 0; i < 5; i++) { var a = i / 5 * TAU; dot(g, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, r * 0.09, INK); }
  },
  misket: function (g, r) {
    dot(g, 0, 0, r, '#1780D0');
    g.lineCap = 'round'; g.lineWidth = r * 0.3;
    [['#5CE1C6', 0], ['#FFF6E4', TAU / 3], ['#7A3FB5', TAU * 2 / 3]].forEach(function (s) {
      g.strokeStyle = s[0]; g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(Math.cos(s[1]) * r * 0.75, Math.sin(s[1]) * r * 0.75, Math.cos(s[1] + 1.3) * r * 0.68, Math.sin(s[1] + 1.3) * r * 0.68); g.stroke();
    });
  },
  kurabiye: function (g, r) {
    dot(g, 0, 0, r, '#C98A45'); dot(g, -r * 0.08, -r * 0.08, r * 0.84, '#E2A95F');
    [[-0.45, -0.25, 0.17], [0.2, -0.48, 0.14], [0.42, 0.1, 0.18], [-0.12, 0.42, 0.16], [-0.05, -0.02, 0.11]].forEach(function (c) { dot(g, c[0] * r, c[1] * r, c[2] * r, '#5A2E1E'); });
  },
  goz: function (g, r) {
    dot(g, 0, 0, r, PAPER); dot(g, r * 0.2, 0, r * 0.55, '#7FE0C3'); dot(g, r * 0.27, 0, r * 0.31, INK); dot(g, r * 0.13, -r * 0.15, r * 0.12, '#fff');
  },
  gezegen: function (g, r) {
    function ring(from, to) { g.strokeStyle = '#FFC93C'; g.lineWidth = r * 0.2; g.beginPath(); g.ellipse(0, 0, r * 1.38, r * 0.42, -0.35, from, to); g.stroke(); }
    ring(Math.PI, TAU);
    dot(g, 0, 0, r * 0.86, '#FF7A8A'); dot(g, -r * 0.28, -r * 0.3, r * 0.2, '#FFB0B9'); dot(g, r * 0.3, r * 0.34, r * 0.14, '#D9536A');
    ring(0, Math.PI);
  }
};

export function paintBall(g, r, id, outline) {
  g.save();
  (PAINT[id] || PAINT.klasik)(g, r);
  if (outline) {
    g.strokeStyle = INK; g.lineWidth = r * 0.13; g.beginPath(); g.arc(0, 0, id === 'gezegen' ? r * 0.86 : r, 0, TAU); g.stroke();
  }
  g.restore();
}

// balyoz: sade demir top. Balyoz açıkken kaplama desenleri kullanılmaz.
export function paintIron(g, r) {
  g.save();
  dot(g, 0, 0, r * 1.15, INK); dot(g, 0, 0, r, '#666C85'); dot(g, -r * 0.34, -r * 0.34, r * 0.22, '#C9CEDF');
  g.restore();
}

var cache = {};
export function ballImage(id) { // dükkan resimleri için
  if (!cache[id]) {
    var c = document.createElement('canvas'); c.width = c.height = 160;
    var g = c.getContext('2d'); g.translate(80, 80); paintBall(g, 54, id, true);
    if (id === 'klasik') dot(g, -18, -18, 11, '#fff');
    cache[id] = c.toDataURL();
  }
  return cache[id];
}
export function owned() { try { return JSON.parse(localStorage.getItem('sapan-owned')) || []; } catch (e) { return []; } }
// alınmış yetenek dükkandan kapatılıp açılabilir
export function off() { try { return JSON.parse(localStorage.getItem('sapan-off')) || []; } catch (e) { return []; } }
export function active(id) { return owned().indexOf(id) >= 0 && off().indexOf(id) < 0; }
export function skin() { try { return localStorage.getItem('sapan-skin') || 'klasik'; } catch (e) { return 'klasik'; } }

// eskiden kalıcı yetenek olan balyozu almış olana 5 balyoz top verilir (bir kez)
try {
  if (owned().indexOf('hammer') >= 0) {
    localStorage.setItem('sapan-iron', 5);
    localStorage.setItem('sapan-owned', JSON.stringify(owned().filter(function (x) { return x !== 'hammer'; })));
  }
} catch (e) {}
