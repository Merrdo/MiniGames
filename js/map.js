// Yol haritası: 20'lik bölgeler, sonsuz bölüm
var COLORS = ['#2B46D9', '#0B7F70', '#7A3FB5', '#C7432F', '#1E2A4A'];
var HX = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
export function createMap(root, onPick, onBack) {
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var save = read('sapan-save'), stars = read('sapan-stars') || {}, max = Math.max(read('sapan-max') || 1, save ? save.l : 1);
  var last = Math.floor((max - 1) / 20), area = last, dead = false;
  var el = document.createElement('div'); el.className = 'map'; root.appendChild(el);
  function btn(a, cls, html) { return '<label class="' + cls + '" data-a="' + a + '">' + html + HX + '</label>'; }
  function draw() {
    var first = area * 20 + 1, nodes = '', d = '', i;
    for (i = 0; i < 20; i++) {
      var n = first + i, x = 50 + 30 * Math.sin(i * 1.05), y = (19 - i) * 92 + 60, s = stars[n] || 0;
      d += (i ? ' L' : 'M') + x + ' ' + y;
      var star = n < max ? '<small>' + '★'.repeat(s) + '<i>' + '★'.repeat(3 - s) + '</i></small>' : '';
      var style = '" style="left:' + x + '%;top:' + y + 'px';
      nodes += n <= max ? '<label class="node' + (n === max ? ' now' : '') + style + '" data-a="' + n + '"><span>' + n + '</span>' + star + HX + '</label>'
        : '<div class="node lock' + style + '"><span>' + n + '</span></div>';
    }
    el.innerHTML = '<div class="map-scroll"><div class="path"><svg viewBox="0 0 100 1868" preserveAspectRatio="none"><path d="' + d + '"/></svg>' + nodes + '</div></div>' +
      '<header>' + btn('back', 'rb', '<span>‹</span>') + '<div><h2>Bölümler</h2><p>' + first + ' – ' + (first + 19) + '</p></div>' +
      btn('prev', 'rb' + (area ? '' : ' off'), '<span>▾</span>') + btn('next', 'rb' + (area < last ? '' : ' off'), '<span>▴</span>') + '</header>';
    var c = COLORS[area % COLORS.length];
    el.style.background = document.body.style.background = document.documentElement.style.background = c;
    el.querySelector('header').style.background = c;
    var sc = el.firstChild, now = el.querySelector('.now');
    sc.scrollTop = now ? now.offsetTop - sc.clientHeight / 2 : sc.scrollHeight;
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
