// Dükkan: puanla top alınır; alınanlar sıraya (sapan-stock) yazılır, oyun ekranında uçarak eklenir
export var PRICE = 300;
// tek renk çanta ikonu (diğer düğme ikonlarıyla aynı dil)
export var BAG = '<svg class="bagi" viewBox="0 0 32 32"><path d="M11 12V9a5 5 0 0 1 10 0v3" fill="none" stroke-width="3" stroke-linecap="round"/><path d="M7.500 11.500h17l1.800 14.200a2.500 2.500 0 0 1-2.500 2.800H8.200a2.500 2.500 0 0 1-2.500-2.800z" fill="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
var ITEMS = [1, 3, 5];
var CARRY = 8, SPARE = 5; // bölümde en çok 8 top; bölüm dışında yedekte en çok 5
var SLING = '<svg class="sling" viewBox="0 0 120 44"><path d="M14 12L60 34L106 12" fill="none" stroke="#14142B" stroke-width="5" stroke-linejoin="round"/><circle cx="14" cy="12" r="10" fill="#FFF6E4"/><circle cx="106" cy="12" r="10" fill="#FFF6E4"/><circle cx="60" cy="31" r="13" fill="#FFF6E4"/></svg>';
function read(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

export function openShop(root, color, have, onClose) { // have: bölümdeki top sayısı (bölüm dışında null)
  var el = document.createElement('div'), closing = false, coins = read('sapan-coins'), shown = coins;
  el.className = 'shop pattern'; el.style.setProperty('--c', color);
  var deals = ITEMS.map(function (n) {
    return '<label class="price" data-n="' + n + '" aria-label="' + n + ' top"><span class="pack">' + new Array(n + 1).join('<i></i>') + '</span><span class="tag"></span>' + HX + '</label>';
  }).join('');
  var cap = have === null ? SPARE : CARRY;
  el.innerHTML = '<header><label class="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label>' +
    '<div class="wallet"><em class="coin"></em><b>' + coins + '</b></div></header><h2>Dükkan</h2><div class="deals">' + deals + '</div>' +
    '<footer><span></span>' + SLING + '<div class="slots">' + new Array(cap + 1).join('<i></i>') + '</div></footer>';
  root.appendChild(el);
  var wallet = el.querySelector('.wallet b'), note = el.querySelector('footer > span'), sling = el.querySelector('.sling'), slots = el.querySelectorAll('.slots i'), shownStock = read('sapan-stock');
  function room() { return Math.max(0, cap - (have || 0) - read('sapan-stock')); }

  function paint(said) {
    var free = room();
    note.textContent = said || (free ? '' : have === null ? 'yedek dolu' : 'toplar dolu');
    el.querySelectorAll('.price').forEach(function (b) {
      var n = +b.getAttribute('data-n'), full = n > free;
      b.querySelector('.tag').innerHTML = full ? 'yer yok' : '<em class="coin"></em>' + n * PRICE;
      b.classList.toggle('no', full || coins < n * PRICE);
    });
  }
  function heap() { // eldeki ve alınan toplar, boş yerler
    slots.forEach(function (s, i) { s.className = i < (have || 0) + shownStock ? 'on' : ''; });
  }
  function count() { // cüzdan sayacı akarak azalır
    if (!el.isConnected) return;
    shown += (coins - shown) * 0.18; if (Math.abs(shown - coins) < 1) shown = coins;
    wallet.textContent = Math.round(shown);
    if (shown !== coins) requestAnimationFrame(count);
  }
  function fly(from, i, n, slot) { // top paketten boş yerine uçar
    var dot = from.querySelectorAll('.pack i')[i], a = dot.getBoundingClientRect(), b = slots[slot].getBoundingClientRect(), o = el.getBoundingClientRect();
    var ball = document.createElement('i'); ball.className = 'flyer'; el.appendChild(ball);
    var x0 = a.left - o.left, y0 = a.top - o.top, x1 = b.left - o.left, y1 = b.top - o.top;
    function at(x, y, s) { return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; }
    ball.animate([{ transform: at(x0, y0, 1), opacity: 1 }, { transform: at(x0 + (i - (n - 1) / 2) * 14, y0 - 46, 1.3), opacity: 1, offset: 0.3 },
      { transform: at(x1, y1, 1), opacity: 1 }], { duration: 620, delay: i * 100, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' }).onfinish = function () {
      ball.remove(); shownStock++; heap();
      sling.animate([{ transform: 'scale(1.12,.84)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    };
  }
  function buy(btn) {
    var n = +btn.getAttribute('data-n');
    if (n > room() || coins < n * PRICE) {
      btn.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340 });
      paint(n > room() ? undefined : (n * PRICE - coins) + ' puan daha lazım'); return;
    }
    var first = (have || 0) + read('sapan-stock');
    coins -= n * PRICE; write('sapan-coins', coins); write('sapan-stock', read('sapan-stock') + n); count();
    btn.animate([{ transform: 'none' }, { transform: 'scale(1.04,.92)' }, { transform: 'scale(.98,1.04)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
    var plus = document.createElement('u'); plus.textContent = '+' + n; btn.appendChild(plus);
    plus.animate([{ opacity: 0, transform: 'translateY(16px) scale(.5)' }, { opacity: 1, transform: 'translateY(-18px) scale(1.2)', offset: 0.35 }, { opacity: 0, transform: 'translateY(-44px)' }], { duration: 900, easing: 'ease-out' }).onfinish = function () { plus.remove(); };
    for (var i = 0; i < n; i++) fly(btn, i, n, first + i);
    paint();
  }
  function close() {
    if (closing) return; closing = true;
    el.animate([{ transform: 'none' }, { transform: 'translateY(102%)' }], { duration: 340, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = function () { el.remove(); onClose(); };
  }
  el.onclick = function (e) {
    e.stopPropagation();
    if (e.target.tagName === 'INPUT') return;
    var x = e.target.closest('.x'), p = e.target.closest('.price');
    if (x) setTimeout(close, 50); else if (p) setTimeout(function () { if (!closing) buy(p); }, 50);
  };
  paint(); heap();
  el.animate([{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
  el.querySelectorAll('.price').forEach(function (c, i) {
    c.animate([{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 140 + i * 80, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
  });
}
