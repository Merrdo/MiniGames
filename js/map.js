// Yol haritası: 20'lik bölgeler, sonsuz bölüm
// zemin, koyu ton, sis
var THEMES = [['#1780D0','#0F62A6','#DCE1FF'], ['#0B7F70','#075C51','#D3F3EC'], ['#7A3FB5','#592C87','#EBDCF8'], ['#C7432F','#96301F','#FFE0D8'], ['#1E2A4A','#121A30','#D5DBEC']];
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
import { openShop, STALL } from './shop.js';
import { SPECIAL, LEVELS } from './levels.js';
import { isBoss } from './boss.js';
import { devOn } from './dev.js';
import { createMole } from './kostebek.js';
import { RAID, raidInfo } from './raid.js';
// geliştirici modunda açık olan son bölüm: elle yapılanların sonu (ardından boss geliyorsa o da)
var MADE = Math.max.apply(null, Object.keys(LEVELS).map(Number));
if (isBoss(MADE + 1)) MADE++;
// Boss afişi: ilk satırlardan sonra, o bölgede hangi boss'un yaşadığını gösterir.
// Henüz gelmediyse karaltı; geldiyse adı ve hali. Boss'u olmayan bölgede afiş yok.
var faces = {};
function face(hidden) {
  var k = hidden ? 1 : 0;
  if (!faces[k]) faces[k] = createMole(760, 642, {}).portrait(hidden);
  return faces[k];
}
function banner(area, max) {
  var boss = RAID.areas[area]; if (!boss) return '';
  var r = raidInfo(area), past = max > area * 20 + 20;
  var hidden = !r.tries && !past;
  var note = r.won ? 'YENİLDİ · GANİMET ALINDI' : r.on ? 'KAPIDA BEKLİYOR' : hidden ? 'ARA BÖLÜMDE ÇIKAR' : r.at > 0 ? 'KAÇTI · YİNE GELEBİLİR' : past && !r.tries ? 'BU BÖLGE GEÇİLDİ' : 'KAÇTI';
  var html = '<div class="bt"><b>' + (hidden ? 'BOSS' : boss.name) + '</b><em>' + note + '</em></div>' +
    '<svg class="art" viewBox="0 0 170 88" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><image href="' + face(hidden) + '" x="62" y="3" width="80" height="83"/></svg>';
  var cls = 'tile boss' + (r.won ? ' won' : ''), what = (hidden ? 'Gizli boss' : boss.name) + ', ' + note;
  return devOn() ? '<label class="' + cls + '" data-a="raid" aria-label="' + what + '">' + html + HX + '</label>' : '<div class="' + cls + '" aria-label="' + what + '">' + html + '</div>';
}
export function createMap(root, onPick, onBack) {
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var save = read('sapan-save'), stars = read('sapan-stars') || {}, max = Math.max(read('sapan-max') || 1, save ? save.l : 1);
  var area = Math.floor((max - 1) / 20), dead = false; // harita oyuncunun kaldığı bölgede açılır
  if (devOn()) max = Math.max(max, MADE); // yalnızca görünümde: kayıtlı ilerleme değişmez
  var last = Math.floor((max - 1) / 20);
  var total = Object.keys(stars).reduce(function (s, k) { return s + stars[k]; }, 0);
  var el = document.createElement('div'); el.className = 'map'; root.appendChild(el);
  function btn(a, cls, html) { return '<label class="' + cls + '" data-a="' + a + '"><span>' + html + '</span>' + HX + '</label>'; }
  function arrow(d) { return '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; }
  function draw() {
    var t = THEMES[area % THEMES.length], first = area * 20 + 1, open = area === last;
    var tiles = '', i;
    for (i = 0; i < 20; i++) {
      var n = first + i, s = stars[n] || 0, hard = n % 8 === 0 ? ' hard' : '';
      var sp = SPECIAL[n], paint = '';
      if (sp) { hard = ' special'; paint = ' style="--a:' + sp.theme[0] + ';--b:' + sp.theme[4] + '"'; }
      if (n > max) { tiles += '<div class="tile lock' + hard + '"' + paint + '><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3h1v10H6V11zm2 0h6V8a3 3 0 0 0-6 0z"/></svg></div>'; continue; }
      var star = n < max ? '<small>' + '<b>★</b>'.repeat(s) + '<i>★</i>'.repeat(3 - s) + '</small>' : '<small>OYNA</small>';
      tiles += '<label class="tile' + (n === max ? ' now' : '') + hard + '"' + paint + ' data-a="' + n + '"><span>' + n + '</span>' + star + HX + '</label>';
    }
    tiles += banner(area, max);
    el.innerHTML = '<header>' + btn('back', 'rb', arrow('M15 5l-7 7 7 7')) + '<h2>Bölümler</h2><p>★ ' + total + '</p>' + btn('shop', 'rb bag', STALL) + '</header><div class="grid">' + tiles + '</div>' +
      (last ? '<nav>' + btn('prev', 'rb' + (area ? '' : ' off'), arrow('M15 5l-7 7 7 7')) + '<p>' + first + '–' + (first + 19) + '</p>' + btn('next', 'rb' + (area < last ? '' : ' off'), arrow('M9 5l7 7-7 7')) + '</nav>' : '');
    el.style.setProperty('--d', t[1]);
    el.style.background = document.body.style.background = document.documentElement.style.background = t[0];
    }
  function enter(dir) { el.querySelector('.grid').animate([{ opacity: 0, transform: 'translateX(' + 70 * dir + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  var turning = false, drag = null, swiped = false;
  function grid() { return el.querySelector('.grid'); }
  function shift(x) { return { opacity: 1 - Math.min(0.6, Math.abs(x) / 400), transform: 'translateX(' + x + 'px)' }; }
  function turn(dir, from) { // sayfa değiştir: eskisi çıkar, yenisi karşıdan girer
    if (turning || area + dir < 0 || area + dir > last) return;
    turning = true;
    var out = grid().animate([shift(from), { opacity: 0, transform: 'translateX(' + (from - 90 * dir) + 'px)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = function () { if (dead) return; area += dir; draw(); enter(dir); turning = false; };
  }
  // parmakla sağa sola kaydırma
  el.style.touchAction = 'none';
  el.onpointerdown = function (e) { swiped = false; if (drag || turning || !last) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false }; };
  el.onpointermove = function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = swiped = true; el.setPointerCapture(e.pointerId);
    }
    if ((dx > 0 && !area) || (dx < 0 && area === last)) dx *= 0.25; // uçta direnç
    drag.dx = dx; var s = shift(dx); grid().style.transform = s.transform; grid().style.opacity = s.opacity;
  };
  el.onpointerup = el.onpointercancel = function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null; if (!d.on) return;
    var dir = d.dx < 0 ? 1 : -1, far = Math.abs(d.dx) > 70 || (Math.abs(d.dx) > 30 && e.timeStamp - d.t < 250);
    var g = grid(); g.style.transform = g.style.opacity = '';
    if (e.type === 'pointerup' && far && area + dir >= 0 && area + dir <= last) turn(dir, d.dx);
    else g.animate([shift(d.dx), shift(0)], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  el.onclick = function (e) {
    if (swiped) { swiped = false; e.preventDefault(); return; } // kaydırma, dokunma sayılmaz
    if (e.target.tagName === 'INPUT') return;
    var t = e.target.closest('[data-a]'); if (!t) return;
    var a = t.getAttribute('data-a');
    setTimeout(function () { // önce titreşim
      if (dead) return;
      if (a === 'back') onBack();
      else if (a === 'prev') turn(-1, 0);
      else if (a === 'next') turn(1, 0);
      else if (a === 'shop') { if (!root.querySelector('.shop')) openShop(root, THEMES[area % THEMES.length][0], null, function () {}); }
      else if (a === 'raid') onPick('raid'); // geliştirici modu: boss'u dene
      else onPick(+a);
    }, 50);
  };
  draw();
  return { destroy: function () { dead = true; root.innerHTML = ''; } };
}
