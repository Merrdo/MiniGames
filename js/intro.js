import { drawEject, drawBurst } from './multiplier.js';
// İlk kez karşılaşılan özelliğin tanıtımı: kamera ona yaklaşır, çevre kararır,
// ne yaptığı bölümün gerçek dizilişi üzerinde oynatılır ve kısaca yazılır.
// Yeni engel / top / yetenek eklerken FEATURES listesine bir kayıt ekle; sayıları rules.js'ten oku.
import { RULES, blastPlan } from './rules.js';
import { drawShell, drawCrystals } from './ice.js';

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
function multiplierScene(model, title, text, count, spots) {
  return { id: 'multi' + model, find: function (w) {
    var m = ofType(w, 'm').filter(function (p) { return p.hp === model; })[0];
    if (!m) return null;
    var HIT = 0.9, LOSE = 2.5, DIE = 3.5, period = model === 3 ? 5.4 : 4.2;
    return {
      x: m.x, y: m.y, hole: 150, zoom: 1.2, period: period, cast: [m], ring: false,
      title: title, text: text, chips: [['Puan topu', count], ['Hak', '3']],
      sounds: [[HIT, 180, 0.3, 'square'], [HIT + 0.25, 700, 0.08], [HIT + 0.35, 880, 0.08], [HIT + 0.45, 1050, 0.1]].concat(model === 3 ? [[DIE, 70, 0.4]] : []),
      impacts: model === 3 ? [[HIT, 1], [DIE, 1.4]] : [[HIT, 1]],
      draw: function (k, t) {
        var u = t - HIT, dead = model === 3 && t >= DIE, ball = { x: m.x - 70 + t / HIT * 70, y: m.y + 130 - t / HIT * 130 };
        var shoot = function (list, start) {
          list.forEach(function (s, i) {
            var v = clamp((t - start - i * 0.07) / 0.32);
            if (v) drawEject(k.g, m, { x: m.x + s[0], y: m.y + s[1], type: s[2] || 'n', hp: 2, col: i % 2 ? 3 : 2 }, v, function (p) { k.peg(p, { pop: p.pop }); });
          });
        };
        shoot(spots, HIT + 0.22);
        if (dead) { shoot([[86, -37], [-86, -37], [64, 37], [-64, 37]], DIE + 0.05); drawBurst(k.g, m.x, m.y, '#D92A2F', t - DIE); }
        else {
          var hot = u > 0 ? Math.max(0, 1 - u / 0.8) : 0;
          k.peg(m, { col: model === 3 && t > 3 ? 0 : t > LOSE ? 2 : 3, burst: hot, die: model === 3 && t > 3 ? 1 : 0, look: t < HIT + 0.4 ? { x: m.x - 70 + t * 80, y: m.y + 130 - t * 150 } : null });
        }
        k.ring(m.x, m.y, u / 0.45, 55);
        if (u < 0.3) k.comet(function (v) { return { x: m.x - 70 + v / HIT * 70, y: m.y + 130 - v / HIT * 130 }; }, t);
        k.text(t < HIT ? 'Top içinden geçerse' : t < LOSE ? 'yeni toplar fışkırır' : model === 3 && t > 3 ? 'hakkı bitince patlayıp saçar' : 'bir dişini, yani bir hakkını yitirir', m.x, m.y - 93, 11, PAPER);
      }
    };
  } };
}

// tanıtım sahneleri bölümün kendisinde değil, her özellik için kurulmuş temiz bir dizilişte oynar
function peg(x, y, type, col) { return { x: 180 + x, y: 250 + y, r: 15, type: type || 'n', hp: type === 'h' ? 2 : 1, col: col || 2, pop: 1, cool: 0 }; }
var DEMO = {
  ice: [function () { return [peg(0, 0, 'z'), peg(-62, -36), peg(62, -36, 'n', 3), peg(-62, 36, 'n', 3), peg(62, 36), peg(0, -72, 'h')]; }, 1.1],
  frost: [function () { return [peg(-85, 40, 'z'), Object.assign(peg(10, -10, 'm'), { r: 23, hp: 2, col: 3 })]; }, 1.1],
  bomb: [function () { return [peg(0, -15, 'b'), peg(-52, -35), peg(0, -73, 'h'), peg(52, -35, 'n', 3), peg(-52, 20, 'n', 3), peg(52, 20), peg(-110, -15), peg(110, -15, 'n', 3)]; }, 1.05],
  split: [function () { return [peg(0, 20, 's'), peg(-60, -60), peg(-35, -75, 'n', 3), peg(0, -80), peg(0, -45, 'n', 3), peg(35, -75), peg(60, -60, 'n', 3)]; }, 1.05],
  hard: [function () { return [peg(0, 0, 'h')]; }, 1.5],
  iron2: [function () { return []; }, 1],
  multi1: [function () { return [Object.assign(peg(0, 10, 'm'), { r: 23, hp: 1, col: 3 })]; }, 1.2],
  multi2: [function () { return [Object.assign(peg(0, 0, 'm'), { r: 23, hp: 2, col: 3 })]; }, 1.2],
  multi3: [function () { return [Object.assign(peg(0, 0, 'm'), { r: 23, hp: 3, col: 3 })]; }, 1.2]
};

