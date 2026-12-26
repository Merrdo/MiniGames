// Oyun içi wiki: duraklatma ekranından açılır. Animasyonlar oyunun kendi çizimleriyle yapılır (kit),
// sayılar oyundan / katalogdan okunur. Yeni özellik: ilgili sekmeye bir block() ekle.
import { TAUNTS } from './taunts.js';
import { PRAISE, SPECIAL_PRAISE } from './win.js';
import { MULTI, CHARGES } from './multiplier.js';
import { QUOTES, WAITING } from './quotes.js';
import { ITEMS, ABILITIES, INVENTORY, SKINS } from './catalog.js';
import { HUNT } from './hunt.js';
import { RULES } from './rules.js';
import { paintBall, owned, skin, off } from './skins.js';

var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4', GOLD = '#FFC93C', RED = '#E5432F';
var ROOM = '#232845'; // animasyon sahnesinin zemini

export var BOOK = '<svg viewBox="0 0 48 48"><g stroke="#14142B" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path d="M24 12C19 8 11 8 5 10v28c6-2 14-2 19 2z" fill="#FFF6E4"/><path d="M24 12c5-4 13-4 19-2v28c-6-2-14-2-19 2z" fill="#FFF6E4"/><path d="M10 17c3-1 6-.5 9 1M10 24c3-1 6-.5 9 1M10 31c3-1 6-.5 9 1M29 18c3-1.500 6-2 9-1" fill="none"/><path d="M31 9v17l3.500-3 3.500 3V8" fill="#E5432F"/></g></svg>';

function item(list, id) { return list.filter(function (i) { return i.id === id; })[0]; }
function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function part(t, a, b) { return clamp((t - a) / (b - a)); }
function mix(a, b, k) { return a + (b - a) * k; }

