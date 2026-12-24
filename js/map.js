// Yol haritası: 20'lik bölgeler, sonsuz bölüm
// zemin, koyu ton, sis
var THEMES = [['#2B46D9','#1F34AC','#DCE1FF'], ['#0B7F70','#075C51','#D3F3EC'], ['#7A3FB5','#592C87','#EBDCF8'], ['#C7432F','#96301F','#FFE0D8'], ['#1E2A4A','#121A30','#D5DBEC']];
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
export function createMap(root, onPick, onBack) {
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var save = read('sapan-save'), stars = read('sapan-stars') || {}, max = Math.max(read('sapan-max') || 1, save ? save.l : 1);
  var last = Math.floor((max - 1) / 20), area = last, dead = false;
  var total = Object.keys(stars).reduce(function (s, k) { return s + stars[k]; }, 0);
  var el = document.createElement('div'); el.className = 'map'; root.appendChild(el);
  function btn(a, cls, html) { return '<label class="' + cls + '" data-a="' + a + '"><span>' + html + '</span>' + HX + '</label>'; }
  function arrow(d) { return '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; }
  function draw() {
    var t = THEMES[area % THEMES.length], first = area * 20 + 1, open = area === last;
    var count = open ? max - first + 1 : 20, W = root.clientWidth;
    var H = Math.max(root.clientHeight, count * 108 + (open ? 340 : 240));
    function X(i) { return W * (0.5 + 0.28 * Math.sin(i * 1.15)); }
    function Y(i) { return H - 110 - i * 108; }
    var road = 'M' + X(0) + ' ' + Y(0), nodes = '', deco = '', i;
    for (i = 1; i <= count + (open ? 1 : 0); i++) road += ' C' + X(i - 1) + ' ' + (Y(i - 1) - 54) + ' ' + X(i) + ' ' + (Y(i) + 54) + ' ' + X(i) + ' ' + Y(i);
    for (i = 0; i < count; i++) {
      var n = first + i, s = stars[n] || 0, side = X(i) > W / 2 ? 0.16 : 0.84;
      var dx = W * side, dy = Y(i) - 30, r = 9 + i * 7 % 13;
      deco += '<circle cx="' + (dx + 4) + '" cy="' + (dy + 6) + '" r="' + r + '" fill="' + t[1] + '"/><circle cx="' + dx + '" cy="' + dy + '" r="' + r + '" fill="' + ['#FFC93C', '#FF6B57', '#FFF6E4'][i % 3] + '"/>';
      var star = n < max ? '<small>' + '<b>★</b>'.repeat(s) + '<i>★</i>'.repeat(3 - s) + '</small>' : '';
      nodes += '<label class="node' + (n === max ? ' now' : '') + '" data-a="' + n + '" style="left:' + X(i) + 'px;top:' + Y(i) + 'px"><span>' + n + '</span>' + star + HX + '</label>';
    }
    var fog = '';
    if (open) {
      var fh = Y(count - 1) - 84, puffs = '';
      for (i = 0; i < 7; i++) puffs += '<u style="left:' + (i * 17 - 8) + '%;width:' + (88 + i * 29 % 40) + 'px;animation-delay:-' + i * 0.7 + 's"></u>';
      fog = '<div class="fog" style="height:' + fh + 'px;--f:' + t[2] + '">' + puffs + '<em style="color:' + t[1] + '">Sisin ardında yeni bölümler var</em></div>';
    }
    el.innerHTML = '<div class="map-scroll"><div class="path" style="height:' + H + 'px"><svg width="' + W + '" height="' + H + '">' + deco +
      '<path d="' + road + '" stroke="' + t[1] + '" stroke-width="34" transform="translate(0 6)"/><path d="' + road + '" stroke="#FFF6E4" stroke-width="30"/>' +
      '<path d="' + road + '" stroke="' + t[0] + '" stroke-width="4" stroke-dasharray="10 14"/></svg>' + nodes + fog + '</div></div>' +
      '<header>' + btn('back', 'rb', arrow('M15 5l-7 7 7 7')) + '<div><h2>Bölümler</h2><p>★ ' + total + '</p></div>' +
      (last ? '<nav>' + btn('prev', 'rb' + (area ? '' : ' off'), arrow('M15 5l-7 7 7 7')) + '<p>' + first + '–' + (first + 19) + '</p>' + btn('next', 'rb' + (area < last ? '' : ' off'), arrow('M9 5l7 7-7 7')) + '</nav>' : '') + '</header>';
    el.style.background = document.body.style.background = document.documentElement.style.background = t[0];
    var sc = el.firstChild, now = el.querySelector('.now');
    sc.scrollTop = now ? now.offsetTop - sc.clientHeight * 0.55 : sc.scrollHeight;
  }
  el.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return;
    var t = e.target.closest('[data-a]'); if (!t) return;
    var a = t.getAttribute('data-a');
    setTimeout(function () { // önce titreşim
      if (dead) return;
      if (a === 'back') onBack();
      else if (a === 'prev') { if (area) { area--; draw(); } }
      else if (a === 'next') { if (area < last) { area++; draw(); } }
      else onPick(+a);
    }, 50);
  };
  draw();
  return { destroy: function () { dead = true; root.innerHTML = ''; } };
}
