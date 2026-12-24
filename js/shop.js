import { CATEGORIES, INVENTORY, ITEMS, ABILITIES, SKINS } from './catalog.js';
import { devOn } from './dev.js';
import { paintBall, paintIron, ballImage, owned, off, active, skin } from './skins.js';
// Dükkan: ürünler catalog.js'ten gelir; alınanlar çantaya yazılır, oyun ekranında eklenir
// renkli, konturlu tezgâh ikonu
export var STALL = '<svg class="stall" viewBox="0 0 48 48"><g stroke="#14142B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 22h32v20H8z" fill="#FFC93C"/><path d="M13 42V32a4.500 4.500 0 0 1 9 0v10z" fill="#1780D0"/><rect x="26.5" y="28.5" width="9" height="8" rx="2" fill="#5CE1C6"/><path d="M9 6H16.5L14 19H4z" fill="#E5432F"/><path d="M16.5 6H24L24 19H14z" fill="#FFF6E4"/><path d="M24 6H31.5L34 19H24z" fill="#E5432F"/><path d="M31.5 6H39L44 19H34z" fill="#FFF6E4"/><path d="M4 19h10a5 5 0 0 1-10 0z" fill="#E5432F"/><path d="M14 19h10a5 5 0 0 1-10 0z" fill="#FFF6E4"/><path d="M24 19h10a5 5 0 0 1-10 0z" fill="#E5432F"/><path d="M34 19h10a5 5 0 0 1-10 0z" fill="#FFF6E4"/><path d="M5 43h38" fill="none" stroke-width="3.5"/></g></svg>';
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
function read(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function repeat(s, n) { return new Array(n + 1).join(s); }

export function openShop(root, color, have, onClosing) { // have: bölümdeki top sayısı (bölüm dışında null)
  var el = document.createElement('div'), closing = false, dev = devOn(), coins = dev ? Infinity : read('sapan-coins'), shown = coins;
  var held = { ball: have }, landed = {}, cat = CATEGORIES[0].id;
  Object.keys(INVENTORY).forEach(function (k) { landed[k] = read(INVENTORY[k].key); });
  el.className = 'shop pattern'; el.style.setProperty('--c', color);

  function cap(k) { return INVENTORY[k].cap(held[k] === undefined ? null : held[k]); }
  function room(k) { return Math.max(0, cap(k) - (held[k] || 0) - read(INVENTORY[k].key)); }
  function find(list, id) { return list.filter(function (i) { return i.id === id; })[0]; }

  var tabs = CATEGORIES.map(function (c) {
    return '<label class="tab' + (c.id === cat ? ' on' : '') + '" data-cat="' + c.id + '"><span>' + c.name + '</span>' + HX + '</label>';
  }).join('');
  var bag = Object.keys(INVENTORY).map(function (k) {
    return '<div class="slot" data-k="' + k + '"><span class="ic"><img alt="" src="' + ballImage(skin()) + '"></span><div class="meter">' + repeat('<i></i>', cap(k)) + '</div><b></b></div>';
  }).join('');
  el.innerHTML = '<div class="awning">' + repeat('<i></i>', 9) + '</div>' +
    '<header><label class="x" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' + HX + '</label>' +
    '<h2>Dükkan</h2><div class="wallet"><em class="coin"></em><b>' + (dev ? '∞' : coins) + '</b></div></header>' +
    '<nav class="tabs">' + tabs + '</nav><div class="goods"></div><p class="note"></p><footer>' + bag + '</footer>';
  root.appendChild(el);
  var wallet = el.querySelector('.wallet b'), note = el.querySelector('.note'), goods = el.querySelector('.goods');

  var picked = skin(), stage = null, born = 0;
  function pile(i) {
    var img = ballImage(skin()), s = i.r * 160 / 54; // resimdeki topun yarıçapı 54/160
    return '<svg viewBox="0 0 ' + i.box + ' 100">' + i.spots.map(function (p) {
      return '<ellipse cx="' + (p[0] + 2) + '" cy="' + (p[1] + 7) + '" rx="' + i.r + '" ry="' + i.r + '" fill="#000" opacity=".2"/><image class="b" href="' + img + '" x="' + (p[0] - s / 2) + '" y="' + (p[1] - s / 2) + '" width="' + s + '" height="' + s + '"/>';
    }).join('') + '</svg>';
  }
  function tag(price, have) { return have || '<em class="coin"></em>' + price; }
  function cards() { // her bölümün kendi sahnesi
    goods.className = 'goods ' + cat; stage = null;
    el.querySelector('footer').style.display = cat === 'balls' ? '' : 'none';
    if (cat === 'balls') goods.innerHTML = ITEMS.map(function (i) {
      return '<label class="price' + (i.wide ? ' wide' : '') + '" data-id="' + i.id + '" data-n="' + i.qty + '" style="--t:' + i.tone + '"><span class="pack">' + pile(i) + '</span><strong>' + i.name + '</strong><span class="tag"></span>' + HX + '</label>';
    }).join('');
    if (cat === 'powers') goods.innerHTML = ABILITIES.map(function (a) {
      return '<article class="power" data-id="' + a.id + '"><canvas width="640" height="300"></canvas><h3>' + a.name + '</h3><p>' + a.text + '</p><label class="act" data-id="' + a.id + '"><span class="tag"></span>' + HX + '</label></article>';
    }).join('');
    if (cat === 'skins') goods.innerHTML = '<div class="show"><canvas width="640" height="420"></canvas><h3></h3></div><div class="shelf">' + SKINS.map(function (k) {
      return '<label class="sw" data-id="' + k.id + '" style="--t:' + k.tone + '"><img alt="' + k.name + '" src="' + ballImage(k.id) + '"><span></span>' + HX + '</label>';
    }).join('') + '</div><label class="act"><span class="tag"></span>' + HX + '</label>';
    stage = goods.querySelector('canvas');
    paint();
  }
  function paint(said) {
    var mine = owned(), worn = skin();
    note.textContent = said || (cat === 'skins' && active('hammer') ? 'Balyoz açıkken kaplamalar görünmez' : '');
    goods.querySelectorAll('.price').forEach(function (b) {
      var i = find(ITEMS, b.getAttribute('data-id')), full = i.qty > room(i.gives);
      b.querySelector('.tag').innerHTML = tag(i.price, full && 'yer yok');
      b.classList.toggle('no', full || coins < i.price);
    });
    goods.querySelectorAll('.power .act').forEach(function (b) {
      var a = find(ABILITIES, b.getAttribute('data-id')), has = mine.indexOf(a.id) >= 0;
      b.querySelector('.tag').innerHTML = tag(a.price, has && (active(a.id) ? '✓ Açık' : 'Kapalı'));
      b.classList.toggle('done', active(a.id)); b.classList.toggle('no', !has && coins < a.price);
    });
    if (cat !== 'skins') return;
    goods.querySelectorAll('.sw').forEach(function (b) {
      var k = find(SKINS, b.getAttribute('data-id')), has = !k.price || mine.indexOf(k.id) >= 0;
      b.classList.toggle('on', k.id === picked);
      b.querySelector('span').innerHTML = worn === k.id ? '✓' : has ? '' : '<em class="coin"></em>' + k.price;
    });
    var k = find(SKINS, picked), has = !k.price || mine.indexOf(k.id) >= 0, act = goods.querySelector('.act');
    goods.querySelector('.show').style.setProperty('--t', k.tone);
    goods.querySelector('h3').textContent = k.name;
    act.querySelector('.tag').innerHTML = worn === k.id ? '✓ Seçili' : has ? 'Kullan' : '<em class="coin"></em>' + k.price;
    act.classList.toggle('done', worn === k.id); act.classList.toggle('no', !has && coins < k.price);
  }
  function shake(node) { node.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340 }); }
  function spend(price) { coins -= price; if (!dev) write('sapan-coins', coins); count(); }
  function unlock(id) { write('sapan-owned', JSON.stringify(owned().concat(id))); }
  function wear(id) {
    write('sapan-skin', id);
    el.querySelector('.slot img').src = ballImage(id);
  }
  function use(btn) { // yetenek al ya da kaplama al / kullan
    var id = btn.getAttribute('data-id') || picked, it = find(cat === 'skins' ? SKINS : ABILITIES, id);
    var has = !it.price || owned().indexOf(id) >= 0;
    if (!has && coins < it.price) { shake(btn); paint((it.price - coins) + ' puan daha lazım'); return; }
    if (!has) { spend(it.price); unlock(id); born = performance.now(); }
    if (cat === 'skins') wear(id);
    else if (has) write('sapan-off', JSON.stringify(off().indexOf(id) < 0 ? off().concat(id) : off().filter(function (x) { return x !== id; })));
    btn.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    paint();
  }
  function scene(now) { // canlı gösterim: yetenek nasıl çalışır / kaplama nasıl görünür
    if (!el.isConnected) return;
    requestAnimationFrame(scene);
    goods.querySelectorAll('canvas').forEach(function (cv) { draw(cv, now / 1000, now); });
  }
  function draw(cv, t, now) {
    var g = cv.getContext('2d'), TAU = Math.PI * 2;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 320, 210);
    function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    function pill(x, y, w, h, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x + h / 2, y); g.arc(x + w - h / 2, y + h / 2, h / 2, -TAU / 4, TAU / 4); g.arc(x + h / 2, y + h / 2, h / 2, TAU / 4, TAU * 0.75); g.fill(); }
    if (cat === 'powers' && cv.parentNode.getAttribute('data-id') === 'catcher') {
      var T = 2.2, p = (t % T) / T, at = Math.floor(t / T) * T + T * 0.62; // yakalama anı
      function cx(time) { return 160 + Math.sin(time * 1.5) * 92; }
      var x = cx(t), tx = cx(at);
      [[60, 34, '#FFC93C'], [118, 22, '#FF6B57'], [202, 22, '#FF6B57'], [260, 34, '#FFC93C']].forEach(function (d) { disc(d[0] + 3, d[1] + 5, 13, 'rgba(0,0,0,.2)'); disc(d[0], d[1], 13, d[2]); });
      pill(x - 46, 116, 92, 26, '#14142B'); pill(x - 46, 111, 92, 26, '#FFF6E4');
      g.fillStyle = '#14142B'; g.font = '800 16px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+1', x, 125);
      if (p < 0.62) {
        var k = p / 0.62;
        g.save(); g.translate(160 + (tx - 160) * k, 26 + 84 * k * k); g.rotate(k * 7); paintBall(g, 12, skin()); g.restore();
      } else {
        var q = (p - 0.62) / 0.38;
        g.strokeStyle = 'rgba(255,246,228,' + (1 - q) + ')'; g.lineWidth = 5 * (1 - q); g.beginPath(); g.arc(tx, 118, 14 + q * 44, 0, TAU); g.stroke();
        g.globalAlpha = 1 - q; g.fillStyle = '#FFF6E4'; g.font = '800 28px system-ui'; g.fillText('+1', x, 88 - q * 34); g.globalAlpha = 1;
      }
    } else if (cat === 'powers') { // balyoz: vurur, kırar, seker
      var u = (t % 2) / 2, hit = 0.45, hx = 160, hy = 52;
      var bx = u < hit ? 40 + 112 * (u / hit) : 152 + 118 * ((u - hit) / (1 - hit));
      var by = u < hit ? 140 - 66 * (u / hit) : 74 + 70 * Math.pow((u - hit) / (1 - hit), 1.4);
      [[88, 40], [232, 40]].forEach(function (d) { armor(d[0], d[1]); });
      if (u < hit) armor(hx, hy);
      else {
        var f = (u - hit) / (1 - hit);
        g.globalAlpha = Math.max(0, 1 - f * 1.6);
        for (var n = 0; n < 9; n++) { var an = n / 9 * TAU; disc(hx + Math.cos(an) * f * 90, hy + Math.sin(an) * f * 90 + f * f * 40, 6 * (1 - f), n % 2 ? '#8D93AD' : '#FFF6E4'); }
        g.strokeStyle = '#FF9F1C'; g.lineWidth = 6 * (1 - f); g.beginPath(); g.arc(hx, hy, 18 + f * 60, 0, TAU); g.stroke();
        g.globalAlpha = 1;
      }
      g.save(); g.translate(bx, by); g.rotate(t * 7); paintIron(g, 12); g.restore();
    }
    function armor(x, y) {
      disc(x + 3, y + 5, 18, 'rgba(0,0,0,.2)'); disc(x, y, 20, '#14142B'); disc(x, y, 17, '#FFF6E4'); disc(x, y, 13, '#8D93AD');
      g.strokeStyle = '#14142B'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke();
    }
    if (cat === 'skins') {
      var hop = Math.abs(Math.sin(t * 3)), sq = Math.max(0, 1 - hop * 5) * 0.18, pop = Math.min(1, (now - born) / 500);
      for (var i = 0; i < 12; i++) { // dönen ışınlar
        var a = i / 12 * TAU + t * 0.25; g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(160, 105); g.arc(160, 105, 230, a, a + 0.24); g.fill();
      }
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(160, 180, 58 - hop * 18, 10 - hop * 3, 0, 0, TAU); g.fill();
      g.save(); g.translate(160, 118 - hop * 34 + sq * 60); g.scale(1 + sq, 1 - sq); g.rotate(Math.sin(t * 1.7) * 0.5);
      paintBall(g, 56, picked, true); g.restore();
      if (pop < 1) for (var j = 0; j < 10; j++) { var b = j / 10 * TAU; disc(160 + Math.cos(b) * (60 + pop * 70), 100 + Math.sin(b) * (60 + pop * 70), 7 * (1 - pop), j % 2 ? '#FFC93C' : '#FFF6E4'); }
    }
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
    if (dev) { wallet.textContent = '∞'; return; }
    shown += (coins - shown) * 0.18; if (Math.abs(shown - coins) < 1) shown = coins;
    wallet.textContent = Math.round(shown);
    if (shown !== coins) requestAnimationFrame(count);
  }
  function fly(from, it, i, at) { // ürün karttan çantadaki yerine uçar
    var parts = from.querySelectorAll('.pack .b'), a = parts[i % parts.length].getBoundingClientRect();
    var slot = el.querySelector('.slot[data-k="' + it.gives + '"]'), b = slot.querySelectorAll('.meter i')[at].getBoundingClientRect(), o = el.getBoundingClientRect();
    var f = document.createElement('i'); f.className = 'flyer'; f.innerHTML = '<img alt="" src="' + ballImage(skin()) + '">'; el.appendChild(f);
    function pos(x, y, s) { return 'translate(' + (x - o.left - 16) + 'px,' + (y - o.top - 16) + 'px) scale(' + s + ')'; }
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    f.animate([{ transform: pos(x0, y0, 1.3) }, { transform: pos(x0 + (i - (it.qty - 1) / 2) * 16, y0 - 50, 1.5), offset: 0.3 }, { transform: pos(x1, y1, 0.7) }],
      { duration: 620, delay: i * 90, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'both' }).onfinish = function () {
      f.remove(); landed[it.gives]++; fill();
      slot.animate([{ transform: 'scale(1.04,.9)' }, { transform: 'scale(.98,1.05)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    };
  }
  function buy(btn) {
    var it = find(ITEMS, btn.getAttribute('data-id')), inv = INVENTORY[it.gives];
    if (it.qty > room(it.gives) || coins < it.price) {
      btn.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340 });
      paint(it.qty > room(it.gives) ? 'çantada yer yok' : (it.price - coins) + ' puan daha lazım'); return;
    }
    var first = (held[it.gives] || 0) + read(inv.key);
    coins -= it.price; if (!dev) write('sapan-coins', coins); write(inv.key, read(inv.key) + it.qty); count();
    btn.animate([{ transform: 'none' }, { transform: 'scale(1.05,.93)' }, { transform: 'scale(.97,1.04)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    for (var i = 0; i < it.qty; i++) fly(btn, it, i, first + i);
    paint();
  }
  function enter() {
    goods.querySelectorAll('.price,.power,.show,.sw,.skins .act').forEach(function (c, i) {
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
    var x = e.target.closest('.x'), p = e.target.closest('.price'), t = e.target.closest('.tab'), a = e.target.closest('.act'), w = e.target.closest('.sw');
    if (x) setTimeout(close, 50);
    else if (p) setTimeout(function () { if (!closing) buy(p); }, 50);
    else if (a) setTimeout(function () { if (!closing) use(a); }, 50);
    else if (w) { picked = w.getAttribute('data-id'); born = performance.now(); paint(); }
    else if (t) setTimeout(function () {
      cat = t.getAttribute('data-cat'); picked = skin();
      el.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b === t); });
      cards(); enter();
    }, 50);
  };
  cards(); fill(); enter(); requestAnimationFrame(scene);
  el.animate([{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
}
