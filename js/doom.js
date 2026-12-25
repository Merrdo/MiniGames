// Kayıp ekranındaki kuru kafanın bölüme özel sahneleri. t: kayıptan beri geçen saniye.
//   'plain' sade kuru kafa · 'hard' gözlerinden alev fışkırır · 'boss' ejderhanın kılıcı saplanıp kafayı yarar
// Her şey t'den hesaplanır (saklanan parçacık yok). Koordinatlar kuru kafanın merkezine göredir.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
var IGNITE = 2.05, HIT = 2.3;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smooth(k) { k = clamp(k); return k * k * (3 - 2 * k); }
function back(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
function rnd(i) { var v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); }

export var DOOM = {
  plain: { done: 2.9, cues: [] },
  hard: { done: 3.3, cues: [ // [an, frekans, süre, ses, tür, sarsıntı]
    [1.75, 160, 0.1, 0.08, 'square', 2], [IGNITE, 62, 0.6, 0.22, 'sine', 12], [IGNITE + 0.04, 70, 0.4, 0.14, 'sine', 0]] },
  boss: { done: 3.4, cues: [
    [HIT - 0.22, 1400, 0.1, 0.1, 'triangle', 0], [HIT, 150, 0.3, 0.2, 'square', 16], [HIT + 0.05, 1400, 0.2, 0.12, 'triangle', 0], [HIT + 0.42, 70, 0.3, 0.14, 'sine', 5]] }
};

function disc(g, x, y, r, c) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function glow(g, x, y, r, rgb, a) {
  if (a <= 0 || r <= 0) return;
  var f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, 'rgba(' + rgb + ',' + Math.min(1, a) + ')'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
  disc(g, x, y, r, f);
}

/* ---------- Alev ---------- */
var FIRE = ['#C92F22', '#FF6B33', '#FFC93C', '#FFF1B8'];
// tabanı (x,y), ang yönünde uzayan, ucu kıvrılan üç-dört katlı alev dili
function tongue(g, x, y, ang, len, wide, t, seed, layers) {
  if (len <= 1) return;
  g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2); // yerel: alev yukarı (-y)
  for (var i = 0; i < (layers || 4); i++) {
    var k = 1 - i * 0.23, L = len * k * (1 + Math.sin(t * 13 + seed * 7 + i) * 0.09), w = wide * k;
    var sway = Math.sin(t * 9 + seed * 5 + i * 0.7) * wide * 0.55, mid = Math.sin(t * 15 + seed * 3) * wide * 0.3;
    g.fillStyle = FIRE[i]; g.beginPath(); g.moveTo(sway, -L);
    g.bezierCurveTo(sway * 0.2 + w * 0.2 + mid, -L * 0.62, w * 1.25, -L * 0.3, w, 0);
    g.bezierCurveTo(w * 0.85, w * 0.95, -w * 0.85, w * 0.95, -w, 0);
    g.bezierCurveTo(-w * 1.25, -L * 0.3, -w * 0.2 + mid, -L * 0.62, sway, -L);
    g.fill();
  }
  g.restore();
}
function embers(g, t, start, n, spread, y0, height) { // yükselip sönen korlar
  for (var i = 0; i < n; i++) {
    var life = 1.1 + rnd(i) * 1.1, u = (t - start - rnd(i + 3) * life) / life;
    if (u < 0) continue;
    u %= 1;
    var x = (rnd(i + 7) - 0.5) * spread + Math.sin(u * 6 + i) * 9;
    disc(g, x, y0 - u * height, (1.4 + rnd(i + 11) * 2.4) * (1 - u), i % 3 ? '#FFB03A' : '#FFF1B8');
  }
}

