// Kayıp ekranındaki özel kuru kafalar. Zor bölüm: gözler alev alır. Boss: sağ üstten kılıç saplanır.
// Her şey yalnızca geçen süreden (t) hesaplanır: saklanan parçacık yoktur, duraklatınca aynen donar.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4', RED = '#FF6B57', DEEP = '#E5432F', GOLD = '#FFC93C', HOT = '#FFF3B0';
export var FIRE_AT = 2.2, HIT_AT = 2.15; // tutuşma ve saplanma anı (kayıp ekranı saniyesi)

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function span(t, a, d) { return clamp((t - a) / d); }
function out3(k) { return 1 - Math.pow(1 - k, 3); }
function rand(i) { var v = Math.sin(i * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); }
function disc(g, x, y, r, c) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function glow(g, x, y, r, rgb, a) {
  if (a <= 0) return;
  var s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); s.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function box(g, x, y, w, h, r) { // beginPath açmadan yuvarlak köşeli kutu
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function headPath(g, jaw) {
  g.beginPath(); g.moveTo(52, -10); g.arc(0, -10, 52, 0, TAU);
  box(g, -38, 8, 76, 34, 14); box(g, -27, 36 + jaw, 54, 24, 11);
}
function head(g, jaw, color) { g.fillStyle = color; headPath(g, jaw); g.fill(); }
function face(g, jaw) {
  head(g, jaw, PAPER);
  disc(g, -21, -6, 15, INK); disc(g, 21, -6, 15, INK);
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, 12); g.lineTo(8, 26); g.lineTo(-8, 26); g.closePath(); g.fill();
  for (var i = -1; i <= 1; i++) { g.beginPath(); box(g, i * 13 - 2, 40 + jaw, 4, 13, 2); g.fill(); }
}

