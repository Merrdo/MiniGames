// Oyun içi wiki: duraklatma ekranından açılır. Yeni özellik eklenince PAGES'e bir satır yeter.
// Fiyat ve oranlar katalogdan / oyundan okunur, elle güncellemek gerekmez.
import { ITEMS, ABILITIES, INVENTORY } from './catalog.js';
import { STALL } from './shop.js';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';

export var BOOK = '<svg viewBox="0 0 48 48"><g stroke="#14142B" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path d="M24 12C19 8 11 8 5 10v28c6-2 14-2 19 2z" fill="#FFF6E4"/><path d="M24 12c5-4 13-4 19-2v28c-6-2-14-2-19 2z" fill="#FFF6E4"/><path d="M10 17c3-1 6-.5 9 1M10 24c3-1 6-.5 9 1M10 31c3-1 6-.5 9 1M29 18c3-1.500 6-2 9-1" fill="none"/><path d="M31 9v17l3.500-3 3.500 3V8" fill="#E5432F"/></g></svg>';

function price(list, id) { return list.filter(function (i) { return i.id === id; })[0].price; }

function pages(info) { // [ikon, ad, açıklama, etiket]
  return [
    { id: 'pegs', name: 'Engeller', rows: [
      ['peg', 'Hedef', 'Tek vuruşta patlar, top içinden geçer. Hepsini temizleyince bölüm biter.', 'Şart'],
      ['hard', 'Sert engel', 'Top ondan seker. İki vuruşta, balyozla tek vuruşta kırılır. Kırınca %' + info.chance + ' ihtimalle +' + info.coin + ' puan düşer.', 'İsteğe bağlı'],
      ['bomb', 'Bomba', 'Patlayınca çevresindeki her şeyi, sert engelleri de kırar.', 'İsteğe bağlı'],
      ['split', 'Bölücü', 'Vuran top üçe bölünür.', 'İsteğe bağlı']
    ] },
    { id: 'balls', name: 'Toplar', rows: [
      ['ball', 'Normal top', 'Geri çek, nişan al, bırak. Toplar biterse ve hedef kaldıysa bölümü kaybedersin.'],
      ['iron', 'Balyoz top', 'Ağırdır, sert engeli tek vuruşta kırar. Sağdaki düğmeyle takılır, normal top bitince kendiliğinden gelir. En fazla ' + INVENTORY.iron.cap() + ' tane taşınır. Dükkanda ' + price(ITEMS, 'iron1') + ' puan.'],
      ['catcher', 'Top tutucu', 'Altta gezen tutucuya düşen top sana geri döner. Bir kez alınır: ' + price(ABILITIES, 'catcher') + ' puan. Boss bölümünde yoktur.'],
      ['shop', 'Dükkan', 'Ek top (' + price(ITEMS, 'ball1') + ' puandan başlar), balyoz, yetenek ve kaplama satılır.']
    ] },
    { id: 'score', name: 'Kazanç', rows: [
      ['combo', 'Seri', 'Aynı atışta art arda kırdıkça puan katlanır, en fazla x20.'],
      ['coin', 'Cüzdan', 'Bölüm bitince puanının bir kısmı cüzdana geçer. Artan her top bonus verir. Eski bölümü tekrar oynamak çok az kazandırır.'],
      ['star', 'Yıldız', 'Bölüm toplarının yarısı artarsa 3, çeyreği artarsa 2, yoksa 1 yıldız. Satın alınan toplar sayılmaz, balyoz atışı yıldızı düşürür.'],
      ['easy', 'Rahat bölüm', '1, 9, 17… Daha çok top ve bomba verir.'],
      ['tough', 'Zor bölüm', '8 ve katları. Daha az top, özel diziliş.']
    ] },
    { id: 'boss', name: 'Boss', rows: [
      ['head', 'Üç başlı ejderha', 'Her 20. bölümde gelir. İşaretli kafaya vur. Her kafanın 3 canı vardır; bir atış en fazla bir kez hasar verir.'],
      ['helmet', 'Miğfer', 'İnip kalkar. Kapalıyken vuruş işlemez, açılmasını bekle.'],
      ['sword', 'Kılıçlar', 'Kalkan gibi döner, 3 darbede kırılır. Her yeni kafada yenilenir.'],
      ['fire', 'Alev', 'Normal topu yakar. Balyoz alevi ezip geçer.'],
      ['heal', 'İyileşme', 'Art arda 2 atışta hasar veremezsen kafa 1 can yeniler. Bir kafayı indirince +4 top kazanırsın.']
    ] }
  ];
}

export function openWiki(root, color, info) { // info: { chance, coin, icon(ad) }
  var el = document.createElement('div'), list = pages(info), cur = 0, closing = false;
  el.className = 'wiki pattern'; el.style.setProperty('--c', color);
  el.innerHTML = '<header><h2>Wiki</h2><label class="x" data-a="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label></header><nav class="tabs">' +
    list.map(function (p, i) { return '<label class="tab" data-a="tab" data-i="' + i + '"><span>' + p.name + '</span>' + HX + '</label>'; }).join('') + '</nav><div class="wiki-list"></div>';
  root.appendChild(el);
  var box = el.querySelector('.wiki-list');
  function show(i) {
    cur = i; box.scrollTop = 0;
    el.querySelectorAll('.tab').forEach(function (t, j) { t.classList.toggle('on', j === i); });
    box.innerHTML = list[i].rows.map(function (r) {
      return '<article><i>' + (r[0] === 'shop' ? STALL : '<img alt="" src="' + info.icon(r[0]) + '">') + '</i><div><h3>' + r[1] + '</h3>' +
        (r[3] ? '<em' + (r[3] === 'Şart' ? ' class="must"' : '') + '>' + r[3] + '</em>' : '') + '<p>' + r[2] + '</p></div></article>';
    }).join('');
    box.querySelectorAll('article').forEach(function (a, j) {
      a.animate([{ opacity: 0, transform: 'translateY(30px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: j * 55, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
    });
  }
  el.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return;
    var t = e.target.closest('[data-a]'); if (!t) return;
    setTimeout(function () { // önce titreşim
      if (closing) return;
      if (t.getAttribute('data-a') === 'tab') { if (+t.getAttribute('data-i') !== cur) show(+t.getAttribute('data-i')); return; }
      closing = true;
      el.animate([{ transform: 'none' }, { transform: 'translateY(-102%)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = function () { el.remove(); };
    }, 50);
  };
  show(0);
  el.animate([{ transform: 'translateY(-102%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
}
