// Dükkan: puanla top alınır; alınanlar sıraya (sapan-stock) yazılır, oyun ekranında uçarak eklenir
export var PRICE = 300;
export var BAG = '<svg viewBox="0 0 24 24"><path d="M5 8.5h14l-1.1 11.2a1.5 1.5 0 0 1-1.5 1.3H7.6a1.5 1.5 0 0 1-1.5-1.3zM8.5 11V7a3.5 3.5 0 0 1 7 0v4"/></svg>';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
var ITEMS = [{ n: 1, name: '1 top', tone: '#FFC93C' }, { n: 3, name: '3 top', tone: '#5CE1C6' }, { n: 5, name: '5 top', tone: '#FF6B57', wide: true }];
// kartlardaki top dizilişleri (merkeze göre)
var SPOTS = { 1: [[0, 0]], 3: [[-23, 13], [23, 13], [0, -21]], 5: [[-64, 8], [-32, -10], [0, 8], [32, -10], [64, 8]] };

function read(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

export function openShop(root, color, onClose) {
  var el = document.createElement('div'), closing = false, coins = read('sapan-coins'), shown = coins;
  el.className = 'shop pattern'; el.style.setProperty('--c', color);
  var cards = ITEMS.map(function (it) {
    var balls = SPOTS[it.n].map(function (p, i) { return '<i style="--x:' + p[0] + 'px;--y:' + p[1] + 'px;--d:' + (i * -0.23) + 's"></i>'; }).join('');
    return '<div class="item' + (it.wide ? ' wide' : '') + '" style="--t:' + it.tone + '"><div class="art">' + balls + '</div><h3>' + it.name + '</h3>' +
      '<label class="price" data-n="' + it.n + '"><span><em class="coin"></em>' + it.n * PRICE + '</span>' + HX + '</label></div>';
  }).join('');
  el.innerHTML = '<div class="awning"></div><header><label class="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label>' +
    '<div class="wallet"><em class="coin"></em><b>' + coins + '</b></div></header><h2>Dükkan</h2><div class="items">' + cards + '</div>' +
    '<footer><span></span><div class="basket"></div></footer>';
  root.appendChild(el);
  var wallet = el.querySelector('.wallet b'), note = el.querySelector('footer span'), basket = el.querySelector('.basket');

  function paint(said) {
    var stock = read('sapan-stock');
    note.textContent = said || (stock ? 'çıkınca ' + stock + ' top eklenecek' : 'her top ' + PRICE + ' puan');
    basket.innerHTML = new Array(Math.min(stock, 14) + 1).join('<i></i>');
    el.querySelectorAll('.price').forEach(function (b) { b.classList.toggle('no', coins < b.getAttribute('data-n') * PRICE); });
  }
  function count() { // cüzdan sayacı akarak azalır
    if (!el.isConnected) return;
    shown += (coins - shown) * 0.18; if (Math.abs(shown - coins) < 1) shown = coins;
    wallet.textContent = Math.round(shown);
    if (shown !== coins) requestAnimationFrame(count);
  }
  function fly(from, i) { // top karttan sepete uçar
    var a = from.getBoundingClientRect(), b = basket.getBoundingClientRect(), o = el.getBoundingClientRect();
    var ball = document.createElement('i'); ball.className = 'flyer'; el.appendChild(ball);
    var x0 = a.left + a.width / 2 - o.left - 11, y0 = a.top + a.height / 2 - o.top - 11, x1 = b.left + b.width / 2 - o.left - 11, y1 = b.top - o.top - 4;
    function at(x, y, s) { return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; }
    ball.animate([{ transform: at(x0, y0, 1.3) }, { transform: at((x0 + x1) / 2 + (i - 2) * 26, Math.min(y0, y1) - 70, 1.5), offset: 0.4 }, { transform: at(x1, y1, 0.6) }],
      { duration: 620, delay: i * 80, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'both' }).onfinish = function () { ball.remove(); };
  }
  function buy(btn) {
    var n = +btn.getAttribute('data-n'), card = btn.parentNode;
    if (coins < n * PRICE) {
      card.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 340 });
      paint((n * PRICE - coins) + ' puan daha lazım'); return;
    }
    coins -= n * PRICE; write('sapan-coins', coins); write('sapan-stock', read('sapan-stock') + n); count();
    card.animate([{ transform: 'none' }, { transform: 'scale(.94)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    for (var i = 0; i < n; i++) fly(card.querySelector('.art'), i);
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
  paint();
  el.animate([{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
  el.querySelectorAll('.item').forEach(function (c, i) {
    c.animate([{ opacity: 0, transform: 'translateY(60px) rotate(' + (i % 2 ? 4 : -4) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 160 + i * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
  });
}