/* ---------- Zor bölüm: alevli gözler ---------- */
// bir alev dili: kökü yuvarlak, ucu rüzgârda kıvrılan sivri damla
function tongue(g, x, y, w, h, lean, curl) {
  var tx = x + lean, ty = y - h;
  g.moveTo(tx, ty);
  g.bezierCurveTo(x + lean * 0.35 + w * 0.25 + curl, y - h * 0.62, x + w * 1.15, y - h * 0.3, x + w, y);
  g.arc(x, y, w, 0, Math.PI);
  g.bezierCurveTo(x - w * 1.15, y - h * 0.3, x + lean * 0.35 - w * 0.45 + curl, y - h * 0.55, tx, ty);
}
// gözdeki ateş: aynı renk katmanı tek parça boyanır, böylece diller birleşir
function blaze(g, x, y, side, t, power, flare) {
  var layers = [[1, DEEP], [0.76, RED], [0.52, GOLD], [0.27, HOT]];
  var tongues = [[0, 12.5, 64, 9, 0], [6.5, 8, 45, 17, 1.7], [-6, 7.500, 38, -9, 3.9]]; // [kayma, en, boy, eğim, faz]
  layers.forEach(function (l, n) {
    var k = l[0];
    g.beginPath();
    tongues.forEach(function (q, i) {
      var p = t * (7.3 + i * 1.9) + q[4] + side * 2.1;
      var h = q[2] * (1 + 0.17 * Math.sin(p) + 0.1 * Math.sin(p * 2.3 + 1)) * power * (1 + flare * 0.7);
      var lean = (q[3] * side + Math.sin(p * 0.8) * 5) * power;
      tongue(g, x + q[0] * side * k, y + 3 + (1 - k) * 4, q[1] * k * Math.min(1, power) * (1 + flare * 0.25), h * k, lean * k, Math.sin(p * 1.4) * 6 * k);
    });
    if (!n) { g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    g.fillStyle = l[1]; g.fill();
  });
  // koparak yükselen alev parçaları
  for (var i = 0; i < 3; i++) {
    var q = (t * (1.15 + i * 0.13) + i * 0.37 + side * 0.21 + 10) % 1;
    var px = x + side * (4 + i * 3) + Math.sin(q * 6 + i * 2) * 7, py = y - 34 * power - q * 38;
    var r = 4.6 * (1 - q) * power;
    g.beginPath(); tongue(g, px, py, r, r * 2.8, side * 2, 0); g.fillStyle = q < 0.45 ? GOLD : RED; g.fill();
  }
}
function embers(g, t, since, power) {
  for (var i = 0; i < 22; i++) {
    var life = 1.1 + rand(i) * 1.1, q = ((since / life) + rand(i + 40)) % 1;
    if (since < rand(i + 40) * 0.6) continue;
    var side = i % 2 ? 1 : -1;
    var x = side * 21 + (rand(i + 7) - 0.5) * 34 + side * q * 26 * rand(i + 3) + Math.sin(t * 3 + i) * 6 * q;
    var y = -18 - q * (60 + rand(i + 11) * 60);
    g.globalAlpha = (1 - q) * power;
    disc(g, x, y, (1 + rand(i + 19) * 1.9) * (1 - q * 0.6), i % 3 ? GOLD : HOT);
  }
  g.globalAlpha = 1;
}
export function drawFire(g, t, jaw, shade) {
  var s = t - FIRE_AT, lit = s > 0;
  var charge = span(t, 1.72, FIRE_AT - 1.72), burst = lit ? Math.max(0, 1 - s / 0.55) : 0;
  // ara ara parlayan ateş
  var beat = lit && s > 1.4 ? (s - 1.4) % 2.6 : 9, flare = Math.max(burst, beat < 0.45 ? Math.sin(beat / 0.45 * Math.PI) * 0.6 : 0);
  var power = lit ? Math.min(1, s / 0.16) + Math.max(0, Math.sin(Math.min(1, s / 0.45) * Math.PI)) * 0.25 : 0;
  g.save();
  // gerilim: kafa giderek titrer; patlamada geri sıçrar
  if (!lit && charge > 0) g.translate(Math.sin(t * 71) * 2.6 * charge * charge, Math.cos(t * 63) * 1.6 * charge * charge);
  if (lit) { var rec = Math.exp(-s * 6) * Math.sin(Math.min(s * 14, Math.PI * 3)); g.translate(0, -rec * 11); g.scale(1 + Math.abs(rec) * 0.07, 1 - rec * 0.05); }
  if (lit) glow(g, 0, -20, 130 + flare * 30, '255,130,40', 0.34 + flare * 0.3);
  var open = jaw + (lit ? burst * 14 : 0);
  g.save(); g.translate(7, 9); head(g, open, shade); g.restore();
  face(g, open);
  g.save(); headPath(g, open); g.clip();
  if (lit) { // is lekesi ve ateşin kemiğe vuran ışığı
    [-21, 21].forEach(function (x) {
      g.globalAlpha = 0.34 * span(s, 0.1, 0.9); g.fillStyle = '#7A3B2E';
      g.beginPath(); tongue(g, x, -10, 17, 46, x > 0 ? 9 : -9, 0); g.fill(); g.globalAlpha = 1;
      glow(g, x, -6, 36, '255,110,40', 0.55 + 0.1 * Math.sin(t * 13 + x));
    });
  }
  g.restore();
  [-21, 21].forEach(function (x) {
    var side = x > 0 ? 1 : -1;
    disc(g, x, -6, 15, INK);
    if (!lit) { // gözün dibinde beliren kor: büyür, sonra içine çekilir
      if (charge <= 0) return;
      var pull = span(t, FIRE_AT - 0.13, 0.13), r = (2 + 4 * charge + Math.sin(t * 38 + x) * 0.9) * (1 - pull * 0.75);
      glow(g, x, -5, 17, '255,110,40', charge * 0.9);
      disc(g, x, -5, r, RED); disc(g, x, -5, r * 0.55, HOT);
      for (var i = 0; i < 5; i++) { // içeri emilen kıvılcımlar
        var q = (t * 2.6 + i / 5 + x) % 1, a = i * 1.26 + x, d = (1 - q) * 34;
        g.globalAlpha = q * charge; disc(g, x + Math.cos(a) * d, -5 + Math.sin(a) * d, 1.7, GOLD); g.globalAlpha = 1;
      }
      return;
    }
    disc(g, x, -4, 11 * Math.min(1, power), DEEP);
    blaze(g, x, -5, side, t, power, flare);
    disc(g, x, -3, 4.200 + Math.sin(t * 19 + x) * 0.8, HOT);
  });
  if (lit) {
    if (burst > 0) { // tutuşma: gözlerden dışarı fışkıran alev
      var reach = out3(span(s, 0, 0.3)), fade = 1 - span(s, 0.16, 0.34);
      [-1, 1].forEach(function (side) {
        for (var i = 0; i < 3; i++) {
          if (fade <= 0) return;
          var a = [-0.42, -0.9, 0.12][i], len = (82 - i * 17) * reach;
          g.save(); g.translate(side * 21, -6); g.scale(side, 1); g.rotate(a); g.rotate(Math.PI / 2);
          [[1, DEEP], [0.66, GOLD], [0.34, HOT]].forEach(function (l) {
            g.beginPath(); tongue(g, 0, 0, 10 * l[0] * fade, len * (0.55 + l[0] * 0.45), Math.sin(t * 30 + i) * 9, -side * 16 * l[0]); g.fillStyle = l[1]; g.fill();
          });
          g.restore();
        }
      });
      for (var n = 0; n < 1; n++) {
        var w = span(s, n * 0.08, 0.42);
        if (w > 0 && w < 1) { g.strokeStyle = n ? GOLD : PAPER; g.lineWidth = 7 * (1 - w); g.beginPath(); g.arc(0, -8, 30 + out3(w) * 105, 0, TAU); g.stroke(); }
      }
      for (var j = 0; j < 26; j++) {
        var v = 90 + rand(j) * 170, an = j / 26 * TAU + rand(j + 5) * 0.4;
        var ex = (j % 2 ? 21 : -21) + Math.cos(an) * v * s, ey = -6 + Math.sin(an) * v * s + 210 * s * s;
        g.globalAlpha = burst; disc(g, ex, ey, 3.2 * burst, j % 3 ? GOLD : HOT);
      }
      g.globalAlpha = 1;
      glow(g, 0, -6, 120, '255,240,170', Math.max(0, 1 - s / 0.18));
    }
    embers(g, t, s, Math.min(1, s));
  }
  g.restore();
}

/* ---------- Boss: saplanan kılıç ---------- */
var EX = -7, EY = 9, TILT = -0.735, K = 2.1; // yarığın dibi, kılıcın geldiği yön (sağ üst), kılıç boyu
var UX = Math.cos(TILT), UY = Math.sin(TILT), BLADE = Math.PI + TILT;
function half(g, sign) { // yarık çizgisinin bir yanı (sign: -1 üst sol, 1 alt sağ)
  g.beginPath();
  g.moveTo(EX, EY); g.lineTo(EX + UX * 160, EY + UY * 160);
  g.lineTo(EX + UX * 160 - UY * 160 * sign, EY + UY * 160 + UX * 160 * sign);
  g.lineTo(EX - UY * 160 * sign, EY + UX * 160 * sign); g.closePath();
}
function split(g, open, slip, paint) {
  if (!open) { paint(); return; }
  paint();
  // yarığın içi: karanlık kama
  g.save(); headPath(g, 0); g.clip(); g.fillStyle = INK;
  g.beginPath(); g.moveTo(EX, EY);
  [-1, 1].forEach(function (sign) { var a = TILT + sign * open * 1.7; g.lineTo(EX + Math.cos(a) * 110, EY + Math.sin(a) * 110); });
  g.closePath(); g.fill(); g.restore();
  [-1, 1].forEach(function (sign) {
    g.save(); if (sign > 0) g.translate(slip * 0.45, slip);
    g.translate(EX, EY); g.rotate(sign * open); g.translate(-EX, -EY);
    half(g, sign); g.clip(); paint();
    g.restore();
  });
}
var CRACKS = [ // yarığın dibinden yayılan çatlaklar: [gecikme, noktalar]
  [0, [[EX, EY], [-15, 13], [-13, 20], [-24, 27], [-23, 34], [-31, 41]]],
  [0.07, [[-15, 13], [-24, 9], [-29, 15], [-40, 13]]],
  [0.12, [[EX, EY], [-8, 0], [-3, -10], [-8, -22], [-3, -30], [-9, -44]]],
  [0.18, [[-8, -22], [-18, -28], [-20, -37]]]
];
function cracks(g, s) {
  g.save(); headPath(g, 0); g.clip(); g.lineJoin = 'miter'; g.lineCap = 'round'; g.strokeStyle = INK;
  CRACKS.forEach(function (c, n) {
    var p = c[1], k = out3(span(s, c[0], 0.22)) * (p.length - 1);
    for (var i = 0; i < p.length - 1 && k > i; i++) {
      var f = Math.min(1, k - i);
      g.lineWidth = Math.max(1, (n % 2 ? 2.4 : 3.6) * (1 - i / p.length));
      g.beginPath(); g.moveTo(p[i][0], p[i][1]); g.lineTo(p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f); g.stroke();
    }
  });
  g.restore();
}
export function drawBlade(g, t, jaw, shade, sword) {
  var s = t - HIT_AT, hit = s >= 0;
  var held = hit && s < 0.09; // vuruş donması
  var after = Math.max(0, s - 0.09);
  var open = hit ? (held ? 0.06 : 0.06 + 0.2 * out3(span(after, 0, 0.14)) + Math.sin(after * 30) * 0.05 * Math.exp(-after * 8)) : 0;
  var slip = hit && !held ? 8 * out3(span(after, 0.02, 0.34)) : 0; // kesilen parça kayıp düşer
  var kick = hit ? (held ? 1 : Math.exp(-after * 7) * Math.cos(after * 26)) : 0;
  g.save();
  g.translate(-UX * 13 * kick, -UY * 13 * kick); g.rotate(-0.09 * kick);
  g.save(); g.translate(7, 9); split(g, open, slip, function () { head(g, hit ? 0 : jaw, shade); }); g.restore();
  var j = hit ? 7 * out3(span(after, 0, 0.3)) : jaw;
  split(g, open, slip, function () { face(g, j); });
  if (!hit) {
    // kılıcı fark eden gözler: küçülen kırmızı bebekler
    var see = span(t, 1.8, 0.15);
    if (see > 0) [-21, 21].forEach(function (x) { disc(g, x + 4 * see, -6 - 3 * see, 3.600 * see, RED); });
  } else {
    cracks(g, after);
    var dim = 1 - span(after, 0.15, 0.8); // gözlerdeki ışık söner
    if (dim > 0) [-21, 21].forEach(function (x) { g.globalAlpha = dim; disc(g, x, -5, 3.600 * dim, RED); g.globalAlpha = 1; });
  }
  g.restore();

  var appear = span(t, 1.72, 0.2);
  if (appear > 0 && sword) {
    var fly = span(t, HIT_AT - 0.11, 0.11), back = out3(span(t, 1.72, 0.3));
    var dist = hit ? 0 : (108 + 26 * back) * (1 - fly * fly * fly); // gerilip fırlar
    var wob = hit && !held ? Math.sin(after * 46) * 0.085 * Math.exp(-after * 4.200) : 0;
    var tx = EX - (hit ? UX * 13 * kick : 0), ty = EY - (hit ? UY * 13 * kick : 0);
    g.save(); g.globalAlpha *= appear;
    if (hit) { g.beginPath(); g.moveTo(tx - UY * 200, ty + UX * 200); g.lineTo(tx + UX * 300 - UY * 200, ty + UY * 300 + UX * 200); g.lineTo(tx + UX * 300 + UY * 200, ty + UY * 300 - UX * 200); g.lineTo(tx + UY * 200, ty - UX * 200); g.closePath(); g.clip(); } // uç kafanın içinde
    g.translate(tx + UX * dist, ty + UY * dist);
    if (!hit && fly > 0) for (var i = -1; i <= 1; i++) { // hız çizgileri
      g.strokeStyle = i ? 'rgba(255,246,228,.55)' : PAPER; g.lineWidth = i ? 3 : 6; g.lineCap = 'round';
      var ox = -UY * i * 17, oy = UX * i * 17, from = 60 + Math.abs(i) * 22;
      g.beginPath(); g.moveTo(UX * from + ox, UY * from + oy); g.lineTo(UX * (from + 110 * fly) + ox, UY * (from + 110 * fly) + oy); g.stroke();
    }
    g.rotate(BLADE + wob);
    g.translate(-35 * K + (hit ? 9 : 0), 0); // uç (0,0) noktasında; saplanınca biraz daha gömülür
    sword(g, 0, 0, 0, 0, 0, K);
    var shine = hit ? (after % 2.200) / 0.45 : span(t, 1.9, 0.18); // çelikte gezen parıltı
    if (shine > 0 && shine < 1) {
      var sx = (-8 + 38 * shine) * K, r = 13 * Math.sin(shine * Math.PI);
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(sx, -r); g.quadraticCurveTo(sx, 0, sx + r, 0); g.quadraticCurveTo(sx, 0, sx, r); g.quadraticCurveTo(sx, 0, sx - r, 0); g.quadraticCurveTo(sx, 0, sx, -r); g.fill();
    }
    g.restore();
  }
  if (!hit) return;

  var cut = 1 - span(after, 0, 0.22); // kesik izi: boydan boya parlayan ince bıçak
  if (cut > 0) {
    var w = 11 * cut;
    g.fillStyle = PAPER; g.beginPath();
    g.moveTo(EX + UX * 165, EY + UY * 165); g.lineTo(EX - UY * w, EY + UX * w); g.lineTo(EX - UX * 115, EY - UY * 115); g.lineTo(EX + UY * w, EY - UX * w); g.closePath(); g.fill();
    glow(g, EX + UX * 30, EY + UY * 30, 95, '255,246,228', 0.75 * cut);
  }
  var ring = span(after, 0, 0.4);
  if (ring < 1) { g.strokeStyle = PAPER; g.lineWidth = 8 * (1 - ring); g.beginPath(); g.arc(EX + UX * 40, EY + UY * 40, 12 + out3(ring) * 100, 0, TAU); g.stroke(); }
  if (after < 1.3) for (var n = 0; n < 24; n++) { // kemik kıymıkları ve çelik kıvılcımları
    var a = TILT + (rand(n) - 0.5) * 3.4, v = 70 + rand(n + 9) * 190, bone = n % 3 === 0;
    var px = EX + UX * 48 + Math.cos(a) * v * after, py = EY + UY * 48 + Math.sin(a) * v * after + 340 * after * after;
    g.save(); g.globalAlpha = 1 - span(after, bone ? 0.8 : 0.25, bone ? 0.5 : 0.35); g.translate(px, py);
    if (bone) { g.rotate(rand(n + 2) * TAU + after * (rand(n + 4) - 0.5) * 18); var z = 4 + rand(n + 6) * 5; g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.500; g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * 0.6, z * 0.6); g.lineTo(-z * 0.4, -z * 0.7); g.closePath(); g.fill(); g.stroke(); }
    else { g.rotate(Math.atan2(Math.sin(a) * v + 680 * after, Math.cos(a) * v)); g.fillStyle = n % 2 ? GOLD : HOT; g.beginPath(); g.ellipse(0, 0, 7, 1.700, 0, 0, TAU); g.fill(); }
    g.restore();
  }
}
