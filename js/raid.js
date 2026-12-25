// Ara boss: 20'lik alanda bölümler arasına giren fırsat. Takvim + ilk boss (hırsız saksağan).
import { devOn } from './dev.js';
export var RAID = { area: 1, first: [24, 30], last: 36, gap: 4, chance: 0.2, tries: 3, ammo: 6, hits: 3 };
export var RAID_THEME = ['#1F6F6A', '#134B48', '#FFC93C', '#FF6B57'];
export function raidLoad() { try { return JSON.parse(localStorage.getItem('sapan-raid')) || {}; } catch (e) { return {}; } }
export function raidStore(d) { if (!devOn()) try { localStorage.setItem('sapan-raid', JSON.stringify(d)); } catch (e) {} }
// n. bölüm ilk kez bitti: araya boss girsin mi? Girecekse hak hemen harcanır (çık-gir yeni hak vermez).
export function raidDue(n) {
  if (Math.floor((n - 1) / 20) !== RAID.area) return false;
  var d = raidLoad(), f = RAID.first;
  if (!d.next) { d.next = f[0] + Math.floor(Math.random() * (f[1] - f[0] + 1)); raidStore(d); }
  var t = d.tries || 0;
  if (d.done || t >= RAID.tries || n > RAID.last) return false;
  if (t ? n < d.at + RAID.gap || Math.random() >= RAID.chance : n < d.next) return false;
  d.tries = t + 1; d.at = n; raidStore(d); return true;
}
export function raidState(max) { // afiş için
  var d = raidLoad();
  return d.done ? 'won' : max > RAID.last + 1 || d.tries >= RAID.tries ? 'gone' : d.tries ? 'fled' : 'hidden';
}
var TAU = Math.PI * 2, INK = '#14142B', PAPER = '#FFF6E4';
export function createMagpie(launchY, h) {
  var py = Math.max(250, launchY - 340), P = [[70, py], [290, py + 45], [180, py - 70]];
  var x = P[2][0], y = P[2][1], from = 2, to = 2, wait = 1.6, fly = 1, hits = 0, used = false, time = 0, card = 0, hurt = 0, cans = [];
  function hop() { from = to; to = (to + 1 + (Math.random() < 0.5 ? 1 : 0)) % 3; fly = 0; }
  function moveCans() { cans = [[118, py + 95, 0], [242, py + 115, 2.4]].map(function (c) { var a = Math.sin(time * 1.7 + c[2]) * 0.7; return { x: c[0] + Math.sin(a) * 70, y: c[1] - 70 + Math.cos(a) * 70, ax: c[0], ay: c[1] - 70 }; }); }
  moveCans();
  function bounce(b, cx, cy, r) {
    var dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy) || 1, R = r + 9;
    if (d >= R) return false;
    var nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny;
    b.x = cx + nx * R; b.y = cy + ny * R;
    if (v < 0) { b.vx -= 1.7 * v * nx; b.vy -= 1.7 * v * ny; }
    return true;
  }
  function ell(g, cx, cy, rx, ry, c, a) { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, a || 0, 0, TAU); g.fill(); }
  function line(g, ax, ay, bx, by, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  return {
    busy: function () { return card < 2.2; }, ready: function () { return card >= 2.2; }, mark: function () { return null; },
    left: function () { return RAID.hits - hits; },
    bars: function () { return [0, 1, 2].map(function (i) { return i < RAID.hits - hits ? 1 : 0; }); },
    state: function () { return { hits: hits }; }, restore: function (s) { hits = s && s.hits || 0; },
    shotEnd: function () { used = false; },
    hits: function (bx, by, r) { return Math.hypot(bx - x, by - y) < 22 + r || cans.some(function (c) { return Math.hypot(bx - c.x, by - c.y) < 13 + r; }); },
    collide: function (b) {
      cans.forEach(function (c) { if (bounce(b, c.x, c.y, 13)) h.tone(620, 0.06, 0.06, 'square'); });
      if (hits >= RAID.hits || !bounce(b, x, y, 22) || used) return;
      used = true; hits++; hurt = 0.5; h.shake(8); h.tone(880, 0.12, 0.1, 'sawtooth'); h.spark(x, y + 20, '#FFC93C', 14); h.ring(x, y, PAPER, 60);
      if (hits < RAID.hits) hop();
    },
    update: function (dt) {
      card += dt; time += dt; hurt = Math.max(0, hurt - dt); moveCans();
      if (hits >= RAID.hits) return;
      if (fly < 1) {
        fly = Math.min(1, fly + dt / (0.8 - hits * 0.12));
        var k = fly * fly * (3 - 2 * fly);
        x = P[from][0] + (P[to][0] - P[from][0]) * k; y = P[from][1] + (P[to][1] - P[from][1]) * k - Math.sin(k * Math.PI) * 60;
        if (fly === 1) wait = 1.7 - hits * 0.4;
      } else if (card > 2.2 && (wait -= dt) <= 0) hop();
    },
    scenery: function (g) {
      P.forEach(function (p, i) { var side = i === 1 ? 390 : i ? p[0] + 70 : -30; line(g, side, p[1] + 34, p[0] - (i === 1 ? 34 : -34), p[1] + 25, 9, '#5B3A29'); });
      cans.forEach(function (c) { line(g, c.ax, c.ay, c.x, c.y, 2, INK); ell(g, c.x, c.y, 13, 13, '#C3CCEA'); line(g, c.x - 8, c.y, c.x + 8, c.y, 3, '#7B86AD'); });
    },
    draw: function (g) {
      var face = fly < 1 && P[to][0] < P[from][0] ? -1 : 1, flap = fly < 1 ? Math.sin(time * 28) * 14 : 0;
      g.save(); g.translate(x + (hurt ? Math.sin(time * 70) * 4 : 0), y); g.scale(face, 1);
      line(g, -12, 4, -42, -10, 9, INK); ell(g, 0, 2, 22, 17, INK); ell(g, 3, 9, 14, 9, PAPER); ell(g, 15, -13, 13, 12, INK);
      ell(g, -4, -2 - flap, 15, 7, '#2D5BD0', -0.4 - flap / 30);
      line(g, 26, -13, 36, -9, 5, '#FFC93C'); ell(g, 19, -16, 4, 4, PAPER); ell(g, 20, -16, 2, 2, INK);
      if (hits < RAID.hits) { var s = Math.sin(time * 3) * 3; line(g, 0, 16, s, 30, 2, INK); ell(g, s, 41, 13, 13, '#C98A3E'); ell(g, s, 30, 6, 4, '#8A5A24'); ell(g, s, 42, 5, 5, '#FFC93C'); }
      g.restore();
    },
    intro: function (g, W, H, font) {
      if (card >= 2.2) return;
      g.save(); g.globalAlpha = Math.min(1, card * 4, (2.2 - card) * 3); g.fillStyle = INK; g.fillRect(-10, H * 0.55, W + 20, 100);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PAPER; g.font = '800 28px ' + font; g.fillText('Hırsız Saksağan!', W / 2, H * 0.55 + 36);
      g.font = '600 15px ' + font; g.fillStyle = '#FFC93C'; g.fillText('6 topta 3 kez vur, ganimeti al', W / 2, H * 0.55 + 70); g.restore();
    }
  };
}