export function openWiki(root, color, kit) {
  var el = document.createElement('div'), closing = false, demos = [], cur = -1;
  var econ = kit.econ, pct = Math.round(kit.chance * 100), COIN = kit.coinValue;

  /* ---------- Çizim yardımcıları (320 birim genişlik) ---------- */
  var g; // o an çizilen sahne
  function peg(x, y, type, hp, col, s) { kit.peg({ x: x, y: y, r: 15, pop: s === undefined ? 1 : s, type: type || 'n', hp: hp || (type === 'h' ? 2 : 1), col: col || 2 }, kit.now); }
  function ball(x, y, r, iron, spin) { kit.orb(x, y, r || 9, spin || 0, iron); }
  function word(s, x, y, size, c, align) { kit.text(s, x, y, size, c || PAPER, align || 'center'); }
  function burst(x, y, k, c) { // patlama parçaları ve halka
    if (k <= 0 || k >= 1) return;
    g.strokeStyle = PAPER; g.lineWidth = 5 * (1 - k); g.beginPath(); g.arc(x, y, 10 + 24 * k, 0, TAU); g.stroke();
    for (var i = 0; i < 9; i++) { var a = i / 9 * TAU; kit.disc(x + Math.cos(a) * 44 * k, y + Math.sin(a) * 44 * k + 30 * k * k, 4 * (1 - k), c || kit.now[2]); }
  }
  function rise(s, x, y, k, c) { if (k <= 0 || k >= 1) return; g.globalAlpha = 1 - k * k; word(s, x, y - 34 * k, 18, c || PAPER); g.globalAlpha = 1; }
  function path(p, k) { // noktalar arasında yol: [x, y, an]
    for (var i = 1; i < p.length; i++) if (k <= p[i][2]) { var u = part(k, p[i - 1][2], p[i][2]); return [mix(p[i - 1][0], p[i][0], u), mix(p[i - 1][1], p[i][1], u)]; }
    return [p[p.length - 1][0], p[p.length - 1][1]];
  }
  function spin(x, y, r, a) { g.save(); g.translate(x, y); g.scale(Math.max(0.18, Math.abs(Math.cos(a))) * r / 10, r / 10); kit.disc(0, 0, 12.5, INK); kit.coin(0, 0); g.restore(); }

  /* ---------- Animasyonlu sahneler ---------- */
  var SCENE = {
    multi: function (t) { // her turda bir model: top geçer, makine puan topu fırlatır
      var k = (t % 3.6) / 3.6, model = 1 + Math.floor(t / 3.6) % 3, x = 160, y = 92;
      var spots = [[[244, 62], [276, 62], [260, 90], [228, 90], [292, 90], [244, 118]], [[222, 92], [191, 38], [129, 38], [98, 92], [129, 146], [191, 146]],
        [[198, 92], [179, 59], [141, 59], [122, 92], [141, 125], [179, 125]]][model - 1];
      spots.forEach(function (s, i) {
        var u = part(k, 0.28 + i * 0.03, 0.46 + i * 0.03);
        if (u > 0) peg(mix(x, s[0], u), mix(y, s[1], u) - Math.sin(u * Math.PI) * 30, 'n', 1, i % 2 ? 3 : 2, 0.4 + 0.6 * u);
      });
      kit.peg({ x: x, y: y, r: 23, pop: 1 + 0.4 * Math.max(0, 1 - Math.abs(k - 0.28) * 12), type: 'm', hp: model, col: k < 0.27 ? 3 : 2 }, kit.now);
      if (k < 0.45) { var b = path([[30, 170, 0], [160, 92, 0.27], [205, 20, 0.45]], k); ball(b[0], b[1]); }
      word(model + '. model', 46, 24, 15);
    },
    target: function (t) {
      var k = (t % 3) / 3, xs = [90, 150, 210, 270];
      xs.forEach(function (x, i) { var at = 0.2 + i * 0.13; if (k < at) peg(x, 70, 'n', 1, i % 2 ? 3 : 2); burst(x, 70, (k - at) * 4, kit.now[i % 2 ? 3 : 2]); rise('+' + 10 * (i + 1), x, 52, (k - at) * 2.5); });
      if (k < 0.75) ball(-10 + k / 0.75 * 345, 70, 9);
    },
    hard: function (t) {
      var k = (t % 5) / 5, hp = k < 0.22 ? 2 : k < 0.5 ? 1 : 0, x = 160, y = 66;
      var p = path([[40, 140, 0], [149, 82, 0.22], [58, 40, 0.36], [153, 82, 0.5], [230, 140, 0.64]], k);
      if (hp) peg(x, y, 'h', hp);
      burst(x, y, (k - 0.5) * 3.5, PAPER);
      if (k < 0.64) ball(p[0], p[1], 9);
      if (k > 0.5) { var d = part(k, 0.5, 0.74); if (k < 0.74) spin(x, y - Math.sin(d * Math.PI) * 26 + d * d * 70, 11, t * 11); else { burst(x, 136, (k - 0.74) * 3, GOLD); rise('+' + COIN, x, 128, (k - 0.74) * 4, GOLD); } }
      word(hp === 2 ? '1) Sağlam' : hp === 1 ? '2) Çatlak' : '3) Kırıldı', 12, 18, 14, GOLD, 'left');
    },
    bomb: function (t) {
      var k = (t % 4) / 4, x = 160, y = 86, lit = k > 0.3, gone = k > 0.45;
      var around = [[108, 60, 'n'], [160, 34, 'h'], [214, 60, 'n'], [106, 116, 'h'], [216, 116, 'n'], [48, 86, 'n'], [276, 86, 'n']];
      around.forEach(function (a, i) { var near = i < 5; if (!gone || !near) peg(a[0], a[1], a[2], a[2] === 'h' ? 2 : 1, i % 2 ? 3 : 2); if (near) burst(a[0], a[1], (k - 0.45) * 3); });
      if (!lit) { peg(x, y, 'b'); var b = path([[40, 160, 0], [152, 100, 0.3]], k); ball(b[0], b[1]); }
      else if (!gone) { if (Math.sin(t * 40) > 0) kit.disc(x, y, 22, 'rgba(255,246,228,.5)'); peg(x, y, 'b'); }
      var w = part(k, 0.45, 0.65); if (w > 0 && w < 1) { g.fillStyle = 'rgba(255,246,228,' + 0.35 * (1 - w) + ')'; g.beginPath(); g.arc(x, y, RULES.bomb.radius * Math.min(1, w * 2), 0, TAU); g.fill(); }
    },
    split: function (t) {
      var k = (t % 3) / 3, x = 160, y = 96;
      if (k < 0.35) { peg(x, y, 's'); ball(x, mix(175, y + 14, k / 0.35)); return; }
      burst(x, y, (k - 0.35) * 3, PAPER);
      var u = k - 0.35;
      [-0.7, 0, 0.7].forEach(function (a) { ball(x + Math.sin(a) * u * 260, y - Math.cos(a) * u * 210 + u * u * 190); });
    },
    sling: function (t) {
      var k = (t % 3.4) / 3.4, pull = part(k, 0.08, 0.38), e = pull * pull * (3 - 2 * pull), fly = part(k, 0.52, 0.9);
      var px = 160 - 26 * e, py = 130 + 34 * e;
      if (k >= 0.52) { px = 160; py = 130 + Math.sin(fly * 30) * 12 * (1 - fly); }
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(134, 130); g.lineTo(px, py); g.lineTo(186, 130); g.stroke();
      kit.disc(134, 130, 7, PAPER); kit.disc(186, 130, 7, PAPER);
      if (k < 0.52) { ball(px, py, 11); if (pull > 0.5) for (var i = 1; i < 8; i++) kit.disc(160 + i * 13 * e, 130 - i * 17 * e + i * i * 0.9, 4 - i * 0.3, PAPER); }
      else if (fly < 1) ball(160 + fly * 150, 130 - fly * 210 + fly * fly * 130, 11);
      word(k < 0.4 ? 'çek' : k < 0.52 ? 'nişan al' : 'bırak', 14, 20, 16, GOLD, 'left');
    },
    versus: function (t) {
      var k = (t % 4) / 4;
      [false, true].forEach(function (iron, i) {
        var x = 80 + i * 160, y = 70, hit1 = 0.25, hit2 = 0.6;
        var hp = iron ? (k < hit1 ? 2 : 0) : k < hit1 ? 2 : k < hit2 ? 1 : 0;
        var p = iron ? path([[x, 175, 0], [x, 88, hit1], [x + 30, 120, 0.45], [x + 40, 185, 0.65]], k) : path([[x, 175, 0], [x, 88, hit1], [x, 140, 0.43], [x, 88, hit2], [x + 34, 185, 0.85]], k);
        if (hp) peg(x, y, 'h', hp); burst(x, y, (k - (iron ? hit1 : hit2)) * 3, PAPER);
        ball(p[0], p[1], iron ? 12 : 9, iron);
        word(iron ? 'Balyoz: 1 vuruş' : 'Normal: 2 vuruş', x, 18, 13, GOLD);
      });
      g.fillStyle = 'rgba(255,246,228,.2)'; g.fillRect(159, 30, 2, 150);
    },
    catcher: function (t) {
      var T = 2.4, k = (t % T) / T, at = Math.floor(t / T) * T + T * 0.6;
      function cx(v) { return 160 + Math.sin(v * 1.5) * 100; }
      var x = cx(t), tx = cx(at);
      g.fillStyle = INK; kit.round(x - 36, 122, 72, 22, 11); g.fill(); g.fillStyle = PAPER; kit.round(x - 36, 118, 72, 22, 11); g.fill(); word('+1', x, 130, 14, INK);
      if (k < 0.6) { var u = k / 0.6; ball(mix(160, tx, u), 16 + 100 * u * u, 10, false, u * 8); }
      else { burst(tx, 120, (k - 0.6) * 3); rise('+1 top', x, 104, (k - 0.6) * 2.5, GOLD); }
    },
    wallet: function (t) {
      var k = (t % 3.5) / 3.5, x = 190;
      if (k < 0.2) { peg(x, 36, 'h', 1); ball(mix(250, x + 14, k / 0.2), mix(130, 48, k / 0.2)); }
      burst(x, 36, (k - 0.2) * 3, PAPER);
      if (k >= 0.2 && k < 0.5) { var d = part(k, 0.2, 0.5); spin(x, 36 - Math.sin(d * Math.PI) * 20 + d * d * 108, 12, t * 11); }
      if (k >= 0.5) { burst(x, 144, (k - 0.5) * 3, GOLD); if (k < 0.7) rise('+' + COIN, x, 138, (k - 0.5) * 4, GOLD);
        else { var f = part(k, 0.7, 0.86), e = f * f * (3 - 2 * f); spin(mix(x, 34, e), mix(120, 24, e), 12, f * 9); } }
      g.fillStyle = INK; kit.round(16, 10, 92, 28, 14); g.fill(); spin(32, 24, 9, 0);
      word(String(k > 0.86 ? 100 + COIN : 100), 48, 25, 16, PAPER, 'left');
    }
  };

  /* ---------- Sayfa parçaları ---------- */
  function stage(name, h) { return '<canvas class="wk-stage" data-scene="' + name + '" data-h="' + (h || 180) + '" width="640" height="' + (h || 180) * 2 + '"></canvas>'; }
  function chips(list) { return '<div class="wk-chips">' + list.map(function (c) { return '<span><small>' + c[0] + '</small><b>' + c[1] + '</b></span>'; }).join('') + '</div>'; }
  function steps(list) { return '<ol class="wk-steps">' + list.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>'; }
  function table(head, rows) { return '<table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
  function block(title, tag, body) { return '<article><header><h3>' + title + '</h3>' + (tag ? '<em' + (tag === 'Şart' ? ' class="must"' : '') + '>' + tag + '</em>' : '') + '</header>' + body + '</article>'; }
  function p(s) { return '<p>' + s + '</p>'; }

  var ironPrice = item(ITEMS, 'iron1').price, catchPrice = item(ABILITIES, 'catcher').price;
  var TABS = [
    ['Engeller', function () { return [
      block('Hedef', 'Şart', stage('target', 140) + chips([['Vuruş', '1'], ['Top', 'içinden geçer'], ['Puan', '10 × seri']]) +
        p('Bölümü bitirmek için temizlemen gereken tek şey bunlar. Aynı atışta art arda kırdıkça her biri daha çok puan verir: 10, 20, 30… en fazla 200.') +
        p('Top hedefin içinden geçerken hafif yavaşlar.')),
      block('Sert engel', 'İsteğe bağlı', stage('hard') + chips([['Vuruş', RULES.hard.hp], ['Balyozla', Math.max(1, RULES.hard.hp - RULES.iron.damage + 1)], ['Para şansı', '%' + pct], ['Para', '+' + COIN]]) +
        steps(['<b>Sağlam:</b> ortasında X işareti var. Top güçlüce seker.', '<b>Çatlak:</b> ilk vuruştan sonra. Bir vuruş daha yeter.', '<b>Kırıldı:</b> %' + pct + ' ihtimalle içinden para düşer.']) +
        p('Bölümü geçmek için kırman gerekmez. Yolunu kapatır, atışını saptırır; bölüm bitince kalanlar kendiliğinden dağılır.')),
      block('Bomba', 'İsteğe bağlı', stage('bomb') + chips([['Vuruş', '1'], ['Etki', 'geniş daire']]) +
        p('Vurunca kısa bir an sonra patlar. Dairenin içindeki her şeyi tek seferde kırar: hedefler, sert engeller ve diğer bombalar. Yan yana bombalar zincirleme patlar.') +
        p('Patlamayla kırılan sert engelden de para düşebilir.')),
      block('Çoğaltıcı', 'Riskli', stage('multi') + chips([['Hak', CHARGES], ['Top', 'içinden geçer'], ['Bomba', '1 hak götürür']]) +
        p('Tek gözlü bir tuzak: dişleri kalan hakkıdır. İçinden top geçince yeni puan topları fırlatır; atış başına bir kez çalışır. Çıkan toplar da hedeftir, temizlemen gerekir. Hakkı bitince parçalanır.') +
        table(['Model', 'Ne yapar', 'Bölüm'], [['Uykulu (mor)', '5–7 topu tek öbek yapar'], ['Hırçın (pembe)', '6–10 topu çevresine dizer'], ['Azılı (kırmızı)', '9–12 top ve 1–2 sert engel koyar; parçalanırken de top saçar']].map(function (r, i) {
          return [r[0], r[1], Object.keys(MULTI).filter(function (n) { return MULTI[n] === i + 1; }).join(', ')];
        }))),
      block('Bölücü', 'İsteğe bağlı', stage('split') + chips([['Vuruş', '1'], ['Sonuç', (RULES.split.angles.length + 1) + ' top'], ['Havada', 'en çok ' + (RULES.split.max + RULES.split.angles.length - 1) + ' top']]) +
        p('Vuran top yanına ' + RULES.split.angles.length + ' kopya daha alır. Kopyalar asıl topun türünü taşır: balyozdan balyoz çıkar. Havada zaten ' + RULES.split.max + ' veya daha çok top varsa yeni kopya çıkmaz.'))
    ].join(''); }],

    ['Toplar', function () { return [
      block('Normal top', '', stage('sling', 190) + chips([['Atış', 'geri çek, bırak'], ['Tükenirse', 'kaybedersin']]) +
        p('Ne kadar çok çekersen o kadar hızlı gider. Noktalar yalnızca yolun başını gösterir. Duvarlardan ve tavandan seker.')),
      block('Balyoz top', 'Dükkan', stage('versus', 190) + table(['Özellik', 'Normal', 'Balyoz'], [
          ['Sert engel', '2 vuruş', '1 vuruş'],
          ['Ağırlık', 'normal', 'daha ağır'], ['Duvardan sekme', 'canlı', 'sönük'], ['Hedeften geçiş', 'yavaşlar', 'neredeyse hiç']]) +
        chips([['Fiyat', ironPrice], ['En fazla', INVENTORY.iron.cap()], ['Bölüm geçince', 'kalır']]) +
        p('Sağ alttaki düğmeyle takılır. Normal top hakkını azaltmaz ama yıldız hesabında atılmış sayılır. Normal topların bitince kendiliğinden takılır.')),
      block('Top tutucu', 'Yetenek', stage('catcher', 160) + chips([['Fiyat', catchPrice], ['Alım', 'tek sefer'], ['Boss', 'çalışmaz']]) +
        p('Altta sağa sola gezer. İçine düşen top sana geri döner. Dükkandan istediğin zaman kapatıp açabilirsin.')),
      block('Ek top fiyatları', 'Dükkan', table(['Paket', 'Fiyat', 'Top başı'], ITEMS.filter(function (i) { return i.gives === 'ball'; }).map(function (i) { return [i.name, i.price, i.price / i.qty]; })) +
        p('Satın alınan toplar yıldız ve kalan top bonusu kazandırmaz. Bölüm içinde en fazla ' + INVENTORY.ball.cap(0) + ', bölüm dışında ' + INVENTORY.ball.cap(null) + ' top sınırı vardır.'))
    ].join(''); }],

    ['Bölümler', function () { return [
      block('Bölüm kaşifi', 'Canlı', '<canvas class="wk-stage wk-map" data-scene="map" data-h="300" width="640" height="600"></canvas>' +
        '<div class="wk-step">' + [[-10, '−10'], [-1, '−1'], [1, '+1'], [10, '+10']].map(function (b) { return '<label data-a="lv" data-v="' + b[0] + '"><span>' + b[1] + '</span>' + HX + '</label>'; }).join('') + '</div><div class="wk-info"></div>'),
      block('Bölüm türleri', '', table(['Tür', 'Hangi bölüm', 'Özellik'], [
          ['<i class="dot" style="background:#2FA45A"></i>Rahat', '1, 6, 11, 21…', 'nefes bölümü'],
          ['<i class="dot" style="background:#1780D0"></i>Normal', 'aradakiler', 'yavaş yavaş zorlaşır'],
          ['<i class="dot" style="background:#E5432F"></i>Zor', '8, 16, 24…', 'daha sıkı toplar']]) +
        p('İlk 99 bölüm tek tek elle tasarlandı. Aynı bölüm her açılışta aynı dizilir.')),
      block('Yeni özellikler', '', table(['Bölüm', 'Gelen'], [['4', 'Bomba'], ['7', 'Bölücü'], ['11', 'Sert engel'], ['13', 'Çoğaltıcı (uykulu)'], ['31', 'Çoğaltıcı (hırçın)'], ['61', 'Çoğaltıcı (azılı)']])),
      block('Yıldızlar', '', table(['Yıldız', 'Gereken'], [['★★★', 'bölüm toplarının en az üçte biri artsın'], ['★★', 'en az altıda biri artsın'], ['★', 'bölümü bitirmek yeter']]))
    ].join(''); }],

    ['Boss', function () {
      return [
        block('Kapıyı çalan fırsat', '', chips([['İlk boss', '21–40'], ['Bölge', '20 bölüm'], ['Sonuç', 'yola devam']]) +
          p('Boss bir bölüm değildir: bir bölümü bitirip sonrakine geçerken araya girer. Yenersen ganimet senin; kaybedersen yine sıradaki bölüme geçersin.') +
          p('İlk 20 bölümde boss yoktur.') +
          p('<b>İlk boss savaşı hazırlanıyor.</b> Şimdilik hiçbir geçişte boss çıkmaz.')),
        block('Ne zaman gelir?', '', steps([
          'Her bölgede en az bir kez, ' + HUNT.first[0] + '.–' + HUNT.first[1] + '. bölümlerden birinin ardından kapıyı çalar.',
          'Kaybedersen geri gelebilir: en az ' + HUNT.gap + ' bölüm sonra, her geçişte %' + Math.round(HUNT.chance * 100) + ' ihtimalle.',
          'Bölgenin ' + HUNT.last + '. bölümünden sonra ya da ' + HUNT.max + '. karşılaşmadan sonra izini kaybettirir.',
          '<b>Ustalara:</b> bölgenin 20 bölümünü de 3 yıldızla bitirirsen (60/60) geri döner; yenene kadar tekrar karşına çıkabilir.'])),
        block('Afiş', '', p('Bölüm haritasında her bölgenin altında durur. Boss’u yenene kadar yalnızca gözlerini görürsün.'))
      ].join('');
    }],

    ['Laflar', function () { return block('Kayıp yazıları', TAUNTS.reduce(function (n, t) { return n + (t.id.indexOf('boss') ? t.lines.length : 0); }, 0) + ' laf',
        p('Bölümü kaybedince ekranda çıkan yazı, nasıl kaybettiğine göre seçilir. Bir gruptaki yazılar bitmeden aynısı tekrar gelmez.') +
        p('Birden fazla durum uyarsa sıra şöyle: kıl payı, üst üste kayıp, top satın alma, sonra kalan hedef oranı.')) +
      TAUNTS.filter(function (t) { return t.id.indexOf('boss'); }).map(function (t) { return block(t.name, '', p(t.when.charAt(0).toLocaleUpperCase('tr-TR') + t.when.slice(1) + '.') + table(['Yazılar'], t.lines.map(function (l) { return [l]; }))); }).join('') +
      block('Kazanma yazıları', '', p('Nasıl oynadığına göre seçilir. Birden fazla durum uyarsa biri gelir; hiçbiri uymazsa yıldız yazısı çıkar.')) +
      [['1 yıldız', 'Az topla bitirince', PRAISE[0]], ['2 yıldız', 'İyi bitirince', PRAISE[1]], ['3 yıldız', 'Çok top artınca', PRAISE[2]],
        ['Tek atış', 'Bölümü tek topla bitirince (mor yazı)', 'tek'], ['Son top', 'Elindeki son topla bitirince', 'sonTop'], ['Boş atışlar', '1–2 yıldız ve en az 2 boş atış', 'iska'],
        ['Engelciler', '1–2 yıldız ve sert engele en az 5 vuruş', 'duvar'], ['Uzun seri', '2–3 yıldız ve 15+ seri', 'seri'], ['Zorlu seri', '1 yıldız ve 15+ seri', 'serizor'],
        ['Bol kazanç', '350+ para kazanınca', 'kazanc'], ['Tam isabet', '3 yıldız ve hiç boş atış yok', 'isabet'], ['İnat', 'En az 2 kayıptan sonra geçince', 'inat'], ['Takviye', 'Top satın alıp geçince', 'para']]
        .map(function (w) { var list = typeof w[2] === 'string' ? SPECIAL_PRAISE[w[2]] : w[2]; return block(w[0], '', p(w[1] + '.') + table(['Yazılar'], list.map(function (l) { return [l]; }))); }).join('') +
      block('Dizi ve film replikleri', 'Spoilersız', p('Her replik yalnızca kendi durumunda, nadiren çıkar; bir replikten sonra bir süre yenisi gelmez. Aynı anda birkaç durum uyarsa replik bunların arasından rastgele seçilir. Kazanma ve kaybetme replikleri ayrıdır.')) +
      [['win', 'Kazanınca'], ['lose', 'Kaybedince']].map(function (s) { return block(s[1], '', table(['Replik', 'Ne zaman, hangi sahne'], QUOTES.filter(function (x) { return x.side === s[0]; }).map(function (x) {
        return [x.line + '<br><small>' + x.source + '</small>', '<b>' + x.when + '.</b> ' + x.scene]; }))); }).join('') +
      block('Beklemede', 'Oyunda yok', table(['Replik', 'Ne zaman gelecek'], WAITING.map(function (w) { return [w[0] + '<br><small>' + w[1] + '</small>', w[2]]; }))); }],

    ['Para', function () { return [
      block('Sert engelden para', 'Şanslı', stage('wallet', 170) + chips([['Şans', '%' + pct], ['Tutar', '+' + COIN], ['Ne zaman', 'tam kırılınca']]) +
        p('Paranın rastgele çıktığı tek yer burası. Alta çarpınca cüzdana geçer. Ortalama olarak 7 sert engelli bir bölümü tamamen kırarsan yaklaşık ' + (7 * kit.chance * COIN).toLocaleString('tr-TR') + ' para eder.')),
      block('Tüm kazanç kaynakları', '', table(['Kaynak', 'Şans', 'Tutar'], [
          ['Sert engeli kırmak', '%' + pct, '+' + COIN],
          ['Yeni bölümü bitirmek', '%100', 'puanın %15 / %20 / %30’u (yıldıza göre), en çok ' + econ.cap],
          ['Artan her bölüm topu', '%100', '+' + econ.ball + ' puan'],
          ['Boss yenmek', '%100', econ.boss],
          ['Eski bölümü tekrar', '%100', 'puan ÷ ' + econ.oldPart + ', en çok ' + econ.oldCap],
          ['Bölümü kaybetmek', '—', 'puanın %3’ü, en çok ' + econ.loseCap]]) +
        p('Artan top bonusu da üst sınıra dahildir. Hedef, bomba, bölücü ve kılıç para düşürmez; yalnızca puan verir.')),
      block('Puan nasıl toplanır?', '', table(['Olay', 'Puan'], [['Engel kırmak', '10 × seri (en çok 200)'], ['Aynı atışta 5 / 10 / 15 seri', '+100 / +250 / +500']])),
      block('Nereye harcanır?', 'Dükkan', table(['Ürün', 'Fiyat'], ITEMS.map(function (i) { return [i.name, i.price]; }).concat(ABILITIES.map(function (a) { return [a.name, a.price]; }), SKINS.filter(function (s) { return s.price; }).map(function (s) { return [s.name + ' kaplama', s.price]; }))))
    ].join(''); }],

    ['Kaplamalar', function () {
      var mine = owned(), worn = skin();
      return block('Koleksiyon', SKINS.filter(function (s) { return !s.price || mine.indexOf(s.id) >= 0; }).length + ' / ' + SKINS.length,
        p('Yalnızca görünüşü değiştirir, oyuna etkisi yoktur. Balyoz topta kaplama kullanılmaz.') +
        '<div class="wk-skins">' + SKINS.map(function (s, i) {
          var has = !s.price || mine.indexOf(s.id) >= 0;
          return '<figure><canvas data-scene="skin" data-id="' + s.id + '" data-i="' + i + '" data-h="150" width="300" height="300" style="background:' + s.tone + '"></canvas><figcaption><b>' + s.name + '</b><small' + (worn === s.id ? ' class="on"' : '') + '>' + (worn === s.id ? 'takılı' : has ? 'sende var' : s.price + ' para') + '</small></figcaption></figure>';
        }).join('') + '</div>');
    }]
  ];

  /* ---------- Bölüm kaşifi ve ejderha ---------- */
  var level = 1, layout = null;
  var KINDS = ['Petek', 'Halkalar', 'Dalgalar', 'Ok uçları', 'İki küme'], HARDS = ['Kale', 'Elmas', 'Sıralı duvarlar', 'Çifte halka'];
  function pick(n) {
    level = Math.max(1, Math.min(999, n));
    var d = kit.plan(level), info = el.querySelector('.wk-info');
    layout = kit.layout(level);
    function count(t) { return layout.filter(function (q) { return q.type === t; }).length; }
    var hand = level < 100;
    var type = d.hard ? 'Zor' : d.easy ? 'Rahat' : 'Normal';
    info.innerHTML = '<h4>Bölüm ' + level + ' · ' + type + '</h4>' +
      chips([['Diziliş', hand ? 'Özel' : d.hard ? HARDS[(Math.floor(level / 8) + 3) % 4] : KINDS[(level - 1) % 5]], ['Top', d.ammo], ['Hedef', count('n')], ['Sert', count('h')], ['Bomba', count('b')], ['Bölücü', count('s')], ['Çoğaltıcı', count('m')]]);
  }

  /* ---------- Döngü ---------- */
  function draw(cv, t, dt) {
    var name = cv.getAttribute('data-scene'), h = +cv.getAttribute('data-h');
    g = cv.getContext('2d');
    kit.paint(g, function () {
      if (name === 'skin') {
        var i = +cv.getAttribute('data-i'), hop = Math.abs(Math.sin(t * 3 + i)), sq = Math.max(0, 1 - hop * 5) * 0.18;
        g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 150, 150);
        for (var j = 0; j < 10; j++) { var a = j / 10 * TAU + t * 0.3; g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(75, 75); g.arc(75, 75, 130, a, a + 0.28); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(75, 130, 36 - hop * 12, 7 - hop * 2, 0, 0, TAU); g.fill();
        g.translate(75, 90 - hop * 30 + sq * 36); g.scale(1 + sq, 1 - sq); g.rotate(Math.sin(t * 1.7 + i) * 0.6); paintBall(g, 36, cv.getAttribute('data-id'), true);
        return;
      }
      g.setTransform(2, 0, 0, 2, 0, 0);
      if (name === 'map') {
        var th = kit.theme(level); g.fillStyle = th[0]; g.fillRect(0, 0, 320, h);
        if (th.length > 4) { g.fillStyle = th[4]; g.fillRect(160, 0, 160, h); }
        var k = Math.min(320 / 360, h / (kit.bottom - 110));
        g.translate((320 - 360 * k) / 2, 0); g.scale(k, k); g.translate(0, -118);
        layout.forEach(function (q) { kit.peg({ x: q.x, y: q.y, r: 15, pop: 1, type: q.type, hp: q.hp, col: q.col }, th); });
        return;
      }
      g.fillStyle = ROOM; g.fillRect(0, 0, 320, h);
      SCENE[name](t);
    });
  }
  var last = 0;
  function loop(now) {
    if (!el.isConnected) return;
    requestAnimationFrame(loop);
    var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
    var view = box.getBoundingClientRect();
    demos.forEach(function (cv) { // yalnızca ekranda görünen sahneler çizilir
      var r = cv.getBoundingClientRect();
      if (r.bottom > view.top && r.top < view.bottom) draw(cv, now / 1000, dt);
    });
  }

  /* ---------- Kurulum ---------- */
  el.className = 'wiki pattern'; el.style.setProperty('--c', color);
  el.innerHTML = '<div class="wk-head"><h2>Wiki</h2><label class="x" data-a="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label></div><nav class="wk-tabs">' +
    TABS.map(function (tab, i) { return '<label class="tab" data-a="tab" data-i="' + i + '"><span>' + tab[0] + '</span>' + HX + '</label>'; }).join('') + '</nav><div class="wiki-list"></div>';
  root.appendChild(el);
  var box = el.querySelector('.wiki-list'), nav = el.querySelector('.wk-tabs');

  function show(i) {
    if (i === cur) return;
    var dir = i > cur ? 1 : -1; cur = i; box.scrollTop = 0;
    el.querySelectorAll('.tab').forEach(function (t, j) { t.classList.toggle('on', j === i); });
    var on = el.querySelectorAll('.tab')[i];
    nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
    box.innerHTML = TABS[i][1]();
    demos = [].slice.call(box.querySelectorAll('canvas'));
    if (box.querySelector('.wk-map')) pick(level);
    box.querySelectorAll('article').forEach(function (a, j) {
      a.animate([{ opacity: 0, transform: 'translate(' + 40 * dir + 'px,24px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(j, 4) * 70, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' });
    });
  }
  el.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return;
    var t = e.target.closest('[data-a]'); if (!t) return;
    var a = t.getAttribute('data-a'), v = +t.getAttribute('data-v');
    setTimeout(function () { // önce titreşim
      if (closing) return;
      if (a === 'tab') show(+t.getAttribute('data-i'));
      else if (a === 'lv') pick(level + v);
      else {
        closing = true;
        el.animate([{ transform: 'none' }, { transform: 'translateY(-102%)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = function () { el.remove(); };
      }
    }, 50);
  };
  show(0);
  el.animate([{ transform: 'translateY(-102%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  requestAnimationFrame(loop);
}
