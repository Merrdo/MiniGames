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
    var count = open ? max - first + 1 : 20, W = root.clientWidth, GAP = 104;
    var H = Math.max(root.clientHeight, count * GAP + (open ? 330 : 230));
    function X(i) { return W * (0.5 + 0.2 * Math.sin(i * 1.05)); }
    function Y(i) { return H - 100 - i * GAP; }
    function road(n) { var d = 'M' + X(0) + ' ' + Y(0); for (var k = 1; k <= n; k++) d += ' C' + X(k - 1) + ' ' + (Y(k - 1) - 52) + ' ' + X(k) + ' ' + (Y(k) + 52) + ' ' + X(k) + ' ' + Y(k); return d; }
    var nodes = '', i;
    for (i = 0; i < count; i++) {
      var n = first + i, s = stars[n] || 0;
      var star = n < max ? '<small>' + '<b>★</b>'.repeat(s) + '<i>★</i>'.repeat(3 - s) + '</small>' : '';
      nodes += '<label class="node' + (n === max ? ' now' : '') + '" data-a="' + n + '" style="left:' + X(i) + 'px;top:' + Y(i) + 'px"><span>' + n + '</span>' + star + HX + '</label>';
    }
    var fog = open ? '<div class="fog" style="height:' + (Y(count - 1) - 44) + 'px;--f:' + t[1] + '"><em>Devamı sisin ardında</em></div>' : '';
    el.innerHTML = '<div class="map-scroll"><div class="path" style="height:' + H + 'px"><svg width="' + W + '" height="' + H + '">' +
      '<path d="' + road(count - (open ? 0 : 1)) + '" stroke="' + t[0] + '" stroke-width="16"/>' +
      '<path d="' + road(count - 1) + '" stroke="#FFF6E4" stroke-width="4"/></svg>' + nodes + fog + '</div></div>' +
      '<header>' + btn('back', 'rb', arrow('M15 5l-7 7 7 7')) + '<h2>Bölümler</h2><p>★ ' + total + '</p></header>' +
      (last ? '<nav>' + btn('prev', 'rb' + (area ? '' : ' off'), arrow('M15 5l-7 7 7 7')) + '<p>' + first + '–' + (first + 19) + '</p>' + btn('next', 'rb' + (area < last ? '' : ' off'), arrow('M9 5l7 7-7 7')) + '</nav>' : '') + '';
    el.style.background = document.body.style.background = document.documentElement.style.background = t[1];
    el.style.setProperty('--h', t[1]);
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