function hard(g, t, face) {
  var lit = t - IGNITE, warm = clamp(lit / 0.5), pre = clamp((t - 1.7) / (IGNITE - 1.7));
  var tremble = lit < 0 ? pre * pre * 3 : 0, kick = lit >= 0 ? Math.max(0, 1 - lit / 0.45) : 0;
  g.translate(Math.sin(t * 73) * tremble, Math.cos(t * 61) * tremble + Math.sin(kick * Math.PI) * 8);
  if (lit >= 0) { // arkadaki hale ve ateş tacı
    glow(g, 0, -12, 138 + Math.sin(t * 7) * 6, '255,110,40', 0.55 * warm);
    var rise = back(clamp(lit / 0.55));
    for (var i = 0; i < 11; i++) {
      var a = Math.PI * (0.94 + i / 10 * 1.12), len = (30 + 24 * rnd(i) + (i === 5 ? 18 : 0)) * rise;
      tongue(g, Math.cos(a) * 41, -10 + Math.sin(a) * 41, -Math.PI / 2 + (a - Math.PI * 1.5) * 0.45, len, 13, t, i);
    }
  }
  face({ socket: pre > 0 ? 'rgb(' + Math.round(20 + 120 * pre) + ',20,' + Math.round(43 - 20 * pre) + ')' : INK,
    chatter: lit > 0.75 && (lit % 1.6) < 0.5 ? Math.abs(Math.sin(lit * 25)) * 6 : 0 }); // ara ara kahkaha
  if (pre <= 0) return;
  [-21, 21].forEach(function (x, n) {
    var side = n ? 1 : -1;
    glow(g, x, -6, 14 + 12 * pre + 8 * kick, '255,150,40', 0.9 * pre);
    if (lit < 0) { disc(g, x, -6, 6 * pre + Math.sin(t * 40 + n) * 1.5, '#FFC93C'); return; }
    // fışkırma: iki gözden dışa ve yukarı uzun jet, sonra sakin göz alevine iner
    var jet = lit < 0.12 ? lit / 0.12 : Math.max(0, 1 - smooth((lit - 0.3) / 0.45));
    tongue(g, x, -6, -Math.PI / 2 + side * 1.12, 150 * jet, 15 * jet, t, n + 20);
    tongue(g, x, -6, -Math.PI / 2 + side * 0.5, 96 * jet, 11 * jet, t, n + 30);
    tongue(g, x + side * 2, -3, -Math.PI / 2 + side * 0.34, (36 + Math.sin(t * 8 + n * 2) * 7) * warm, 11, t, n + 40);
    disc(g, x, -5, 5.5 + Math.sin(t * 21 + n * 3), '#FFF1B8'); // göz bebeği
  });
  if (lit >= 0) {
    if (lit < 0.55) { g.strokeStyle = 'rgba(255,200,90,' + (1 - lit / 0.55) + ')'; g.lineWidth = 10 * (1 - lit / 0.55); g.beginPath(); g.arc(0, -6, 30 + 180 * (1 - Math.pow(1 - lit / 0.55, 3)), 0, TAU); g.stroke(); }
    embers(g, t, IGNITE, 26, 190, 26, 150);
  }
}

