// Dükkan: puanla top alınır; alınanlar sıraya (sapan-stock) yazılır, oyun ekranında uçarak eklenir
export var PRICE = 300;
// renkli tezgâh ikonu
export var STALL = '<svg class="stall" viewBox="0 0 32 32"><rect x="6" y="13" width="20" height="14" rx="2" fill="#FFC93C"/><rect x="13" y="18" width="6" height="9" rx="1.5" fill="#14142B"/><rect x="4" y="26" width="24" height="3.5" rx="1.75" fill="#14142B"/><path d="M6 4h20l3 8H3z" fill="#E5432F"/><path d="M11.5 4h3.5l-.5 8h-5zM20.5 4H17l.5 8h5z" fill="#FFF6E4"/><path d="M3 12h6.5a3.25 3.25 0 0 1-6.5 0zM16 12h6.5a3.25 3.25 0 0 1-6.5 0z" fill="#E5432F"/><path d="M9.500 12H16a3.25 3.25 0 0 1-6.500 0zM22.5 12H29a3.25 3.25 0 0 1-6.5 0z" fill="#FFF6E4"/></svg>';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
var ITEMS = [{ n: 1, tone: '#FFC93C', h: 100 }, { n: 3, tone: '#5CE1C6', h: 122 }, { n: 5, tone: '#FF6B57', h: 146 }];
var CARRY = 8, SPARE = 5; // bölümde en çok 8 top; bölüm dışında yedekte en çok 5
// kavanoz: kapak rengi pakete göre, içinde o kadar top
function jar(it) {
  var spots = { 1: [[50, 0]], 3: [[35, 0], [65, 0], [50, 25]], 5: [[26, 0], [50, 0], [74, 0], [38, 23], [62, 23]] }[it.n];
  var balls = spots.map(function (p, i) { var y = it.h - 21 - p[1];
    return '<g class="bob" style="animation-delay:' + i * -0.27 + 's"><circle cx="' + p[0] + '" cy="' + y + '" r="12" fill="#FFF6E4" stroke="#14142B" stroke-width="3"/><circle cx="' + (p[0] - 4) + '" cy="' + (y - 4) + '" r="3" fill="#fff"/></g>'; }).join('');
  return '<svg viewBox="0 0 100 ' + it.h + '"><rect x="7" y="22" width="86" height="' + (it.h - 25) + '" rx="22" fill="#fff" fill-opacity=".22" stroke="#FFF6E4" stroke-width="4"/>' +
    balls + '<path d="M19 40v' + (it.h - 70) + '" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round" fill="none"/>' +
    '<g class="lid"><rect x="17" y="4" width="66" height="20" rx="7" fill="' + it.tone + '" stroke="#14142B" stroke-width="3.5"/><path d="M27 11h46" stroke="#14142B" stroke-opacity=".25" stroke-width="3.5" stroke-linecap="round"/></g></svg>';
}
var BASKET = '<svg viewBox="0 0 160 70"><path d="M10 22h140l-13 40a9 9 0 0 1-9 6H32a9 9 0 0 1-9-6z" fill="#D9934A" stroke="#14142B" stroke-width="4" stroke-linejoin="round"/><path d="M18 38h124M23 53h114M48 24l5 42M80 24v42M112 24l-5 42" stroke="#14142B" stroke-opacity=".3" stroke-width="4" fill="none"/><rect x="4" y="14" width="152" height="14" rx="7" fill="#EFB46A" stroke="#14142B" stroke-width="4"/></svg>';
function read(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

export function openShop(root, color, have, onClose) { // have: bölümdeki top sayısı (bölüm dışında null)
  var el = document.createElement('div'), closing = false, coins = read('sapan-coins'), shown = coins;
  el.className = 'shop pattern'; el.style.setProperty('--c', color);
  var jars = ITEMS.map(function (it) {
    return '<div class="item" data-n="' + it.n + '">' + jar(it) + '<label class="price" data-n="' + it.n + '"><b>' + it.n + ' top</b><span></span>' + HX + '</label></div>';
  }).join('');
  el.innerHTML = '<div class="awning"></div><header><label class="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label>' +
    '<div class="wallet"><em class="coin"></em><b>' + coins + '</b></div></header><h2>Dükkan</h2><div class="items">' + jars + '</div>' +
    '<footer><span></span><div class="basket">' + BASKET + '<div class="heap"></div><strong></strong></div></footer>';
  root.appendChild(el);
  var wallet = el.querySelector('.wallet b'), note = el.querySelector('footer > span'), basket = el.querySelector('.basket'), shownStock = read('sapan-stock');
  function room() { return Math.max(0, (have === null ? SPARE : CARRY - have) - read('sapan-stock')); }

  function paint(said) {
    var free = room();
    note.textContent = said || (free ? free + ' topluk yerin var' : have === null ? 'yedek dolu (en çok ' + SPARE + ')' : 'topun azalınca alabilirsin (en çok ' + CARRY + ')');
    el.querySelectorAll('.price').forEach(function (b) {
      var n = +b.getAttribute('data-n'), full = n > free;
      b.querySelector('span').innerHTML = full ? 'yer yok' : '<em class="coin"></em>' + n * PRICE;
      b.classList.toggle('no', full || coins < n * PRICE);
    });
  }
  function heap() { // sepetteki toplar ve sayaç
    basket.querySelector('.heap').innerHTML = new Array(Math.min(shownStock, 9) + 1).join('<i></i>');
    var badge = basket.querySelector('strong'); badge.textContent = shownStock; badge.style.display = shownStock ? '' : 'none';
  }
  function count() { // cüzdan sayacı akarak azalır
    if (!el.isConnected) return;
    shown += (coins - shown) * 0.18; if (Math.abs(shown - coins) < 1) shown = coins;
    wallet.textContent = Math.round(shown);
    if (shown !== coins) requestAnimationFrame(count);
  }
  function fly(from, i) { // top kavanozdan sepete uçar
    var a = from.getBoundingClientRect(), b = basket.getBoundingClientRect(), o = el.getBoundingClientRect();
    var ball = document.createElement('i'); ball.className = 'flyer'; el.appendChild(ball);
    var x0 = a.left + a.width / 2 - o.left - 12, y0 = a.top - o.top, x1 = b.left + b.width / 2 - o.left - 12 + (i - 2) * 9, y1 = b.top - o.top;
    function at(x, y, sx, sy) { return 'translate(' + x + 'px,' + y + 'px) scale(' + sx + ',' + (sy || sx) + ')'; }
    ball.animate([{ transform: at(x0, y0, 0.4), opacity: 0 }, { transform: at(x0 + (i - 2) * 22, y0 - 52, 1.15), opacity: 1, offset: 0.3 },
      { transform: at(x1, y1, 0.85, 1.05), opacity: 1 }], { duration: 640, delay: 140 + i * 110, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' }).onfinish = function () {
      ball.remove(); shownStock++; heap();
      basket.animate([{ transform: 'scale(1.12,.86)' }, { transform: 'scale(.95,1.06)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    };
  }
  function buy(btn) {
    var n = +btn.getAttribute('data-n'), item = btn.parentNode, art = item.querySelector('svg');
    if (n > room() || coins < n * PRICE) {
      art.animate([{ transform: 'none' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }], { duration: 380 });
      paint(n > room() ? undefined : (n * PRICE - coins) + ' puan daha lazım'); return;
    }
    coins -= n * PRICE; write('sapan-coins', coins); write('sapan-stock', read('sapan-stock') + n); count();
    art.animate([{ transform: 'none' }, { transform: 'scale(1.1,.86)' }, { transform: 'scale(.94,1.1) translateY(-10px)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    art.querySelector('.lid').animate([{ transform: 'none' }, { transform: 'translate(14px,-30px) rotate(24deg)', offset: 0.25 }, { transform: 'translate(14px,-30px) rotate(24deg)', offset: 0.7 }, { transform: 'none' }], { duration: 640 + n * 110 });
    var plus = document.createElement('u'); plus.textContent = '+' + n; item.appendChild(plus);
    plus.animate([{ opacity: 0, transform: 'translate(-50%,20px) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-20px) scale(1.2)', offset: 0.35 }, { opacity: 0, transform: 'translate(-50%,-56px)' }], { duration: 900, easing: 'ease-out' }).onfinish = function () { plus.remove(); };
    for (var i = 0; i < n; i++) fly(art, i);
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
  el.querySelectorAll('.item').forEach(function (c, i) {
    c.animate([{ opacity: 0, transform: 'translateY(-70px) rotate(' + (i % 2 ? 6 : -6) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 160 + i * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
  });
}
