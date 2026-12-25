// Yol haritası: 20'lik bölgeler, sonsuz bölüm
// zemin, koyu ton, sis
var THEMES = [['#1780D0','#0F62A6','#DCE1FF'], ['#0B7F70','#075C51','#D3F3EC'], ['#7A3FB5','#592C87','#EBDCF8'], ['#C7432F','#96301F','#FFE0D8'], ['#1E2A4A','#121A30','#D5DBEC']];
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
import { openShop, STALL } from './shop.js';
import { SPECIAL, LEVELS } from './levels.js';
import { createBoss, isBoss } from './boss.js';
import { devOn } from './dev.js';
import { RAID, raidState } from './raid.js';
var BIRD = '<g transform="translate(92 44) scale(1.3)"><path d="M-10 4L-40-12" stroke="#3a3a5c" stroke-width="9" stroke-linecap="round"/><ellipse rx="22" ry="17" fill="#3a3a5c"/><ellipse cx="3" cy="7" rx="14" ry="9" fill="#FFF6E4"/><circle cx="15" cy="-13" r="12" fill="#3a3a5c"/><path d="M25-15l13 5-13 3z" fill="#FFC93C"/><circle cx="19" cy="-16" r="3" fill="#FFF6E4"/></g>';
function raidBanner(s) {
  var t = { hidden: ['BOSS', 'Henüz görülmedi'], fled: ['SAKSAĞAN', 'Hâlâ buralarda'], won: ['SAKSAĞAN', 'Ganimet alındı ★'], gone: ['SAKSAĞAN', 'Elden kaçtı'] }[s];
  return '<div class="bt"><b>' + t[0] + '</b><em>' + t[1] + '</em></div>' + art(s === 'hidden' ? eye(64, 1) + eye(120, -1) : '<g opacity="' + (s === 'gone' ? 0.35 : 1) + '">' + BIRD + '</g>');
}
// geliştirici modunda açık olan son bölüm: elle yapılanların sonu (ardından boss geliyorsa o da)
var MADE = Math.max.apply(null, Object.keys(LEVELS).map(Number));
if (isBoss(MADE + 1)) MADE++;
// Boss afişi: satırın tamamı. Kazanılmadan: karanlıkta iki göz. Kazanıldıktan sonra: yenilen boss, adı ve yıldızlar.
function art(inner) { return '<svg class="art" viewBox="0 0 170 88" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">' + inner + '</svg>'; }
function eye(x, m) { return '<g transform="translate(' + x + ' 44) scale(' + 1.45 * m + ' 1.45)"><path d="M-13-7Q4-6 13 3Q9 10-1 9Q-12 7-13-7Z" fill="#FFC93C"/><ellipse cy="2" rx="2.400" ry="6.500" fill="#14142B"/></g>'; }
var trophyUrl;
function banner(n, won, stars) {
  if (!won) return '<div class="bt"><b>BOSS</b><em>BÖLÜM ' + n + '</em></div>' + art(eye(64, 1) + eye(120, -1));
  if (!trophyUrl) trophyUrl = createBoss(20, 760, 642, {}).trophy();
  return '<div class="bt"><b>EJDERHA</b><em>BÖLÜM ' + n + '<i class="st">' + '★'.repeat(stars) + '<s>' + '★'.repeat(3 - stars) + '</s></i></em></div>' +
    art('<image href="' + trophyUrl + '" x="55" y="6" width="74" height="77"/>'); // gözlerin durduğu yerde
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
      var n = first + i, s = stars[n] || 0, boss = isBoss(n), hard = boss ? ' boss' : n % 8 === 0 ? ' hard' : '';
      var sp = SPECIAL[n], paint = '';
      if (sp) { hard = ' special'; paint = ' style="--a:' + sp.theme[0] + ';--b:' + sp.theme[4] + '"'; }
      if (boss) {
        var won = n < max, what = 'Bölüm ' + n + ', boss' + (won ? ', kazanıldı, ' + s + ' yıldız' : n > max ? ', kilitli' : '');
        var cls = 'tile boss' + (won ? ' won' : ''), inner = banner(n, won, s);
        tiles += n > max ? '<div class="' + cls + '" aria-label="' + what + '">' + inner + '</div>' : '<label class="' + cls + '" data-a="' + n + '" aria-label="' + what + '">' + inner + HX + '</label>';
        continue;
      }
      if (n > max) { tiles += '<div class="tile lock' + hard + '"' + paint + '><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3h1v10H6V11zm2 0h6V8a3 3 0 0 0-6 0z"/></svg></div>'; continue; }
      var star = n < max ? '<small>' + '<b>★</b>'.repeat(s) + '<i>★</i>'.repeat(3 - s) + '</small>' : '<small>OYNA</small>';
      tiles += '<label class="tile' + (n === max ? ' now' : '') + hard + '"' + paint + ' data-a="' + n + '"><span>' + n + '</span>' + star + HX + '</label>';
    }
    if (area === RAID.area && max >= first) {
      var rs = raidState(max), tag = devOn() ? 'label' : 'div';
      tiles += '<' + tag + ' class="tile boss' + (rs === 'won' ? ' won' : '') + '"' + (devOn() ? ' data-a="raid"' : '') + '>' + raidBanner(rs) + (devOn() ? HX : '') + '</' + tag + '>';
    }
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
      else onPick(a === 'raid' ? a : +a);
    }, 50);
  };
  draw();
  return { destroy: function () { dead = true; root.innerHTML = ''; } };
}