/* ---------- Ejderhanın kılıcı ---------- */
var CUT = [[2, -82], [-2, -54], [12, -45], [7, -31], [24, -25], [33, -15], [47, -18], [80, -8]]; // yarık çizgisi
var ENTRY = [17, -33], ANG = Math.PI * 0.72, SIZE = 2.3, DEPTH = 15; // ANG: ucun baktığı yön (sol alt)
function trace(g, pts, close) { g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (close) g.closePath(); }
function piece(g, inside, paint) { // yarığın bir tarafını çizer
  g.save(); g.beginPath();
  var cap = CUT.concat([[120, -8], [120, -130], [2, -130]]);
  if (!inside) g.rect(-200, -200, 400, 400);
  cap.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath();
  g.clip('evenodd'); paint(); g.restore();
}
function boss(g, t, face, sword) {
  var d = t - HIT, open = d < 0 ? 0 : back(clamp(d / 0.42)), jolt = d < 0 ? 0 : Math.max(0, 1 - d / 0.5);
  var shove = Math.sin(clamp(d / 0.28) * Math.PI) * (d >= 0 && d < 0.28 ? 1 : 0);
  g.save(); g.translate(-10 * shove, 9 * shove); g.rotate(-0.1 * shove - 0.035 * clamp(d / 0.4));
  var look = { socket: INK, chatter: d > 0 ? 12 * smooth(d / 0.2) * (1 - 0.55 * smooth((d - 0.3) / 0.6)) : 0, stunned: d > 0 };
  if (d < 0) face(look);
  else {
    piece(g, false, function () { face(look); });
    g.save(); g.translate(22 * open, -12 * open); g.translate(30, -40); g.rotate(0.27 * open); g.translate(-30, 40);
    piece(g, true, function () { face(look); });
    g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'miter'; // kopan parçanın kırık yüzü
    g.save(); g.beginPath(); g.arc(0, -10, 53, 0, TAU); g.clip(); trace(g, CUT); g.stroke(); g.restore();
    g.restore();
    g.save(); g.beginPath(); g.arc(0, -10, 53, 0, TAU); g.clip();
    g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'miter'; trace(g, CUT); g.stroke();
    var run = clamp(d / 0.25); // yarıktan yayılan çatlaklar
    [[[7, -31], [-6, -26], [-4, -16], [-15, -9]], [[-2, -54], [-18, -50], [-22, -39]], [[33, -15], [36, 2], [46, 8]]].forEach(function (c) {
      trace(g, c.slice(0, 1 + Math.ceil(run * (c.length - 1)))); g.lineWidth = 2.4; g.stroke();
    });
    g.restore();
  }
  // kılıç: sağ üstten çapraz gelir, saplanır, titreyerek durur
  var fly = clamp((t - (HIT - 0.24)) / 0.24);
  if (fly > 0) {
    var far = (1 - fly * fly) * 330, wob = d < 0 ? 0 : Math.sin(d * 46) * 0.13 * Math.exp(-d * 5);
    var dx = Math.cos(ANG), dy = Math.sin(ANG), len = (35 - DEPTH) * SIZE;
    var hx = ENTRY[0] - dx * far + 7 * open, hy = ENTRY[1] - dy * far - 5 * open;
    if (d < 0) { g.lineCap = 'round'; [[-12, 0.5], [0, 0.8], [12, 0.4]].forEach(function (l) { // hız izleri
      g.strokeStyle = 'rgba(255,246,228,' + l[1] * fly + ')'; g.lineWidth = 4; g.beginPath();
      g.moveTo(hx - dx * (len + 40) - dy * l[0], hy - dy * (len + 40) + dx * l[0]); g.lineTo(hx - dx * (len + 150) - dy * l[0], hy - dy * (len + 150) + dx * l[0]); g.stroke(); }); }
    g.save(); g.translate(hx, hy); g.rotate(ANG + wob);
    if (d >= 0) { g.beginPath(); g.rect(-200, -60, 200, 120); g.clip(); } // saplanan uç kemiğin içinde
    sword(g, -len, 0, 0, SIZE); g.restore();
  }
  g.restore();
  if (d < 0) return;
  var u = d / 0.5;
  if (u < 1) { // çarpma: beyaz kesik izi, kıvılcımlar
    var ex = ENTRY[0], ey = ENTRY[1];
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,246,228,' + (1 - clamp(d / 0.22)) + ')'; g.lineWidth = 9 * (1 - clamp(d / 0.22)) + 0.5;
    g.beginPath(); g.moveTo(ex + 95, ey - 95); g.lineTo(ex - 80, ey + 80); g.stroke();
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * TAU + 0.2, r = 14 + (50 + rnd(i) * 70) * (1 - Math.pow(1 - u, 3));
      g.strokeStyle = i % 2 ? '#FFC93C' : PAPER; g.lineWidth = 4 * (1 - u) + 0.01;
      g.beginPath(); g.moveTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); g.lineTo(ex + Math.cos(a) * (r + 16 * (1 - u)), ey + Math.sin(a) * (r + 16 * (1 - u))); g.stroke();
    }
    g.restore();
  }
  if (d < 1.3) for (var j = 0; j < 12; j++) { // kemik kıymıkları
    var vx = -150 + rnd(j) * 300, vy = -230 + rnd(j + 5) * 150, x = ENTRY[0] + vx * d, y = ENTRY[1] + vy * d + 450 * d * d;
    g.save(); g.translate(x, y); g.rotate(d * (6 + j)); g.globalAlpha *= 1 - smooth((d - 0.8) / 0.5);
    g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.5; var z = 3 + rnd(j + 9) * 5;
    g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * 0.6, z * 0.6); g.lineTo(-z * 0.4, -z * 0.7); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  if (jolt > 0.6) glow(g, ENTRY[0], ENTRY[1], 70, '255,246,228', (jolt - 0.6) * 2);
}

// face(look): kuru kafayı çizer · sword(g, x, y, açı, ölçek): boss'un kılıcı
export function drawDoom(g, kind, t, face, sword) {
  g.save();
  if (kind === 'hard') hard(g, t, face); else if (kind === 'boss') boss(g, t, face, sword); else face({ socket: INK });
  g.restore();
}
// ekranın tamamını kaplayan anlık parlama
export function doomFlash(kind, t) {
  if (kind === 'hard' && t >= IGNITE && t < IGNITE + 0.35) return 'rgba(255,130,40,' + 0.45 * (1 - (t - IGNITE) / 0.35) + ')';
  if (kind === 'boss' && t >= HIT && t < HIT + 0.2) return 'rgba(255,246,228,' + 0.55 * (1 - (t - HIT) / 0.2) + ')';
  return null;
}