var FEATURES = [
  multiplierScene(1, 'Çoğaltıcı', 'İçinden top geçince yeni puan topları fırlatır. Bunlar tek bir öbekte toplanır.', '5–7',
    [[43, -74], [86, -74], [64, -37], [21, -37], [107, -37]]),
  multiplierScene(2, 'Hırçın çoğaltıcı', 'Topları kendi çevresine dizer. Toplarken makineye değersen yeniden üretir.', '6–10',
    [[86, 0], [43, -74], [-43, -74], [-86, 0], [-43, 74], [43, 74]]),
  multiplierScene(3, 'Azılı çoğaltıcı', 'Dibine sık toplar ve sert engel koyar. Parçalanırken etrafa top saçar.', '9–12',
    [[43, 0], [-43, 0], [21, -37], [-21, -37], [43, 74, 'h'], [-43, 74, 'h'], [86, 0], [-86, 0]]),
  { id: 'ice', find: function (w) {
    var z = ofType(w, 'z')[0];
    if (!z) return null;
    var HIT = 0.75, FLY = 0.45, IN_ICE = HIT + FLY, A = 2.6, B = 3.7;
    return {
      x: z.x, y: z.y, hole: 120, zoom: 1.1, period: 5, ring: false, cast: w.pegs.slice(),
      title: 'Buz küresi', text: 'Vurunca kristal saçar ve çevresini dondurur. Önce buzu, sonra içindekini kır.',
      chips: [['Ek vuruş', '+1']],
      sounds: [[HIT, 880, 0.2], [IN_ICE, 1300, 0.15], [A, 1500, 0.1, 'square'], [B, 330, 0.15]], impacts: [[HIT, 1], [A, 0.6], [B, 0.8]],
      draw: function (k, t) {
        var rest = w.pegs.filter(function (p) { return p !== z; }), aim = rest[3];
        rest.forEach(function (p) {
          if (p === aim && t >= B) return k.shatter(p, p.x, p.y + 20, t - B);
          k.peg(p);
          if (t >= IN_ICE && !(p === aim && t >= A)) drawShell(k.g, { x: p.x, y: p.y, type: p.type, iceAt: IN_ICE }, 15, t);
        });
        if (t < HIT) { k.peg(z); k.shot(z.x, z.y + 150, z.x, z.y + 18, t / HIT); }
        else {
          k.ring(z.x, z.y, (t - HIT) / 0.5, 80); k.spark(z.x, z.y, (t - HIT) / 0.45, PAPER);
          if (t < IN_ICE) drawCrystals(k.g, rest.map(function (p) { return { x0: z.x, y0: z.y, x: p.x, y: p.y, t: t - HIT, d: FLY, bow: p.x < z.x ? 18 : -18 }; }), t);
        }
        if (t > A - 0.45 && t < A) k.shot(aim.x - 40, aim.y + 130, aim.x, aim.y + 20, (t - A + 0.45) / 0.45);
        if (t > B - 0.45 && t < B) k.shot(aim.x + 40, aim.y + 130, aim.x, aim.y + 18, (t - B + 0.45) / 0.45);
        k.spark(aim.x, aim.y, (t - A) / 0.45, '#8FE3FF'); k.boomText('buz kırıldı', aim.x, aim.y - 20, t - A);
      }
    };
  } },

  { id: 'frost', find: function (w) {
    var z = ofType(w, 'z')[0], m = ofType(w, 'm')[0];
    if (!z || !m) return null;
    var HIT = 0.75, FROZEN = 1.2, OUT_AT = 2.1;
    return {
      x: m.x, y: m.y, hole: 120, zoom: 1.1, period: 4.6, ring: false, cast: [z, m],
      title: 'Donan çoğaltıcı', text: 'Kristal çoğaltıcıya çarparsa ürettiği topların bir kısmı buzlu gelir.',
      chips: [['Buzlu', '%25–50']],
      sounds: [[HIT, 880, 0.2], [FROZEN, 1300, 0.15], [OUT_AT, 220, 0.2, 'square']], impacts: [[HIT, 0.8], [OUT_AT, 1]],
      draw: function (k, t) {
        if (t < HIT) { k.peg(z); k.shot(z.x, z.y + 120, z.x, z.y + 18, t / HIT); }
        else if (t < FROZEN) drawCrystals(k.g, [{ x0: z.x, y0: z.y, x: m.x, y: m.y, t: t - HIT, d: FROZEN - HIT, bow: 24 }], t);
        k.peg(m);
        if (t >= FROZEN) drawShell(k.g, { x: m.x, y: m.y, type: 'm', iceAt: FROZEN }, 23, t);
        [[-55, -55], [0, -75], [55, -55], [65, 15]].forEach(function (o, i) {
          var v = clamp((t - OUT_AT - i * 0.08) / 0.32), p = { x: m.x + o[0], y: m.y + o[1], r: 15, type: 'n', col: i % 2 ? 3 : 2 };
          if (!v) return;
          drawEject(k.g, m, p, v, function (q) { k.peg(q, { pop: q.pop }); });
          if (v === 1 && i % 2) drawShell(k.g, { x: p.x, y: p.y, type: 'n', iceAt: OUT_AT + 0.6 }, 15, t);
        });
      }
    };
  } },

  { id: 'bomb', find: function (w) {
    var b = pick(ofType(w, 'b'), function (p) { return blastPlan(w.pegs, p.x, p.y, p).length * 100 + central(p) / 10; });
    if (!b) return null;
    var hits = blastPlan(w.pegs, b.x, b.y, b), r = RULES.bomb.radius;
    var all = RULES.bomb.damage >= RULES.hard.hp, broken = hits.filter(function (h) { return h.breaks; }).length;
    var HIT = 0.75, BOOM = 1.55, BACK = 3.5;
    // zincirdeki bombalar sırayla patlar
    var chain = hits.filter(function (h) { return h.breaks && h.p.type === 'b'; }).map(function (h) { return { p: h.p, at: BOOM + (h.wave + 1) * 0.22 }; });
    function when(h) { return BOOM + h.wave * 0.22 + Math.hypot(h.p.x - b.x, h.p.y - b.y) / 900; } // dalga dışa doğru yayılır
    return {
      x: b.x, y: b.y, hole: r + 22, zoom: 1.42, period: 4.4, ring: false,
      cast: [b].concat(hits.map(function (h) { return h.p; })),
      title: 'Bomba',
      text: 'Vurunca patlar ve çemberin içindekileri kırar. ' + (all ? 'Sert engeller de dayanamaz.' : 'Sert engeller yalnızca hasar alır.'),
      chips: broken ? [['Burada', broken + ' parça birden']] : [['Etki', 'geniş daire']],
      sounds: [[HIT, 200, 0.1], [1.0, 880, 0.05], [1.2, 990, 0.05], [1.38, 1175, 0.05], [BOOM, 70, 0.5], [BOOM + 0.05, 1500, 0.3, 'sawtooth']],
      impacts: [[HIT, 0.35], [BOOM, 1.6]].concat(chain.map(function (c) { return [c.at, 0.9]; })),
      draw: function (k, t) {
        var charge = t > HIT && t < BOOM ? (t - HIT) / (BOOM - HIT) : 0; // patlamadan önce gerilim
        k.circle(b.x, b.y, r * (0.4 + 0.6 * back(clamp((t - 0.15) / 0.5))), smooth((t - 0.15) / 0.3) * (1 - smooth((t - BOOM) / 0.25)), charge);
        hits.forEach(function (h) {
          var at = when(h), tremble = charge * charge * 2.4;
          if (t >= BACK) k.regrow(h.p, t - (h.p.x + h.p.y) % 7 * 0.02);
          else if (t < at) k.peg(h.p, tremble ? { x: h.p.x + Math.sin(t * 61 + h.p.y) * tremble, y: h.p.y + Math.cos(t * 53 + h.p.x) * tremble } : null);
          else if (!h.breaks) k.peg(h.p, { hp: h.p.hp - RULES.bomb.damage });
          else k.shatter(h.p, b.x, b.y, t - at);
        });
        if (t >= BACK) { k.regrow(b, t); return; }
        if (t < BOOM) {
          var shake = charge * 3, swell = 1 + charge * charge * 0.55;
          var bx = b.x + Math.sin(t * 70) * shake, by = b.y + Math.cos(t * 57) * shake;
          if (charge) k.glow(bx, by, 22 + 20 * charge, '255,90,60', 0.45 + 0.45 * Math.sin(t * t * 22));
          k.peg(b, { x: bx, y: by, pop: swell });
          if (t < HIT) k.shot(b.x - 70, b.y + 165, b.x, b.y + 20, t / HIT);
          else k.spark(b.x, b.y + 16, (t - HIT) / 0.35, PAPER);
        } else {
          var u = t - BOOM;
          k.explode(b.x, b.y, u, r);
          chain.forEach(function (c) { k.explode(c.p.x, c.p.y, t - c.at, r * 0.7); });
          if (broken) k.boomText('+' + broken, b.x, b.y - 8, u - 0.12);
        }
      }
    };
  } },

  { id: 'split', find: function (w) {
    var s = pick(ofType(w, 's'), function (p) { return p.y + central(p) / 10; });
    if (!s) return null;
    var total = RULES.split.angles.length + 1, HIT = 0.75, FLY = 1.35, BACK = HIT + FLY + 0.5;
    var angles = [0].concat(RULES.split.angles);
    function at(a, u) { return { x: s.x + Math.sin(a) * u * 165, y: s.y + 18 - Math.cos(a) * u * 215 + u * u * 125 }; }
    // kopyaların yolu üzerindeki parçalar gösteride gerçekten kırılır
    var hits = [];
    w.pegs.forEach(function (p) {
      if (p === s || p.dead || (p.type !== 'n')) return;
      var first = 9;
      angles.forEach(function (a) {
        for (var u = 0.08; u < FLY && u < first; u += 0.025) { var q = at(a, u); if (Math.hypot(q.x - p.x, q.y - p.y) < p.r + 9) first = u; }
      });
      if (first < 9) hits.push({ p: p, u: first });
    });
    return {
      x: s.x, y: s.y - 14, mark: [s.x, s.y], hole: 92, zoom: 1.45, period: BACK + 0.9,
      cast: [s].concat(hits.map(function (h) { return h.p; })),
      title: 'Bölücü',
      text: 'Değen top bir anda ' + total + ' top olur. Tek atışla daha geniş alanı tarar.',
      chips: [['Sonuç', total + ' top']],
      sounds: [[HIT, 660, 0.15], [HIT + 0.08, 990, 0.2], [HIT + 0.4, 330, 0.1], [HIT + 0.55, 392, 0.1], [HIT + 0.7, 494, 0.1]],
      impacts: [[HIT, 1.1]],
      draw: function (k, t) {
        var u = t - HIT;
        hits.forEach(function (h) {
          if (t >= BACK) k.regrow(h.p, t);
          else if (u < h.u) k.peg(h.p);
          else k.shatter(h.p, h.p.x, h.p.y + 20, u - h.u);
        });
        if (t >= BACK) { k.regrow(s, t); return; }
        if (u < 0) {
          k.peg(s, { pop: 1 + Math.sin(t * 9) * 0.06 });
          k.shot(s.x, s.y + 170, s.x, s.y + 18, t / HIT);
          return;
        }
        k.spark(s.x, s.y, u / 0.45, PAPER); k.ring(s.x, s.y, u / 0.5, 62); k.ring(s.x, s.y, (u - 0.1) / 0.5, 44);
        if (u < FLY) angles.forEach(function (a) { k.comet(function (v) { return at(a, v); }, u); });
        k.boomText('×' + total, s.x, s.y + 40, u - 0.05);
      }
    };
  } },

  { id: 'hard', find: function (w) {
    var h = pick(ofType(w, 'h'), function (p) { return p.y + central(p) / 4; });
    if (!h) return null;
    var hp = RULES.hard.hp, STEP = 1.0, IMPACT = 0.55, BREAK = (hp - 1) * STEP + IMPACT, BACK = BREAK + 1.25;
    var hitsAt = Array.apply(null, Array(hp)).map(function (_, i) { return i * STEP + IMPACT; });
    return {
      x: h.x, y: h.y, hole: 70, zoom: 1.8, period: BACK + 0.9, cast: [h],
      title: 'Sert engel',
      text: (hp > 1 ? 'Top seker. ' + hp + ' vuruşta kırılır' : 'Tek vuruşta kırılır') + '; bölümü geçmek için kırman şart değil.',
      chips: [['Vuruş', String(hp)], ['Para şansı', '%' + Math.round(w.chance * 100)], ['Para', '+' + w.coin]],
      sounds: hitsAt.map(function (a) { return [a, 160, 0.12, 'square']; }).concat([[BREAK + 0.02, 70, 0.3], [BREAK + 0.45, 990, 0.15]]),
      impacts: hitsAt.map(function (a, i) { return [a, i === hp - 1 ? 1.3 : 0.6]; }),
      draw: function (k, t) {
        var n = hitsAt.filter(function (a) { return t >= a; }).length, since = n ? t - hitsAt[n - 1] : 9;
        var i = Math.floor(t / STEP), dir = i % 2 ? 1 : -1;
        if (t >= BACK) k.regrow(h, t);
        else if (n < hp) { // sektikçe yaylanır, parlar
          var q = since < 0.35 ? Math.sin(since * 28) * (1 - since / 0.35) : 0;
          k.peg(h, { hp: hp - n, x: h.x - (n % 2 ? -1 : 1) * q * 5, y: h.y - q * 7, pop: 1 - q * 0.14 });
          if (since < 0.12) k.glow(h.x, h.y, 24, '255,246,228', 1 - since / 0.12);
        } else { k.shatter(h, h.x, h.y + 18, t - BREAK); k.ring(h.x, h.y, (t - BREAK) / 0.5, 60); k.coinPop(h.x, h.y, t - BREAK - 0.1); k.rise('+' + w.coin, h.x + 22, h.y - 26, (t - BREAK - 0.35) / 0.8); }
        if (i < hp) {
          var u = t - i * STEP;
          if (u < IMPACT) k.shot(h.x + dir * 80, h.y + 135, h.x + dir * 9, h.y + 22, u / IMPACT);
          else {
            k.comet(function (v) { return { x: h.x + dir * (9 + 120 * v), y: h.y + 22 + 90 * v + 260 * v * v }; }, u - IMPACT);
            k.spark(h.x + dir * 8, h.y + 15, (u - IMPACT) / 0.3, GOLD);
          }
        }
        if (n && n < hp) k.boomText(String(hp - n), h.x, h.y - 34, since);
      }
    };
  } },

  // balyoz: önce normal top yalnızca çatlatır, sonra gülle takılıp lastiği gerer, iki sert engeli kırar, ağır düşer
  { id: 'iron2', find: function (w) {
    if (!w.irons) return null;
    var N = 0.75, TAP = 1.25, PULL = 1.75, GO = 2.55, H1 = 2.9, STOP = 0.14, H2 = 3.5, LAND = 4.18, P = 5.9;
    var SY = 318, FLOOR = 372, R = 13, BTN = { x: 294, y: 340 };
    var L = { x: 108, y: 205 }, A = { x: 196, y: 196 }, B = { x: 250, y: 172 };
    function hard(q, hp) { return { x: q.x, y: q.y, r: 15, type: 'h', hp: hp, col: 2 }; }
    function quad(a, c, b, u) { var v = 1 - u; return { x: v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], y: v * v * a[1] + 2 * v * u * c[1] + u * u * b[1] }; }
    return {
      x: 180, y: 250, ring: false, cast: [], period: P,
      title: 'Balyoz top',
      text: 'Gülle gibi ağır: sert engeli ' + (RULES.iron.damage >= RULES.hard.hp ? 'tek vuruşta kırar' : 'daha güçlü vurur') + '. Takmak için sağ alttaki düğmeye dokun.',
      chips: [['Elinde', String(w.irons)]],
      sounds: [[N, 160, 0.1, 'square'], [TAP, 520, 0.08], [PULL, 110, 0.25], [GO, 55, 0.3], [H1, 75, 0.4], [H1 + 0.02, 1500, 0.12, 'sawtooth'], [H2, 68, 0.4], [H2 + 0.02, 1300, 0.12, 'sawtooth'], [LAND, 45, 0.5]],
      draw: function (k, t) {
        var g = k.g, back2 = smooth((t - P + 0.45) / 0.4); // döngü sonu: sahne yeniden kurulur
        function jolt(at, f) { var d = t - at; return d > 0 && d < 0.35 ? Math.sin(d * 75) * f * Math.pow(1 - d / 0.35, 2) : 0; }
        g.save(); g.translate(jolt(H1, 3), jolt(H1 + STOP, 5) + jolt(H2, 5) + jolt(LAND, 9));
        g.fillStyle = 'rgba(20,20,43,.35)'; g.fillRect(20, FLOOR, 320, 30);

        // parçalar ağır ağır düşer, zeminde kalır
        function rubble(q, at, side) {
          var d = t - at; if (d < 0 || back2 >= 1) return;
          g.save(); g.globalAlpha *= 1 - back2;
          for (var i = 0; i < 6; i++) {
            var a = i / 6 * TAU + 0.5, vx = Math.cos(a) * 62 + side * 34, vy = Math.sin(a) * 70 - 120, G = 760;
            var y0 = q.y + Math.sin(a) * 7, fall = (-vy + Math.sqrt(vy * vy + 2 * G * (FLOOR - 4 - y0))) / G, u = Math.min(d, fall), sz = 7 + i % 3 * 2;
            g.save(); g.translate(q.x + Math.cos(a) * 7 + vx * u, y0 + vy * u + G * u * u / 2); g.rotate(a + u * (i % 2 ? 7 : -6));
            g.fillStyle = '#8D93AD'; g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
            g.beginPath(); g.moveTo(sz, 0); g.lineTo(-sz * 0.3, sz * 0.8); g.lineTo(-sz * 0.8, -sz * 0.2); g.lineTo(sz * 0.1, -sz * 0.7); g.closePath(); g.fill(); g.stroke();
            g.restore();
          }
          g.restore();
        }
        function dust(x, y, at, n, far) {
          var u = (t - at) / 0.6; if (u <= 0 || u >= 1) return;
          var e = 1 - Math.pow(1 - u, 3);
          for (var i = 0; i < n; i++) { var s = i % 2 ? 1 : -1, m = 1 + (i >> 1); k.disc(x + s * (8 + far * e * m / (n / 2)), y - e * (4 + m * 3), (9 - m) * (1 - u) + 1, 'rgba(214,205,190,' + 0.75 * (1 - u) + ')'); }
        }
        function target(q, at) { // vuruş anında ezilir, çatlar, sonra dağılır
          if (t < at) k.peg(hard(q, 2));
          else if (t < at + STOP) k.peg(hard(q, 1), { pop: 1.16, y: q.y - 4 });
          else if (back2 > 0) k.peg(hard(q, 2), { pop: back(back2) });
        }
        k.peg(hard(L, t < N || back2 > 0.5 ? 2 : 1));
        target(A, H1); target(B, H2);
        rubble(A, H1 + STOP, -1); rubble(B, H2 + STOP * 0.5, 1);

        // normal top: çarpar, seker, düşer
        if (t < N) { var u0 = t / N; k.ball(mix(180, L.x + 12, u0), mix(SY, L.y + 21, u0), 10, false, u0 * 8); }
        else if (t < N + 0.55) { var d0 = t - N; k.ball(L.x + 12 + d0 * 70, L.y + 21 + d0 * 60 + d0 * d0 * 420, 10, false, 8 + d0 * 8); }

        // düğme: dokununca sararır
        var press = t > TAP && t < TAP + 0.25 ? Math.sin((t - TAP) / 0.25 * Math.PI) : 0, on = t >= TAP && back2 < 0.5;
        k.disc(BTN.x, BTN.y + 4, 27, INK); k.disc(BTN.x, BTN.y + press * 3, 27, on ? GOLD : PAPER);
        if (!on) k.ball(BTN.x, BTN.y, 13, true);
        k.disc(BTN.x + 20, BTN.y - 18, 11, INK); k.text(String(on ? w.irons - 1 : w.irons), BTN.x + 20, BTN.y - 18, 13, PAPER);
        var tap = (t - TAP + 0.3) / 0.6; // parmak izi
        if (tap > 0 && tap < 1) { g.strokeStyle = 'rgba(255,246,228,' + (1 - tap) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(BTN.x, BTN.y, 42 - 20 * smooth(tap * 2), 0, TAU); g.stroke(); }

        // sapan: gülle oturunca sarkar, gerildikçe titrer, bırakınca salınır
        var seat = smooth((t - TAP - 0.08) / 0.42), pull = smooth((t - PULL) / (GO - PULL - 0.1)), px = 180, py = SY, loaded = t >= TAP + 0.08 && t < GO;
        if (loaded) { py += 10 * smooth((seat - 0.85) / 0.15) + 34 * pull; px += Math.sin(t * 55) * 1.4 * pull; }
        else if (t >= GO) py += Math.sin((t - GO) * 34) * 24 * Math.pow(Math.max(0, 1 - (t - GO) / 0.6), 2);
        g.strokeStyle = INK; g.lineWidth = loaded && seat === 1 ? 6 : 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(156, SY);
        if (loaded) { g.lineTo(px, py + R * 0.7 * seat); g.lineTo(204, SY); } else g.quadraticCurveTo(180, py, 204, SY);
        g.stroke();
        k.disc(156, SY, 7, PAPER); k.disc(204, SY, 7, PAPER);
        if (loaded) k.ball(mix(BTN.x, px, seat), mix(BTN.y, py, seat) - Math.sin(seat * Math.PI) * 62, R, true, (seat - 1) * 5);

        // gülle: vurur, bir an durur, kısa seker, ağır düşer
        var at1 = [A.x - 7, A.y + 25], at2 = [B.x - 20, B.y + 19], end = [246, FLOOR - R];
        function path(v) {
          if (v < H1) { var u = clamp((v - GO) / (H1 - GO)); return { x: mix(180, at1[0], u), y: mix(SY + 34, at1[1], u) }; }
          if (v < H1 + STOP) return { x: at1[0], y: at1[1] };
          if (v < H2) return quad(at1, [at1[0] + 12, at1[1] - 34], at2, (v - H1 - STOP) / (H2 - H1 - STOP));
          var w2 = clamp((v - H2) / (LAND - H2)); return quad(at2, [236, 190], end, w2 * w2 * 0.35 + w2 * 0.65 * w2);
        }
        if (t >= GO && back2 < 1) {
          g.save(); g.globalAlpha *= 1 - back2;
          var h = t - LAND, hop = h > 0 && h < 0.24 ? Math.sin(h / 0.24 * Math.PI) * 9 : 0, p = path(t);
          if (t < LAND) for (var i = 4; i > 0; i--) { var q = path(t - i * 0.028); k.disc(q.x, q.y, R - i * 2, 'rgba(20,20,43,' + (0.3 - i * 0.05) + ')'); }
          k.ball(h > 0 ? end[0] + 6 * smooth(h / 0.5) : p.x, h > 0 ? end[1] - hop : p.y, R, true, h > 0 ? 9 + smooth(h / 0.5) : t * 5);
          g.restore();
        }
        if (t > LAND && back2 < 1) { // zeminde çatlak
          g.save(); g.globalAlpha *= 1 - back2; g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round';
          var grow = smooth((t - LAND) / 0.15);
          [[-34, 7], [-18, 13], [2, 11], [22, 12], [36, 5]].forEach(function (c) { g.beginPath(); g.moveTo(end[0], FLOOR + 1); g.lineTo(end[0] + c[0] * 0.55 * grow, FLOOR + 1 + c[1] * 0.35 * grow); g.lineTo(end[0] + c[0] * grow, FLOOR + 1 + c[1] * grow); g.stroke(); });
          g.restore();
        }
        dust(end[0], FLOOR, LAND, 8, 52);
        dust(A.x, A.y, H1 + STOP, 4, 30); dust(B.x, B.y, H2 + STOP * 0.5, 4, 30);
        g.restore();

        var say = t < N ? '' : t < TAP - 0.2 ? 'Normal top yalnızca çatlatır' : t < GO ? 'Gülleyi tak' : t > H1 + STOP && back2 === 0 ? 'Gülle tek vuruşta kırar' : '';
        if (say) k.text(say, 180, 135, 14, PAPER);
      }
    };
  } },

  { id: 'catcher', find: function (w) {
    if (!w.catcher) return null;
    var c = w.catcher, HIT = 0.85;
    return {
      x: c.x, y: c.y - 30, mark: [c.x, c.y + 4, 46], hole: 72, zoom: 1.6, period: 2.6, cast: [],
      title: 'Top tutucu',
      text: 'Altta gezer. İçine düşen top sana geri döner.',
      chips: [['Kazanç', '+1 top']],
      sounds: [[HIT, 523, 0.15], [HIT + 0.09, 784, 0.25]], impacts: [[HIT, 0.6]],
      draw: function (k, t) {
        k.catcher(c.x, c.y);
        if (t < HIT) { var u = t / HIT; k.ball(c.x + 30 * (1 - u), c.y - 130 + 124 * u * u, 10, false, u * 8); }
        else { k.spark(c.x, c.y - 6, (t - HIT) / 0.5, PAPER); k.ring(c.x, c.y, (t - HIT) / 0.5, 54); k.rise('+1 top', c.x, c.y - 22, (t - HIT) / 0.9); }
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
      sounds: [[HIT, 880, 0.2]], impacts: [[HIT, 0.8]],
      draw: function (k, t) {
        if (t < HIT) { k.peg(q); k.ball(q.x, mix(q.y + 140, q.y + 14, t / HIT)); return; }
        k.spark(q.x, q.y, (t - HIT) / 0.55, GOLD); k.ring(q.x, q.y, (t - HIT) / 0.5, 52); k.regrow(q, t);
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
      sounds: [[HIT, 160, 0.15]], impacts: [[HIT, 0.8]],
      draw: function (k, t) {
        if (t < HIT) k.ball(mix(m.x - 40, m.x, t / HIT), mix(m.y + 150, m.y + 20, t / HIT));
        else { k.spark(m.x, m.y + 8, (t - HIT) / 0.55, PAPER); k.ring(m.x, m.y, (t - HIT) / 0.5, 58); k.rise('−1 can', m.x, m.y - 20, (t - HIT) / 0.9); }
      }
    };
  } }
];

/* env: { g(), world(), kit, tone(), W, WH(), FONT } — oyunun kendi çizim araçları */
export function createIntro(env) {
  var goAt = null, scene = null, t = 0, out = -1, from = null, count = 0, index = 0;

  function next() { // görülmemiş ilk özellik
    var s = seen(), w = env.world();
    for (var i = 0; i < FEATURES.length; i++) {
      if (s[FEATURES[i].id]) continue;
      var sc = FEATURES[i].find(w);
      if (!sc) continue;
      var d = DEMO[FEATURES[i].id];
      if (d) {
        var list = d[0](); sc = FEATURES[i].find(Object.assign({}, w, { pegs: list }));
        sc.stage = list; sc.x = 180; sc.y = 250; sc.zoom = d[1]; sc.hole = 145 / d[1];
      }
      sc.id = FEATURES[i].id; return sc;
    }
    return null;
  }
  function home() { return { fx: 180, fy: env.WH() / 2, x: 180, y: env.WH() / 2, z: 1 }; }
  function goal(sc) { return { fx: sc.x, fy: sc.y, x: 180, y: env.WH() * 0.36, z: sc.zoom }; }
  function camera() {
    if (!scene || scene.stage) return null;
    var a = from, b = goal(scene), k = smooth(t / IN);
    if (out >= 0) { a = goal(scene); b = home(); k = smooth(out / OUT); }
    var c = { fx: mix(a.fx, b.fx, k), fy: mix(a.fy, b.fy, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k) };
    if (out < 0 && t > IN) (scene.impacts || []).forEach(function (m) {
      var d = local() - m[0];
      if (d < 0 || d > 0.45) return;
      var f = Math.pow(1 - d / 0.45, 2) * m[1];
      c.z *= 1 + 0.05 * f; c.x += Math.sin(d * 85) * 7 * f; c.y += Math.cos(d * 71) * 6 * f;
    });
    return c;
  }
  function start(sc, cam) { scene = sc; from = cam; t = 0; out = -1; index++; env.tone(523, 0.14, 0.07); env.tone(784, 0.22, 0.07, 'triangle', 0.09); }
  function dim() { return out >= 0 ? 1 - smooth(out / OUT) : index > 1 ? 1 : smooth(t / 0.4); }
  function local() { return t < IN * 0.6 ? 0 : (t - IN * 0.6) % scene.period; }

  /* ---------- Sahnelerin çizim araçları ---------- */
  function tools() {
    var g = env.g(), k = env.kit;
    return {
      g: g, text: k.text,
      disc: k.disc,
      peg: function (p, over) { k.peg(Object.assign({}, p, { pop: 1 }, over)); },
      regrow: function (p, time) { var u = (time - (scene.period - 0.5)) / 0.4; if (u > 0) k.peg(Object.assign({}, p, { pop: Math.max(0, back(clamp(u))) })); },
      ball: function (x, y, r, iron, spin) { k.orb(x, y, r || 9, spin || 0, iron); },
      fly: function (x0, y0, x1, y1, u) {
        for (var i = 4; i > 0; i--) { var v = Math.max(0, u - i * 0.05); k.disc(mix(x0, x1, v), mix(y0, y1, v), 7 - i, 'rgba(255,246,228,.5)'); }
        k.orb(mix(x0, x1, u), mix(y0, y1, u), 9, u * 6);
      },
      colorOf: function (p) { return p.type === 'b' ? INK : p.type === 'n' ? env.kit.color(p.col) : PAPER; },
      circle: function (x, y, r, a, heat) { // patlama alanı: döner kesik çizgi, gerilimde kızarır
        if (a <= 0) return;
        g.save(); g.globalAlpha *= a;
        g.fillStyle = 'rgba(255,' + Math.round(200 - 130 * heat) + ',74,' + (0.1 + 0.16 * heat) + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        g.strokeStyle = heat > 0.5 ? '#FF6B57' : GOLD; g.lineWidth = 3.5; g.lineCap = 'round'; g.setLineDash([10, 9]); g.lineDashOffset = -t * (30 + 90 * heat);
        g.stroke(); g.restore();
      },
      spark: function (x, y, u, c) { // vuruş kıvılcımları: çizgi çizgi saçılır
        if (u <= 0 || u >= 1) return;
        var e = 1 - Math.pow(1 - u, 3);
        g.save(); g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = 4 * (1 - u);
        for (var i = 0; i < 9; i++) {
          var a = i / 9 * TAU + 0.35, r0 = 14 + 34 * e, len = 14 * (1 - u) + 1;
          g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * (r0 + len), y + Math.sin(a) * (r0 + len)); g.stroke();
        }
        g.restore();
      },
      ring: function (x, y, u, to) { // şok dalgası
        if (u <= 0 || u >= 1) return;
        g.strokeStyle = 'rgba(255,246,228,' + (1 - u) + ')'; g.lineWidth = 9 * (1 - u) + 0.5;
        g.beginPath(); g.arc(x, y, 8 + (to - 8) * (1 - Math.pow(1 - u, 3)), 0, TAU); g.stroke();
      },
      glow: function (x, y, r, rgb, a) {
        if (a <= 0 || r <= 0) return;
        var f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, 'rgba(' + rgb + ',' + Math.min(1, a) + ')'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      },
      shatter: function (p, fx, fy, d) { // parça dilimlere ayrılıp (fx, fy)'den uzağa savrulur
        if (d < 0 || d > 1) return;
        var c = p.type === 'b' ? INK : p.type === 'n' ? env.kit.color(p.col) : p.type === 'h' ? '#8D93AD' : PAPER;
        var away = Math.atan2(p.y - fy, p.x - fx), push = 1 - Math.pow(1 - d, 2), size = (p.r || 15) * (1 - d * 0.75);
        g.save(); g.globalAlpha *= 1 - smooth((d - 0.6) / 0.4);
        for (var i = 0; i < 5; i++) {
          var a = i / 5 * TAU + p.x, dir = away + (i - 2) * 0.42, v = 62 + (i * 37 + p.y | 0) % 48;
          g.save();
          g.translate(p.x + Math.cos(a) * 7 + Math.cos(dir) * v * push, p.y + Math.sin(a) * 7 + Math.sin(dir) * v * push + 85 * d * d);
          g.rotate(a + d * (i % 2 ? 9 : -7));
          g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(size * 0.8, 0); g.lineTo(-size * 0.45, size * 0.55); g.lineTo(-size * 0.3, -size * 0.6); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }
        g.restore();
        if (d < 0.14) k.disc(p.x, p.y, (p.r || 15) * (1 + d * 4), 'rgba(255,246,228,' + (1 - d / 0.14) + ')');
      },
      explode: function (x, y, u, r) { // parlama, ateş topu, şok dalgaları, duman
        if (u < 0 || u > 1.3) return;
        var T = this;
        for (var i = 0; i < 8; i++) { // duman
          var v = clamp((u - 0.12) / 1.1), a = i / 8 * TAU + 0.4, d = 16 + r * 0.55 * (1 - Math.pow(1 - v, 2));
          if (v > 0 && v < 1) k.disc(x + Math.cos(a) * d, y + Math.sin(a) * d - 24 * v, (9 + (i % 3) * 4) * (1 - v * 0.6), 'rgba(58,52,84,' + 0.6 * (1 - v) + ')');
        }
        var f = u / 0.55;
        if (f < 1) {
          var size = r * 0.72 * back(clamp(f * 2.2)), fade = 1 - smooth((f - 0.45) / 0.55);
          g.save(); g.globalAlpha *= fade;
          [[1, '#E5432F'], [0.76, '#FF8A3D'], [0.52, '#FFD24A'], [0.28, PAPER]].forEach(function (layer, n) {
            g.fillStyle = layer[1]; g.beginPath();
            for (var j = 0; j <= 18; j++) { var a = j / 18 * TAU + n * 0.3, rr = size * layer[0] * (j % 2 ? 0.74 : 1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
            g.closePath(); g.fill();
          });
          g.restore();
        }
        T.glow(x, y, r * 1.5, '255,236,190', 0.95 * (1 - u / 0.3));
        T.ring(x, y, u / 0.5, r * 1.05); T.ring(x, y, (u - 0.12) / 0.55, r * 1.3);
        T.spark(x, y, u / 0.6, GOLD);
      },
      boomText: function (s, x, y, u) { // zıplayarak beliren büyük sayı
        if (u < 0 || u > 1.1) return;
        var z = back(clamp(u / 0.28));
        g.save(); g.globalAlpha *= 1 - smooth((u - 0.75) / 0.35); g.translate(x, y - 16 * smooth(u)); g.scale(z, z); g.rotate(-0.08);
        g.font = '900 30px ' + env.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.lineWidth = 7; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.fillStyle = PAPER; g.fillText(s, 0, 0); g.restore();
      },
      comet: function (path, u) { // kuyruklu top
        if (u < 0) return;
        for (var i = 7; i > 0; i--) { var q = path(Math.max(0, u - i * 0.022)); k.disc(q.x, q.y, 8.5 - i * 0.8, 'rgba(255,246,228,' + (0.55 - i * 0.06) + ')'); }
        var p = path(u); k.orb(p.x, p.y, 9, u * 9);
      },
      shot: function (x0, y0, x1, y1, u) { // hızlanarak gelen top
        var self = this;
        self.comet(function (v) { var w = clamp(v / 0.6); w = w * w * (1.6 - 0.6 * w); return { x: mix(x0, x1, w), y: mix(y0, y1, w) }; }, clamp(u) * 0.6);
      },
      rise: function (s, x, y, u) { if (u <= 0 || u >= 1) return; g.save(); g.globalAlpha *= 1 - u * u; k.text(s, x, y - 30 * u, 17, PAPER); g.restore(); },
      coinPop: function (x, y, d) {
        if (d < 0 || d > 0.8) return;
        var cy = y - Math.sin(Math.min(1, d / 0.8) * Math.PI) * 44;
        g.save(); g.translate(x, cy); g.scale(Math.max(0.18, Math.abs(Math.cos(d * 11))), 1); k.disc(0, 0, 12.5, INK); k.coin(0, 0); g.restore();
      },
      catcher: function (x, y) {
        g.fillStyle = INK; k.round(x - 36, y - 2, 72, 22, 11); g.fill();
        g.fillStyle = PAPER; k.round(x - 36, y - 6, 72, 22, 11); g.fill(); k.text('+1', x, y + 6, 14, INK);
      }
    };
  }

  // odak: büyük halka özelliğin üstüne kapanır
  function lockOn(g) {
    var u = clamp((t - 0.1) / (IN + 0.15)), fade = dim() * clamp(u * 3);
    if (scene.ring !== false) {
      g.save(); g.globalAlpha = fade * 0.6; g.strokeStyle = PAPER; g.lineWidth = 2;
      g.beginPath(); g.arc(scene.x, scene.y, (scene.hole + 6) * (1 + 1.4 * Math.pow(1 - u, 3)), 0, TAU); g.stroke(); g.restore();
    }
    // sarı işaret nesnenin tam merkezine oturur: yaylanarak kilitlenir, bir kez atar, söner
    var gone = 1 - smooth((t - IN - 0.9) / 0.3);
    if (gone <= 0) return;
    var p = scene.mark || [scene.x, scene.y], v = clamp((t - 0.1) / (IN + 0.25)), end = p[2] || 25;
    var r = end + 110 * (1 - back(v)), turn = Math.pow(1 - v, 3) * 2.6, beat = clamp((t - IN - 0.35) / 0.4);
    g.save(); g.globalAlpha = fade * gone; g.strokeStyle = GOLD; g.lineWidth = 4; g.lineCap = 'round';
    for (var i = 0; i < 4; i++) { var a = i * TAU / 4 + TAU / 8 + turn; g.beginPath(); g.arc(p[0], p[1], Math.max(end - 4, r), a - 0.34, a + 0.34); g.stroke(); }
    if (beat > 0 && beat < 1) { g.globalAlpha *= 1 - beat; g.lineWidth = 3 * (1 - beat) + 0.5; g.beginPath(); g.arc(p[0], p[1], end + 18 * beat, 0, TAU); g.stroke(); }
    g.restore();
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
    var g = env.g(), k = env.kit, up = clamp((t - 0.35) / 0.5), a = up ? clamp(up * 2) : 0;
    if (out >= 0) a *= 1 - clamp(out / (OUT * 0.6));
    if (!a) return;
    g.font = '600 15px ' + env.FONT;
    var rows = wrap(g, scene.text, 260), h = 66 + rows.length * 20 + 62;
    var goalY = env.WH() * 0.36, y = Math.min(env.WH() - h - 62, goalY + scene.hole * scene.zoom + 18);
    function step(at, paint) { // kartın içi sırayla belirir
      var u = clamp((t - at) / 0.35); if (!u) return;
      g.save(); g.globalAlpha *= clamp(u * 2); g.translate(0, (1 - back(u)) * 16); paint(u); g.restore();
    }
    g.save(); g.globalAlpha = a; g.translate(180, y + (1 - back(up)) * 70);
    g.fillStyle = INK; k.round(-144, 7, 296, h, 28); g.fill();
    g.fillStyle = PAPER; k.round(-150, 0, 296, h, 28); g.fill();
    step(0.55, function (u) { g.translate(-2, 0); var z = 0.4 + 0.6 * back(u); g.scale(z, z); g.fillStyle = '#E5432F'; k.round(-32, -13, 64, 26, 13); g.fill(); k.text('YENİ', 0, 1, 13, PAPER); });
    step(0.62, function () { k.text(scene.title, -2, 38, 26, INK); });
    rows.forEach(function (r, i) { step(0.74 + i * 0.09, function () { k.text(r, -2, 70 + i * 20, 15, '#45445A', 'center', 600); }); });
    var cy = 70 + rows.length * 20 + 6, n = scene.chips.length, cw = Math.min(150, (268 - (n - 1) * 6) / n), x = -2 - (n * cw + (n - 1) * 6) / 2;
    scene.chips.forEach(function (c, i) {
      var cx = x + i * (cw + 6);
      step(1.0 + i * 0.09, function () {
        g.fillStyle = '#EDE4D2'; k.round(cx, cy, cw, 38, 13); g.fill();
        k.text(c[0].toLocaleUpperCase('tr-TR'), cx + cw / 2, cy + 12, 9, '#8A8377');
        k.text(c[1], cx + cw / 2, cy + 27, 13, INK);
      });
    });
    goAt = { x: 178, y: y + h + 32 };
    if (out < 0) step(1.25, function () {
      var z = 1 + Math.sin(t * 4) * 0.03;
      g.translate(-2, h + 32); g.scale(z, z);
      g.fillStyle = GOLD; k.round(-74, -19, 148, 38, 19); g.fill();
      k.text('Devam  ›', 0, 1, 16, INK);
    });
    g.restore();
  }

  return {
    active: function () { return !!scene; },
    // "Devam" düğmesinin merkezi (ekran koordinatı); görünmüyorsa null
    button: function () { return scene && out < 0 && t >= 1.3 ? goAt : null; },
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
      (scene.sounds || []).forEach(function (s) { if (was < s[0] && now >= s[0]) env.tone(s[1], s[2], 0.1, s[3]); });
    },
    tap: function () {
      if (!scene || out >= 0 || t < 0.7) return;
      mark(scene.id); env.tone(660, 0.08, 0.05);
      var cam = camera() || home(), sc = next();
      if (sc) start(sc, cam); else out = 0;
    },
    draw: function (place) { // place(cam): dünyayı kameraya göre ayarlar, place(null): ekrana döner
      if (!scene) return;
      var g = env.g(), cam = scene.stage ? goal(scene) : camera(), WH = env.WH();
      place(cam);
      var shade = g.createRadialGradient(scene.x, scene.y, scene.hole, scene.x, scene.y, scene.hole + 26);
      shade.addColorStop(0, 'rgba(20,20,43,0)'); shade.addColorStop(1, 'rgba(20,20,43,' + 0.84 * dim() + ')');
      var st = scene.stage;
      g.fillStyle = st ? 'rgba(20,20,43,' + 0.97 * dim() + ')' : shade; g.fillRect(-720, -WH, 1800, WH * 3);
      if (st) { // çerçeveli sahne: dışarı taşan hiçbir şey görünmez
        var hw = 150 / scene.zoom, hh = 135 / scene.zoom;
        g.save(); g.globalAlpha *= dim(); g.fillStyle = env.kit.color(0);
        env.kit.round(scene.x - hw, scene.y - hh, hw * 2, hh * 2, 22); g.fill(); g.clip();
      } else lockOn(g);
      // kapanırken parçalar yerli yerinde durur
      var k = tools();
      try {
        if (st) st.forEach(function (p) { if (scene.cast.indexOf(p) < 0) k.peg(p); });
        if (out >= 0) scene.cast.forEach(function (p) { k.peg(p); }); else scene.draw(k, local());
        if (st) g.restore();
        place(null);
        card(cam);
      } catch (e) { // gösteride hata olursa oyun donmasın: tanıtım atlanır
        console.error(e); mark(scene.id); scene = null; place(null); g.globalAlpha = 1;
      }
    }
  };
}
