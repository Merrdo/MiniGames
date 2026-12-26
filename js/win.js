// Bölüm sonu ekranı: üç dev yıldız. Kazanılan her yıldız sırayla sapandan fırlatılıp yuvasına çakılır.
// Kayıp ekranı (death.js) gibi: her şey geçen süreden (t) hesaplanır, saklanan parçacık yoktur, duraklatınca aynen donar.
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4', GOLD = '#FFC93C', AMBER = '#F2A900', HOT = '#FFF3B0', RED = '#E5432F';
export var PRAISE = [
  ['Ucu ucuna!', 'Son anda!', 'Geçtin ya, ona bak!', 'Kıl payı yırttın!', 'Zar zor ama oldu!', 'Ter döktürdün!', 'Olsun, galibiyet galibiyettir.', 'Kimse görmeden devam!'],
  ['Güzel atış!', 'Eline sağlık!', 'İşte bu!', 'Temiz iş!', 'Bayağı iyiydi!', 'Isınıyorsun!', 'Bir yıldız daha vardı ha!', 'Sapan seni sevdi.'],
  ['Kusursuz!', 'Usta işi!', 'Bu nasıl nişan?!', 'Efsanesin!', 'Hedefler neye uğradı!', 'Şov yaptın!', 'Parmak ısırttın!', 'Sapanın efendisi!']
];
// oynanışa göre yazılar; 'tek' mor çizilir
export var SPECIAL_PRAISE = {
  tek: ['Tek atış!', 'Bir top yetti!', 'Hepsi tek seferde!', 'Bu bir efsane!'],
  sonTop: ['Son top kurtardı!', 'Cepte top kalmadı!', 'Nefesler tutuldu!', 'Son mermi, tam isabet!'],
  iska: ['Iskaladın ama yırttın!', 'Boşa giden toplar affetti.', 'Havayı da güzel dövdün!', 'Nişan biraz gezdi ama olsun.'],
  duvar: ['Engellerle kanka oldun!', 'Duvarlar seni bırakmadı.', 'O engele ne garezin vardı?', 'Kafayı vura vura geçtin!'],
  seri: ['Zincirleme ustası!', 'Durdurulamadın!', 'Ne seriydi ama!'],
  serizor: ['Seri güzeldi, gerisi eh.', 'Bir parladın, pir parladın!', 'O seri olmasa zordu.'],
  kazanc: ['Cepler doldu!', 'Paraya para demedin!', 'Dükkân seni bekliyor!'],
  isabet: ['Hiç boş atış yok!', 'Her top yerini buldu!', 'Cetvelle mi attın?'],
  inat: ['Sonunda!', 'İnat kazandı!', 'Bölüm pes etti!'],
  para: ['Takviye işe yaradı!', 'Paranın hakkını verdin!', 'Cüzdan ağladı ama oldu!']
};
// aynı gruptaki yazıların hepsi çıkmadan biri tekrar gelmez
function pickPraise(key, lines) {
  var seen = {};
  try { seen = JSON.parse(localStorage.getItem('sapan-praise')) || {}; } catch (e) {}
  var used = seen[key] || [], last = used[used.length - 1];
  if (used.length >= lines.length) used = [];
  var rest = lines.filter(function (s) { return used.indexOf(s) < 0 && s !== last; });
  var s = rest[Math.floor(Math.random() * rest.length)];
  seen[key] = used.concat(s);
  try { localStorage.setItem('sapan-praise', JSON.stringify(seen)); } catch (e) {}
  return s;
}
var SHOT = 0.65, FLIGHT = 0.44, BEAT = 0.52; // ilk atış, uçuş süresi, iki atış arası
var POP = 0.7, GAP = 0.13; // artan topların yerinde patlayıp puana yazılması
var SLOTS = [[-108, 20, 47, -0.2], [0, -8, 64, 0], [108, 20, 47, 0.2]]; // [x, y, yarıçap, eğim]; soldan sağa
var BEND = [-78, 62, 84]; // her atışın yayı: sola, hafif sağa, sağa

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function span(t, a, d) { return clamp((t - a) / d); }
function out3(k) { return 1 - Math.pow(1 - k, 3); }
function back(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
function rand(i) { var v = Math.sin(i * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); }

// kit: oyunun çizim araçları { g(), disc, orb, text, round }
export function createWin(kit) {
  var R = null; // bu bölümün sonucu

  // left: atılmamış (satın alınmamış) top, total: bölümün top hakkı
  function start(d) {
    var need = [0, Math.ceil(d.total / 6), Math.ceil(d.total / 3)]; // sapan.js'teki yıldız eşikleriyle aynı
    var left = Math.min(d.left, d.total), stars = left >= need[2] ? 3 : left >= need[1] ? 2 : 1;
    var hit = [0, 1, 2].map(function (k) { return SHOT + FLIGHT + k * BEAT; }), balls = [];
    for (var i = 0; i < left; i++) balls.push({ i: i, at: POP + i * GAP });
    var last = hit[stars - 1];
    // uyan durumlardan biri seçilir, bir öncekiyle aynı tür gelmez; hiçbiri uymazsa yıldız yazısı
    var tags = d.tags || [], prev = null;
    try { prev = localStorage.getItem('sapan-kind'); } catch (e) {}
    var pool = tags.filter(function (k) { return k !== prev; });
    var kind = tags.indexOf('tek') >= 0 ? 'tek' : pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    try { localStorage.setItem('sapan-kind', kind || ''); } catch (e) {}
    R = { left: left, stars: stars, need: need, balls: balls, hit: hit, last: last,
      done: Math.max(last + 0.6, left ? balls[left - 1].at + 0.3 : 0), kind: kind, line: d.quote || (kind ? pickPraise(kind, SPECIAL_PRAISE[kind]) : pickPraise(stars, PRAISE[stars - 1])) };
    return R;
  }

  function starPath(g, r) {
    g.beginPath();
    for (var i = 0; i < 10; i++) { var a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * 0.52 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.closePath();
  }
  // dolu yıldız: koyu dış hat, gölge, her kolun bir yüzü koyu (kabartma)
  function solid(g, r, white) {
    g.lineJoin = 'round';
    g.save(); g.translate(0, r * 0.14); starPath(g, r); g.lineWidth = r * 0.24; g.strokeStyle = INK; g.fillStyle = INK; g.stroke(); g.fill(); g.restore();
    starPath(g, r); g.lineWidth = r * 0.24; g.strokeStyle = INK; g.stroke();
    g.lineWidth = r * 0.1; g.strokeStyle = GOLD; g.stroke(); g.fillStyle = GOLD; g.fill();
    g.fillStyle = AMBER;
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * TAU - TAU / 4, b = a + TAU / 10;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(b) * r * 0.52, Math.sin(b) * r * 0.52); g.closePath(); g.fill();
    }
    starPath(g, r * 0.83); g.lineWidth = r * 0.035; g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.beginPath(); g.ellipse(-r * 0.33, -r * 0.2, r * 0.17, r * 0.065, -0.35, 0, TAU); g.fill();
    g.beginPath(); g.arc(-r * 0.1, -r * 0.36, r * 0.045, 0, TAU); g.fill();
    if (white > 0) { g.globalAlpha *= white; starPath(g, r * 1.05); g.fillStyle = PAPER; g.fill(); g.globalAlpha /= white; }
  }
  function socket(g, r, shade) { // boş yuva
    g.lineJoin = 'round';
    g.save(); g.translate(0, r * 0.1); starPath(g, r); g.lineWidth = r * 0.24; g.strokeStyle = INK; g.fillStyle = INK; g.stroke(); g.fill(); g.restore();
    starPath(g, r); g.lineWidth = r * 0.24; g.strokeStyle = INK; g.stroke(); g.fillStyle = shade; g.fill();
    g.fillStyle = 'rgba(20,20,43,.34)'; g.fill();
    starPath(g, r * 0.66); g.fillStyle = 'rgba(255,246,228,.08)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,246,228,.14)'; g.stroke();
  }
  function glint(g, x, y, r) {
    if (r <= 0) return;
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
  }
  function rays(g, x, y, t) { // arkada dönen ışık demeti: yıldız sayısı kadar parlak
    var shown = 0; R.hit.forEach(function (h, i) { if (i < R.stars) shown += out3(span(t, h, 0.5)); });
    if (!shown) return;
    var len = 120 + 75 * shown;
    g.save(); g.translate(x, y); g.rotate(t * 0.16);
    var s = g.createRadialGradient(0, 0, 20, 0, 0, len);
    s.addColorStop(0, 'rgba(255,243,176,' + 0.09 * shown + ')'); s.addColorStop(1, 'rgba(255,243,176,0)');
    g.fillStyle = s; g.beginPath();
    for (var i = 0; i < 12; i++) { g.moveTo(0, 0); g.arc(0, 0, len, i / 12 * TAU, (i + 0.5) / 12 * TAU); g.closePath(); }
    g.fill(); g.restore();
  }
  function burst(g, x, y, r, a, seed) { // çarpma: halka ve saçılan parçalar
    var ring = span(a, 0, 0.45);
    if (ring < 1) { g.strokeStyle = PAPER; g.lineWidth = 10 * (1 - ring); g.beginPath(); g.arc(x, y, r * 0.7 + out3(ring) * r * 1.5, 0, TAU); g.stroke(); }
    if (a > 0.9) return;
    for (var n = 0; n < 18; n++) {
      var an = n / 18 * TAU + rand(seed + n) * 0.5, v = 130 + rand(seed + n + 30) * 190;
      var px = x + Math.cos(an) * (r * 0.6 + v * a * (1 - a * 0.4)), py = y + Math.sin(an) * (r * 0.6 + v * a * (1 - a * 0.4)) + 260 * a * a;
      var size = (3 + rand(seed + n + 60) * 5) * (1 - a / 0.9);
      if (n % 3) { g.save(); g.translate(px, py); g.rotate(a * 9 + n); starPath(g, size * 1.5); g.fillStyle = n % 2 ? GOLD : HOT; g.fill(); g.restore(); }
      else kit.disc(px, py, size * 0.8, PAPER);
    }
  }
  function confetti(g, t, WH, colors) { // yalnızca üç yıldızda: oyunun top renkleri yağar
    var s = t - R.hit[2];
    if (s < 0) return;
    for (var i = 0; i < 38; i++) {
      var q = s * (0.2 + rand(i) * 0.16) - rand(i + 50) * 0.35;
      if (q < 0) continue;
      q %= 1;
      var x = rand(i + 9) * 360 + Math.sin(s * 2 + i) * 16, y = -20 + q * (WH + 40);
      g.save(); g.translate(x, y); g.rotate(s * (rand(i + 3) - 0.5) * 8 + i);
      g.scale(1, Math.abs(Math.cos(s * 4 + i)) * 0.7 + 0.3);
      if (i % 3) { g.fillStyle = colors[i % colors.length]; g.fillRect(-4, -6, 8, 12); } else kit.disc(0, 0, 5, colors[(i / 3) % colors.length]);
      g.restore();
    }
  }

  // kutuların altında kalan katman: karartma, ışık demeti, konfeti
  function backdrop(t, o) {
    var g = kit.g();
    g.fillStyle = 'rgba(20,20,43,' + 0.42 * span(t, 0.35, 0.45) + ')'; g.fillRect(-360, -o.WH, 1080, o.WH * 3);
    rays(g, 180, o.y, t);
    if (R.stars === 3) confetti(g, t, o.WH, o.colors);
  }
  // o.shade: zemin gölgesi, o.from: sapan noktası, o.slot(i): alttaki top sırası, o.bank: puan kutusu
  function draw(t, o) {
    var g = kit.g(), cx = 180, cy = o.y;

    [0, 1, 2].forEach(function (k) {
      var sl = SLOTS[k], x = cx + sl[0], y = cy + sl[1], r = sl[2], tilt = sl[3];
      var pop = span(t, 0.3 + k * 0.08, 0.34);
      if (!pop) return;
      var won = k < R.stars, a = won ? t - R.hit[k] : -1;
      var bx = 0, by = 0; // yandaki yıldıza çarpan darbe bu yıldızı iter
      for (var j = 0; j < R.stars; j++) {
        var b = t - R.hit[j];
        if (j === k || b < 0 || b > 0.6) continue;
        var push = Math.exp(-b * 9) * Math.sin(b * 26) * (j === 2 ? 15 : 10);
        bx += (k > j ? 1 : -1) * push; by += push * 0.4;
      }
      g.save(); g.translate(x + bx, y + by);
      if (a < 0) {
        var s = back(pop); g.rotate(tilt); g.scale(s, s); socket(g, r, o.shade);
      } else {
        var spring = Math.exp(-a * 7) * Math.cos(a * 22);
        var idle = t > R.done ? Math.max(0, Math.sin((t - R.done) * 3 - k * 0.7)) : 0; // kazananlar sırayla zıplar
        g.translate(0, -Math.pow(idle, 6) * 9);
        g.rotate(tilt + spring * (0.12 + k * 0.04));
        var amp = 0.3 + k * 0.08; // her çarpma bir öncekinden sert
        g.scale(1 + spring * amp, 1 - spring * amp * 0.8);
        solid(g, r, 1 - span(a, 0.02, 0.2));
        var shine = ((a + 2.6 - k * 0.22) % 2.6) / 0.4;
        if (shine < 1 && a > 0.5) glint(g, r * 0.24, -r * 0.34, r * 0.32 * Math.sin(shine * Math.PI));
      }
      g.restore();
      if (!won && t > R.done) { // kaçan yıldız: kaç top daha artmalıydı
        var m = out3(span(t, R.done, 0.3)), miss = R.need[k] - R.left;
        g.save(); g.translate(x, y + r * 1.2); g.scale(back(m), back(m));
        g.fillStyle = INK; kit.round(-38, -12, 76, 26, 13); g.fill();
        g.fillStyle = PAPER; kit.round(-38, -15, 76, 26, 13); g.fill();
        kit.text(miss + ' top daha', 0, -1, 12, INK);
        g.restore();
      }
    });

    R.hit.forEach(function (h, k) {
      var a = t - h;
      if (k < R.stars && a >= 0) burst(g, cx + SLOTS[k][0], cy + SLOTS[k][1], SLOTS[k][2], a, k * 100);
    });

    // uçan yıldız: sapandan döne döne gelir, yaklaştıkça büyür
    R.hit.forEach(function (h, k) {
      var p = (t - h + FLIGHT) / FLIGHT;
      if (k >= R.stars || p < 0 || p >= 1) return;
      var sl = SLOTS[k];
      function at(v) {
        v = clamp(v); var e = 1 - Math.pow(1 - v, 1.7), arc = Math.sin(e * Math.PI);
        return { x: o.from.x + (cx + sl[0] - o.from.x) * e + arc * BEND[k], y: o.from.y + (cy + sl[1] - o.from.y) * e - arc * 36 };
      }
      for (var i = 7; i > 0; i--) if (p > i * 0.04) { var q = at(p - i * 0.04); g.globalAlpha = 0.5 * (1 - i / 8); kit.disc(q.x, q.y, sl[2] * 0.36 - i * 1.6, HOT); }
      g.globalAlpha = 1;
      var now = at(p);
      g.save(); g.translate(now.x, now.y); g.rotate(sl[3] - (1 - p) * TAU * 1.5 * (k === 0 ? -1 : 1));
      var size = 0.36 + 0.64 * p + Math.sin(p * Math.PI) * 0.45; g.scale(size, size); solid(g, sl[2], 0); g.restore();
    });

    // artan toplar: sırada yerinde patlar, bonusu puana yazılır
    R.balls.forEach(function (b) {
      var from = o.slot(b.i), s = t - b.at;
      if (s < 0) { kit.orb(from.x, from.y, 6.5, 0); return; }
      if (s > 0.6) return;
      if (s < 0.3) { g.strokeStyle = PAPER; g.lineWidth = 4 * (1 - s / 0.3); g.beginPath(); g.arc(from.x, from.y, 6 + out3(s / 0.3) * 16, 0, TAU); g.stroke(); }
      if (o.each) { g.globalAlpha = 1 - s / 0.6; kit.text('+' + o.each, from.x + 8, from.y - 16 - s * 55, 13, PAPER); g.globalAlpha = 1; }
    });

    // başlık: son yıldız yerine oturunca harfler sırayla düşer
    var born = R.last + 0.08;
    g.font = '800 40px ' + kit.FONT;
    var width = g.measureText(R.line).width, scale = Math.min(1, 326 / width), x0 = -width / 2, done = '';
    g.save(); g.translate(cx, cy + 118); g.scale(scale, scale);
    for (var c = 0; c < R.line.length; c++) {
      var ch = R.line[c], lx = x0 + g.measureText(done).width, k2 = span(t, born + c * 0.025, 0.32);
      done += ch;
      if (!k2) continue;
      g.save(); g.translate(lx, (1 - back(k2)) * -26); g.globalAlpha = span(k2, 0, 0.35);
      var epic = R.kind === 'tek', wave = epic ? Math.sin(t * 4 - c * 0.45) * 3 : 0;
      kit.text(ch, 0, 6 + wave, 40, epic ? '#3B1670' : INK, 'left');
      if (epic) { g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#3B1670'; g.textAlign = 'left'; g.strokeText(ch, 0, wave); }
      kit.text(ch, 0, wave, 40, epic ? (c % 2 ? '#C79BFF' : '#E2CCFF') : PAPER, 'left');
      g.restore();
    }
    g.restore();
  }

  // bu karede olan olaylar: ses ve sarsıntı için
  function cues(was, t, on) {
    function at(s) { return was < s && t >= s; }
    for (var k = 0; k < R.stars; k++) {
      if (at(R.hit[k] - FLIGHT)) on.shot();
      if (at(R.hit[k])) on.star(k);
    }
    R.balls.forEach(function (b) { if (at(b.at)) on.ball(); });
  }
  function banked(t) { // puana eklenmiş top oranı
    if (!R.left) return 1;
    return R.balls.filter(function (b) { return t >= b.at; }).length / R.left;
  }
  return { start: start, backdrop: backdrop, draw: draw, cues: cues, banked: banked, result: function () { return R; } };
}
