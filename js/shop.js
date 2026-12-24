import { CATEGORIES, INVENTORY, ITEMS } from './catalog.js';
// Dükkan: ürünler catalog.js'ten gelir; alınanlar çantaya yazılır, oyun ekranında eklenir
// renkli, konturlu tezgâh ikonu
export var STALL = '<svg class="stall" viewBox="0 0 48 48"><g stroke="#14142B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 22h32v20H8z" fill="#FFC93C"/><path d="M13 42V32a4.500 4.500 0 0 1 9 0v10z" fill="#1780D0"/><rect x="26.5" y="28.5" width="9" height="8" rx="2" fill="#5CE1C6"/><path d="M9 6H16.5L14 19H4z" fill="#E5432F"/><path d="M16.5 6H24L24 19H14z" fill="#FFF6E4"/><path d="M24 6H31.5L34 19H24z" fill="#E5432F"/><path d="M31.5 6H39L44 19H34z" fill="#FFF6E4"/><path d="M4 19h10a5 5 0 0 1-10 0z" fill="#E5432F"/><path d="M14 19h10a5 5 0 0 1-10 0z" fill="#FFF6E4"/><path d="M24 19h10a5 5 0 0 1-10 0z" fill="#E5432F"/><path d="M34 19h10a5 5 0 0 1-10 0z" fill="#FFF6E4"/><path d="M5 43h38" fill="none" stroke-width="3.5"/></g></svg>';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
var LOCK = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3h1v10H6V11zm2 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>';
function read(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function repeat(s, n) { return new Array(n + 1).join(s); }

export function openShop(root, color, have, onClosing) { // have: bölümdeki top sayısı (bölüm dışında null)
  var el = document.createElement('div'), closing = false, coins = read('sapan-coins'), shown = coins;
  var held = { ball: have }, landed = {}, cat = CATEGORIES[0].id;
  Object.keys(INVENTORY).forEach(function (k) { landed[k] = read(INVENTORY[k].key); });
  el.className = 'shop pattern'; el.style.setProperty('--c', color);

  function cap(k) { return INVENTORY[k].cap(held[k] === undefined ? null : held[k]); }
  function room(k) { return Math.max(0, cap(k) - (held[k] || 0) - read(INVENTORY[k].key)); }
  function item(id) { return ITEMS.filter(function (i) { return i.id === id; })[0]; }

  var tabs = CATEGORIES.map(function (c) {
    var open = ITEMS.some(function (i) { return i.cat === c.id; });
    return '<label class="tab' + (c.id === cat ? ' on' : '') + (open ? '' : ' locked') + '" data-cat="' + c.id + '"><span>' + (open ? '' : LOCK) + c.name + '</span>' + HX + '</label>';
  }).join('');
  var bag = Object.keys(INVENTORY).map(function (k) {
    return '<div class="slot" data-k="' + k + '"><span class="ic">' + INVENTORY[k].icon + '</span><div class="meter">' + repeat('<i></i>', cap(k)) + '</div><b></b></div>';
  }).join('');
  el.innerHTML = '<div class="awning">' + repeat('<i></i>', 9) + '</div>' +
    '<header><label class="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label>' +
    '<h2>Dükkan</h2><div class="wallet"><em class="coin"></em><b>' + coins + '</b></div></header>' +
    '<nav class="tabs">' + tabs + '</nav><div class="goods"></div><p class="note"></p><footer>' + bag + '</footer>';
  root.appendChild(el);
  var wallet = el.querySelector('.wallet b'), note = el.querySelector('.note'), goods = el.querySelector('.goods');

  function cards() {
    goods.innerHTML = ITEMS.filter(function (i) { return i.cat === cat; }).map(function (i) {
      return '<label class="price' + (i.wide ? ' wide' : '') + '" data-id="' + i.id + '" data-n="' + i.qty + '" style="--t:' + i.tone + '"><span class="pack">' + i.art + '</span><strong>' + i.name + '</strong><span class="tag"></span>' + HX + '</label>';
    }).join('');
    paint();
  }
  function paint(said) {
    note.textContent = said || '';
    goods.querySelectorAll('.price').forEach(function (b) {
      var i = item(b.getAttribute('data-id')), full = i.qty > room(i.gives);
      b.querySelector('.tag').innerHTML = full ? 'yer yok' : '<em class="coin"></em>' + i.price;
      b.classList.toggle('no', full || coins < i.price);
    });
  }
  function fill() { // çantadaki miktarlar
    el.querySelectorAll('.slot').forEach(function (s) {
      var k = s.getAttribute('data-k'), n = (held[k] || 0) + landed[k], max = cap(k);
      s.querySelectorAll('.meter i').forEach(function (d, i) { d.className = i < n ? 'on' : ''; });
      s.querySelector('b').textContent = n + '/' + max;
    });
  }
  function count() { // cüzdan sayacı akarak azalır
    if (!el.isConnected) return;
    shown += (coins - shown) * 0.18; if (Math.abs(shown - coins) < 1) shown = coins;
    wallet.textContent = Math.round(shown);
    if (shown !== coins) requestAnimationFrame(count);
  }
  function fly(from, it, i, at) { // ürün karttan çantadaki yerine uçar
    var parts = from.querySelectorAll('.pack .b'), a = parts[i % parts.length].getBoundingClientRect();
    var slot = el.querySelector('.slot[data-k="' + it.gives + '"]'), b = slot.querySelectorAll('.meter i')[at].getBoundingClientRect(), o = el.getBoundingClientRect();
    var f = document.createElement('i'); f.className = 'flyer'; f.innerHTML = INVENTORY[it.gives].icon; el.appendChild(f);
    function pos(x, y, s) { return 'translate(' + (x - o.left - 16) + 'px,' + (y - o.top - 16) + 'px) scale(' + s + ')'; }
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    f.animate([{ transform: pos(x0, y0, 1.3) }, { transform: pos(x0 + (i - (it.qty - 1) / 2) * 16, y0 - 50, 1.5), offset: 0.3 }, { transform: pos(x1, y1, 0.7) }],
      { duration: 620, delay: i * 90, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' }).onfinish = function () {
      f.remove(); landed[it.gives]++; fill();
      slot.animate([{ transform: 'scale(1.04,.9)' }, { transform: 'scale(.98,1.05)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    };
  }
  function buy(btn) {
    var it = item(btn.getAttribute('data-id')), inv = INVENTORY[it.gives];
    if (it.qty > room(it.gives) || coins < it.price) {
      btn.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340 });
      paint(it.qty > room(it.gives) ? 'çantada yer yok' : (it.price - coins) + ' puan daha lazım'); return;
    }
    var first = (held[it.gives] || 0) + read(inv.key);
    coins -= it.price; write('sapan-coins', coins); write(inv.key, read(inv.key) + it.qty); count();
    btn.animate([{ transform: 'none' }, { transform: 'scale(1.05,.93)' }, { transform: 'scale(.97,1.04)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    for (var i = 0; i < it.qty; i++) fly(btn, it, i, first + i);
    paint();
  }
  function enter() {
    goods.querySelectorAll('.price').forEach(function (c, i) {
      c.animate([{ opacity: 0, transform: 'translateY(50px) scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 100 + i * 70, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
    });
  }
  function close() {
    if (closing) return; closing = true;
    onClosing(); // alttaki ekran, dükkan kayarken hazır olsun
    el.animate([{ transform: 'none' }, { transform: 'translateY(102%)' }], { duration: 340, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = function () { el.remove(); };
  }
  el.onclick = function (e) {
    e.stopPropagation();
    if (e.target.tagName === 'INPUT') return;
    var x = e.target.closest('.x'), p = e.target.closest('.price'), t = e.target.closest('.tab');
    if (x) setTimeout(close, 50);
    else if (p) setTimeout(function () { if (!closing) buy(p); }, 50);
    else if (t) setTimeout(function () {
      if (t.classList.contains('locked')) { paint('yetenekler yakında'); return; }
      cat = t.getAttribute('data-cat');
      el.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b === t); });
      cards(); enter();
    }, 50);
  };
  cards(); fill(); enter();
  el.animate([{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
}
