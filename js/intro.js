// İlk kez karşılaşılan özelliğin tanıtımı: kamera ona yaklaşır, çevre kararır,
// ne yaptığı bölümün gerçek dizilişi üzerinde oynatılır ve kısaca yazılır.
// Yeni engel / top / yetenek eklerken FEATURES listesine bir kayıt ekle; sayıları rules.js'ten oku.
import { RULES, blastPlan } from './rules.js';

var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4', GOLD = '#FFC93C';
var KEY = 'sapan-seen', IN = 0.65, OUT = 0.45;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smooth(k) { k = clamp(k); return k * k * (3 - 2 * k); }
function back(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
function mix(a, b, k) { return a + (b - a) * k; }
function seen() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function mark(id) { var s = seen(); s[id] = 1; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

// en kalabalık yerdeki örnek seçilir ki etkisi iyi görünsün
function pick(list, score) {
  var best = null, top = -1e9;
  list.forEach(function (p) { var v = score(p); if (v > top) { top = v; best = p; } });
  return best;
}
function ofType(w, type) { return w.pegs.filter(function (p) { return !p.dead && p.type === type; }); }
function central(p) { return -Math.abs(p.x - 180); }

/* ---------- Özellikler ----------
   find(w): tanıtılacak örnek yoksa null. Dönen sahne:
     x, y     odak noktası (dünya koordinatı)
     hole     aydınlık dairenin yarıçapı,  zoom: yaklaşma
     cast     gösteri sırasında gizlenip sahnece çizilen parçalar
     title, text, chips, period, draw(k, t)   (k: çizim araçları, t: döngü içi saniye) */
var FEATURES = [
  { id: 'bomb', find: function (w) {
    var b = pick(ofType(w, 'b'), function (p) { return blastPlan(w.pegs, p.x, p.y, p).length * 100 + central(p) / 10; });
    if (!b) return null;
    var hits = blastPlan(w.pegs, b.x, b.y, b), r = RULES.bomb.radius;
    var all = RULES.bomb.damage >= RULES.hard.hp, broken = hits.filter(function (h) { return h.breaks; }).length;
    var HIT = 0.6, BOOM = 1.05;
    return {
      x: b.x, y: b.y, hole: r + 16, zoom: 1.45, period: 3.4,
      cast: [b].concat(hits.map(function (h) { return h.p; })),
      title: 'Bomba',
      text: 'Vurunca patlar ve çemberin içindekileri kırar. ' + (all ? 'Sert engeller de dayanamaz.' : 'Sert engeller yalnızca hasar alır.'),
      chips: broken ? [['Burada', broken + ' parça birden']] : [['Etki', 'geniş daire']],
      sounds: [[HIT, 200, 0.08], [BOOM, 70, 0.35]], shakeAt: BOOM,
      draw: function (k, t) {
        hits.forEach(function (h) {
          var at = BOOM + h.wave * 0.2;
          if (t < at) k.peg(h.p);
          else if (!h.breaks) k.peg(h.p, { hp: h.p.hp - RULES.bomb.damage });
          else { k.burst(h.p.x, h.p.y, (t - at) / 0.55, k.colorOf(h.p)); k.regrow(h.p, t); }
          if (h.p.type === 'b' && h.breaks) k.blast(h.p.x, h.p.y, (t - at - 0.2) / 0.5);
        });
        if (t < BOOM) {
          if (t > HIT && Math.sin(t * 45) > 0) k.disc(b.x, b.y, 23, 'rgba(255,246,228,.6)');
          k.peg(b, t > HIT ? { pop: 1 + (t - HIT) * 0.6 } : null);
          if (t < HIT) k.fly(b.x - 55, b.y + 150, b.x, b.y + 18, t / HIT);
        } else { k.burst(b.x, b.y, (t - BOOM) / 0.55, INK); k.blast(b.x, b.y, (t - BOOM) / 0.6); k.regrow(b, t); }
        k.circle(b.x, b.y, r, smooth((t - 0.1) / 0.4) * (1 - smooth((t - BOOM - 0.6) / 0.4)));
      }
    };
  } },

  { id: 'split', find: function (w) {
    var s = pick(ofType(w, 's'), function (p) { return p.y + central(p) / 10; });
    if (!s) return null;
    var total = RULES.split.angles.length + 1, HIT = 0.65;
    return {
      x: s.x, y: s.y, hole: 78, zoom: 1.6, period: 3, cast: [s],
      title: 'Bölücü',
      text: 'Değen top bir anda ' + total + ' top olur. Tek atışla daha geniş alanı tarar.',
      chips: [['Sonuç', total + ' top']],
      sounds: [[HIT, 660, 0.12], [HIT + 0.08, 990, 0.16]],
      draw: function (k, t) {
        if (t < HIT) { k.peg(s); k.ball(s.x, mix(s.y + 160, s.y + 18, t / HIT)); return; }
        var u = t - HIT;
        k.burst(s.x, s.y, u / 0.5, PAPER); k.regrow(s, t);
        if (u < 1.1) [0].concat(RULES.split.angles).forEach(function (a) {
          k.ball(s.x + Math.sin(a) * u * 150, s.y + 18 - Math.cos(a) * u * 190 + u * u * 120);
        });
      }
    };
  } },

  { id: 'hard', find: function (w) {
    var h = pick(ofType(w, 'h'), function (p) { return p.y + central(p) / 4; });
    if (!h) return null;
    var hp = RULES.hard.hp, STEP = 0.85;
    return {
      x: h.x, y: h.y, hole: 62, zoom: 1.8, period: hp * STEP + 1.3, cast: [h],
      title: 'Sert engel',
      text: (hp > 1 ? 'Top seker. ' + hp + ' vuruşta kırılır' : 'Tek vuruşta kırılır') + '; bölümü geçmek için kırman şart değil.',
      chips: [['Vuruş', String(hp)], ['Para şansı', '%' + Math.round(w.chance * 100)], ['Para', '+' + w.coin]],
      sounds: Array.apply(null, Array(hp)).map(function (_, i) { return [i * STEP + 0.45, 160, 0.09]; }),
      draw: function (k, t) {
        var n = Math.floor((t + STEP - 0.45) / STEP), left = hp - Math.min(hp, Math.max(0, n)); // kalan can
        if (left > 0) {
          var since = t - ((n - 1) * STEP + 0.45);
          k.peg(h, { hp: left, pop: n > 0 && since < 0.2 ? 1 - Math.sin(since / 0.2 * Math.PI) * 0.18 : 1 });
        } else { var d = t - ((hp - 1) * STEP + 0.45); k.burst(h.x, h.y, d / 0.55, PAPER); k.coinPop(h.x, h.y, d); k.regrow(h, t); }
        var i = Math.floor(t / STEP), u = t / STEP - i;
        if (i < hp) {
          var dir = i % 2 ? 1 : -1, hit = 0.45 / STEP;
          if (u < hit) k.ball(mix(h.x + dir * 60, h.x + dir * 8, u / hit), mix(h.y + 120, h.y + 22, u / hit));
          else { var v = (u - hit) / (1 - hit); k.ball(h.x + dir * 8 - dir * 70 * v, h.y + 22 + 70 * v * v + 20 * v); }
        }
      }
    };
  } },

  { id: 'iron', find: function (w) {
    if (!w.irons) return null;
    var at = w.ironAt, peg = { x: at.x - 34, y: at.y - 120, r: 15, type: 'h', hp: RULES.hard.hp, pop: 1, col: 2 };
    var one = RULES.iron.damage >= RULES.hard.hp, HIT = 0.7;
    return {
      x: at.x - 22, y: at.y - 58, hole: 98, zoom: 1.45, period: 2.8, cast: [],
      title: 'Balyoz top',
      text: (one ? 'Sert engeli tek vuruşta kırar.' : 'Sert engele daha güçlü vurur.') + ' Takmak için sağ alttaki düğmeye dokun.',
      chips: [['Elinde', String(w.irons)]],
      sounds: [[HIT, 75, 0.2]], shakeAt: HIT,
      draw: function (k, t) {
        k.ironButton(at.x, at.y, w.irons);
        if (t < HIT) { k.peg(peg); var u = t / HIT; k.ball(mix(at.x, peg.x, u), mix(at.y, peg.y + 20, u), 11.5, true, u * 6); return; }
        if (one) { k.burst(peg.x, peg.y, (t - HIT) / 0.55, PAPER); k.regrow(peg, t); } else k.peg(peg, { hp: peg.hp - RULES.iron.damage });
        var v = t - HIT; if (v < 0.9) k.ball(peg.x - v * 60, peg.y + 20 - v * 60 + v * v * 260, 11.5, true, v * 6);
      }
    };
  } },

  { id: 'catcher', find: function (w) {
    if (!w.catcher) return null;
    var c = w.catcher, HIT = 0.85;
    return {
      x: c.x, y: c.y - 30, hole: 72, zoom: 1.6, period: 2.6, cast: [],
      title: 'Top tutucu',
      text: 'Altta gezer. İçine düşen top sana geri döner.',
      chips: [['Kazanç', '+1 top']],
      sounds: [[HIT, 523, 0.15], [HIT + 0.09, 784, 0.25]],
      draw: function (k, t) {
        k.catcher(c.x, c.y);
        if (t < HIT) { var u = t / HIT; k.ball(c.x + 30 * (1 - u), c.y - 130 + 124 * u * u, 10, false, u * 8); }
        else { k.burst(c.x, c.y - 6, (t - HIT) / 0.5, PAPER); k.rise('+1 top', c.x, c.y - 22, (t - HIT) / 0.9); }
      }
    };
  } },

  { id: 'spark', find: function (w) {
    var list = ofType(w, 'q'), q = pick(list, central);
    if (!q) return null;
    var HIT = 0.65;
    return {
      x: q.x, y: q.y, hole: 58, zoom: 1.8, period: 2.6, cast: [q],
      title: 'Kıvılcım',
      text: 'Hepsini vurursan şimşek çakar ve her harften ' + RULES.strike.perSide + ' top patlar.',
      chips: [['Kıvılcım', String(list.length)], ['Şart mı', 'değil']],
      sounds: [[HIT, 880, 0.2]],
      draw: function (k, t) {
        if (t < HIT) { k.peg(q); k.ball(q.x, mix(q.y + 140, q.y + 14, t / HIT)); return; }
        k.burst(q.x, q.y, (t - HIT) / 0.55, GOLD); k.regrow(q, t);
        if (t - HIT < 0.7) k.ball(q.x, q.y + 14 - (t - HIT) * 170);
      }
    };
  } },

  { id: 'boss', find: function (w) {
    var m = w.boss;
    if (!m) return null;
    var HIT = 0.7;
    return {
      x: m.x, y: m.y, hole: 70, zoom: 1.45, period: 2.4, cast: [],
      title: 'İşaretli kafa',
      text: 'Sarı okun gösterdiği kafaya, miğferi açıkken vur. Dönen kılıçlar onu korur.',
      chips: [['Kafa', m.head + ' can'], ['Kılıç', m.sword + ' darbe']],
      sounds: [[HIT, 160, 0.15]],
      draw: function (k, t) {
        if (t < HIT) k.ball(mix(m.x - 40, m.x, t / HIT), mix(m.y + 150, m.y + 20, t / HIT));
        else { k.burst(m.x, m.y + 8, (t - HIT) / 0.55, PAPER); k.rise('−1 can', m.x, m.y - 20, (t - HIT) / 0.9); }
      }
    };
  } }
];

/* env: { g(), world(), kit, tone(), W, WH(), FONT } — oyunun kendi çizim araçları */
export function createIntro(env) {
  var scene = null, t = 0, out = -1, from = null, count = 0, index = 0;

  function next() { // görülmemiş ilk özellik
    var s = seen(), w = env.world();
    for (var i = 0; i < FEATURES.length; i++) {
      if (s[FEATURES[i].id]) continue;
      var sc = FEATURES[i].find(w);
      if (sc) { sc.id = FEATURES[i].id; return sc; }
    }
    return null;
  }
  function home() { return { fx: 180, fy: env.WH() / 2, x: 180, y: env.WH() / 2, z: 1 }; }
  function goal(sc) { return { fx: sc.x, fy: sc.y, x: 180, y: env.WH() * 0.36, z: sc.zoom }; }
  function camera() {
    if (!scene) return null;
    var a = from, b = goal(scene), k = smooth(t / IN);
    if (out >= 0) { a = goal(scene); b = home(); k = smooth(out / OUT); }
    return { fx: mix(a.fx, b.fx, k), fy: mix(a.fy, b.fy, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k) };
  }
  function start(sc, cam) { scene = sc; from = cam; t = 0; out = -1; index++; env.tone(523, 0.14, 0.07); env.tone(784, 0.22, 0.07, 'triangle', 0.09); }
  function dim() { return out >= 0 ? 1 - smooth(out / OUT) : index > 1 ? 1 : smooth(t / 0.4); }
  function local() { return t < IN * 0.6 ? 0 : (t - IN * 0.6) % scene.period; }

  /* ---------- Sahnelerin çizim araçları ---------- */
  function tools() {
    var g = env.g(), k = env.kit;
    return {
      disc: k.disc,
      peg: function (p, over) { k.peg(Object.assign({}, p, { pop: 1 }, over)); },
      regrow: function (p, time) { var u = (time - (scene.period - 0.5)) / 0.4; if (u > 0) k.peg(Object.assign({}, p, { pop: Math.max(0, back(clamp(u))) })); },
      ball: function (x, y, r, iron, spin) { k.orb(x, y, r || 9, spin || 0, iron); },
      fly: function (x0, y0, x1, y1, u) {
        for (var i = 4; i > 0; i--) { var v = Math.max(0, u - i * 0.05); k.disc(mix(x0, x1, v), mix(y0, y1, v), 7 - i, 'rgba(255,246,228,.5)'); }
        k.orb(mix(x0, x1, u), mix(y0, y1, u), 9, u * 6);
      },
      colorOf: function (p) { return p.type === 'b' ? INK : p.type === 'n' ? env.kit.color(p.col) : PAPER; },
      burst: function (x, y, u, c) {
        if (u <= 0 || u >= 1) return;
        g.strokeStyle = PAPER; g.lineWidth = 5 * (1 - u) + 0.01; g.beginPath(); g.arc(x, y, 10 + 24 * u, 0, TAU); g.stroke();
        for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + 0.3; k.disc(x + Math.cos(a) * 46 * u, y + Math.sin(a) * 46 * u + 30 * u * u, 4.5 * (1 - u), c); }
      },
      blast: function (x, y, u) {
        if (u <= 0 || u >= 1) return;
        g.fillStyle = 'rgba(255,246,228,' + 0.55 * (1 - u) + ')'; g.beginPath(); g.arc(x, y, RULES.bomb.radius * Math.min(1, u * 2.4), 0, TAU); g.fill();
      },
      circle: function (x, y, r, a) {
        if (a <= 0) return;
        g.save(); g.globalAlpha *= a; g.strokeStyle = GOLD; g.lineWidth = 2.5; g.setLineDash([9, 8]); g.lineDashOffset = -t * 26;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.restore();
      },
      rise: function (s, x, y, u) { if (u <= 0 || u >= 1) return; g.save(); g.globalAlpha *= 1 - u * u; k.text(s, x, y - 30 * u, 17, PAPER); g.restore(); },
      coinPop: function (x, y, d) {
        if (d < 0 || d > 0.8) return;
        var cy = y - Math.sin(Math.min(1, d / 0.8) * Math.PI) * 44;
        g.save(); g.translate(x, cy); g.scale(Math.max(0.18, Math.abs(Math.cos(d * 11))), 1); k.disc(0, 0, 12.5, INK); k.coin(0, 0); g.restore();
      },
      ironButton: function (x, y, n) {
        k.disc(x, y + 4, 27, INK); k.disc(x, y, 27, PAPER); k.orb(x, y, 13, 0, true);
        k.disc(x + 20, y - 18, 11, INK); k.text(String(n), x + 20, y - 18, 13, PAPER);
      },
      catcher: function (x, y) {
        g.fillStyle = INK; k.round(x - 36, y - 2, 72, 22, 11); g.fill();
        g.fillStyle = PAPER; k.round(x - 36, y - 6, 72, 22, 11); g.fill(); k.text('+1', x, y + 6, 14, INK);
      }
    };
  }

  function wrap(g, s, max) {
    var rows = [''];
    s.split(' ').forEach(function (w) {
      var i = rows.length - 1, next = rows[i] ? rows[i] + ' ' + w : w;
      if (rows[i] && g.measureText(next).width > max) rows.push(w); else rows[i] = next;
    });
    return rows;
  }
  function card(cam) {
    var g = env.g(), k = env.kit, up = clamp((t - 0.35) / 0.45), a = up ? clamp(up * 2) : 0;
    if (out >= 0) a *= 1 - clamp(out / (OUT * 0.6));
    if (!a) return;
    g.font = '600 15px ' + env.FONT;
    var rows = wrap(g, scene.text, 260), h = 66 + rows.length * 20 + 62;
    var y = Math.min(env.WH() - h - 46, cam.y + scene.hole * scene.zoom + 20);
    g.save(); g.globalAlpha = a; g.translate(180, y + (1 - back(up)) * 44);
    g.fillStyle = INK; k.round(-144, 7, 296, h, 28); g.fill();
    g.fillStyle = PAPER; k.round(-150, 0, 296, h, 28); g.fill();
    g.fillStyle = '#E5432F'; k.round(-34, -13, 64, 26, 13); g.fill(); k.text('YENİ', -2, 1, 13, PAPER);
    k.text(scene.title, -2, 38, 26, INK);
    rows.forEach(function (r, i) { k.text(r, -2, 70 + i * 20, 15, '#45445A', 'center', 600); });
    var cy = 70 + rows.length * 20 + 6, n = scene.chips.length, cw = Math.min(150, (268 - (n - 1) * 6) / n), x = -2 - (n * cw + (n - 1) * 6) / 2;
    scene.chips.forEach(function (c, i) {
      var cx = x + i * (cw + 6);
      g.fillStyle = '#EDE4D2'; k.round(cx, cy, cw, 38, 13); g.fill();
      k.text(c[0].toLocaleUpperCase('tr-TR'), cx + cw / 2, cy + 12, 9, '#8A8377');
      k.text(c[1], cx + cw / 2, cy + 27, 13, INK);
    });
    if (t > 0.9 && out < 0) {
      g.globalAlpha = a * (0.65 + 0.35 * Math.sin(t * 4));
      k.text('devam etmek için dokun', -2, h + 24, 13, PAPER);
    }
    g.restore();
  }

  return {
    active: function () { return !!scene; },
    pending: function () { return !scene && !!next(); },
    open: function () { if (scene) return true; var sc = next(); if (!sc) return false; index = 0; start(sc, home()); return true; },
    cancel: function () { scene = null; },
    camera: camera,
    hides: function (p) { return !!scene && scene.cast.indexOf(p) >= 0; },
    covers: function (id) { return !!scene && out < 0 && scene.id === id; },
    update: function (dt) {
      if (!scene) return;
      if (out >= 0) { if ((out += dt) >= OUT) scene = null; return; }
      var was = local(), first = t - IN * 0.6 < scene.period; t += dt;
      var now = local();
      if (!first) return; // ses yalnızca ilk oynatmada, döngü sıkmasın
      (scene.sounds || []).forEach(function (s) { if (was < s[0] && now >= s[0]) env.tone(s[1], s[2], 0.1); });
      if (scene.shakeAt && was < scene.shakeAt && now >= scene.shakeAt) env.shake(9);
    },
    tap: function () {
      if (!scene || out >= 0 || t < 0.7) return;
      mark(scene.id); env.tone(660, 0.08, 0.05);
      var cam = camera(), sc = next();
      if (sc) start(sc, cam); else out = 0;
    },
    draw: function (place) { // place(cam): dünyayı kameraya göre ayarlar, place(null): ekrana döner
      if (!scene) return;
      var g = env.g(), cam = camera(), WH = env.WH();
      place(cam);
      var shade = g.createRadialGradient(scene.x, scene.y, scene.hole, scene.x, scene.y, scene.hole + 26);
      shade.addColorStop(0, 'rgba(20,20,43,0)'); shade.addColorStop(1, 'rgba(20,20,43,' + 0.84 * dim() + ')');
      g.fillStyle = shade; g.fillRect(-720, -WH, 1800, WH * 3);
      g.save(); g.globalAlpha = dim(); g.strokeStyle = 'rgba(255,246,228,.55)'; g.lineWidth = 2;
      g.beginPath(); g.arc(scene.x, scene.y, scene.hole + 12 + Math.sin(t * 3) * 2, 0, TAU); g.stroke(); g.restore();
      // kapanırken parçalar yerli yerinde durur
      var k = tools();
      if (out >= 0) scene.cast.forEach(function (p) { k.peg(p); }); else scene.draw(k, local());
      place(null);
      card(cam);
    }
  };
}
