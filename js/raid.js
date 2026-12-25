// Ara boss: 20'lik alanda bölümler arasına giren fırsat. Takvim + ilk boss (köstebek).
import { devOn } from './dev.js';
export var RAID = { area: 1, first: [24, 30], last: 36, gap: 4, chance: 0.2, tries: 3, ammo: 6, hits: 3, ready: false } /* ready: dövüş tamamlanınca true; o zamana kadar yalnız geliştirici modunda açılır */;
export var RAID_THEME = ['#5E9B3E', '#3F7229', '#FFC93C', '#FF6B57'];
export function raidLoad() { try { return JSON.parse(localStorage.getItem('sapan-raid')) || {}; } catch (e) { return {}; } }
export function raidStore(d) { if (!devOn()) try { localStorage.setItem('sapan-raid', JSON.stringify(d)); } catch (e) {} }
// n. bölüm ilk kez bitti: araya boss girsin mi? Girecekse hak hemen harcanır (çık-gir yeni hak vermez).
export function raidDue(n) {
  if (!RAID.ready || Math.floor((n - 1) / 20) !== RAID.area) return false;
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
var FUR = '#6E4A3A', FUR_D = '#4A2F27', FUR_L = '#8C6450', SKIN = '#F2A0A0', SOIL = '#8A5732', SOIL_D = '#5E371F', SOIL_L = '#B07A48';
var RUMBLE = 0.55, RISE = 0.42, STAY = 1.7, DIVE = 0.26, REST = 0.3;
function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function back(k) { return 1 + 2.9 * Math.pow(k - 1, 3) + 1.9 * Math.pow(k - 1, 2); }
function oval(g, x, y, rx, ry, c, line, a) { g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } }
function path(g, d, c, line) { g.beginPath(); d(); if (c) { g.fillStyle = c; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }
function rnd(i) { var v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); }

export function createMole(launchY, h) {
  var y0 = 208, gap = Math.min(100, (launchY - 118 - y0) / 3), holes = [], dirt = [], time = 0, t = 0, at = 5, prev = 5, mood = 0;
  for (var i = 0; i < 16; i++) { var r = i / 4 | 0; holes.push({ x: 180 + (i % 4 - 1.5) * (80 + r * 3), y: y0 + r * gap, s: 0.88 + r * 0.05 }); }
  function spray(o, n, power) {
    for (var i = 0; i < n; i++) { var a = -Math.PI * (0.12 + Math.random() * 0.76), v = power * (0.4 + Math.random() * 0.6);
      dirt.push({ x: o.x + Math.cos(a) * 24, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, floor: o.y + 4 + Math.random() * 14, r: 1.8 + Math.random() * 3.2, t: 0, c: [SOIL, SOIL_D, SOIL_L][i % 3] }); }
  }
  // köstebek: (0,0) delik ağzı, up: ne kadar dışarıda (0..1+)
  function mole(g, up, sx, sy, look, blink, laugh) {
    g.translate(0, (1 - up) * 70); g.scale(sx, sy);
    path(g, function () { g.moveTo(-27, 26); g.bezierCurveTo(-30, -22, -24, -56, 0, -57); g.bezierCurveTo(24, -56, 30, -22, 27, 26); g.closePath(); }, FUR, 3);
    path(g, function () { g.moveTo(14, -50); g.bezierCurveTo(26, -34, 27, -8, 24, 20); g.lineTo(13, 20); g.bezierCurveTo(19, -8, 20, -30, 14, -50); }, FUR_D);
    var f = look * 5;
    oval(g, f, -17, 17, 14, FUR_L);
    [-1, 1].forEach(function (m) {
      var ex = f + m * 10, ey = -33;
      if (blink || laugh) path(g, function () { g.moveTo(ex - 4, ey); g.quadraticCurveTo(ex, ey + (laugh ? -5 : 3), ex + 4, ey); }, null, 2.4);
      else { oval(g, ex, ey, 3.6, 4.2, INK); oval(g, ex + 1.2 + look, ey - 1.5, 1.3, 1.3, PAPER); }
      path(g, function () { g.moveTo(ex - m * 5, ey - 9); g.lineTo(ex + m * 6, ey - 6); }, null, 3.2); // çatık kaş
      for (var w = 0; w < 3; w++) path(g, function () { g.moveTo(f + m * 8, -19 + w * 3); g.quadraticCurveTo(f + m * 20, -22 + w * 4, f + m * 31, -23 + w * 7 + Math.sin(time * 9 + w) * 0.8); }, null, 1);
    });
    if (laugh) { oval(g, f, -10, 9, 6 + Math.sin(time * 30) * 1.5, '#5A1330', 2); }
    path(g, function () { g.rect(f - 5, -15, 10, 8); g.moveTo(f, -15); g.lineTo(f, -7); }, PAPER, 1.6);
    var tw = 1 + Math.sin(time * 14) * 0.05;
    oval(g, f * 1.3, -23, 9 * tw, 7 / tw, SKIN, 2.4); oval(g, f * 1.3 - 3, -25.5, 2.6, 1.7, '#FFD3CF');
    // ezik madenci bareti ve feneri
    g.save(); g.translate(f * 0.4, -47); g.rotate(-0.09 + look * 0.05);
    path(g, function () { g.moveTo(-23, 2); g.bezierCurveTo(-23, -22, -7, -24, -1, -22); g.lineTo(3, -18); g.lineTo(8, -21); g.bezierCurveTo(20, -18, 23, -8, 23, 2); g.closePath(); }, '#F5B92E', 3);
    path(g, function () { g.moveTo(-17, -5); g.quadraticCurveTo(-16, -16, -8, -18); }, null, 0); g.strokeStyle = '#FFE08A'; g.lineWidth = 3.5; g.stroke();
    path(g, function () { g.rect(-27, 0, 54, 6); }, '#D8951A', 2.5);
    oval(g, 0, -8, 8.5, 8.5, '#8E96B5', 2.5); oval(g, 0, -8, 5, 5, '#FFF3B0'); oval(g, -1.5, -9.5, 1.6, 1.6, '#FFFFFF');
    g.restore();
  }
  function paw(g, m, k) {
    g.save(); g.translate(m * 24, 3); g.scale(k * m, k); g.rotate(0.15);
    [0, 1, 2].forEach(function (i) { path(g, function () { g.moveTo(-7 + i * 6, 1); g.lineTo(-5 + i * 7, 12); g.lineTo(-1 + i * 6, 2); }, PAPER, 1.6); });
    oval(g, 0, -1, 10, 7, SKIN, 2.4); g.restore();
  }
  function hole(g, o, i) {
    var mine = i === at, shake = mine && t < RUMBLE ? Math.sin(t * 75) * 2.4 * (t / RUMBLE) : 0;
    g.save(); g.translate(o.x + shake, o.y); g.scale(o.s, o.s);
    oval(g, 0, 7, 40, 17, 'rgba(20,20,43,.16)');
    oval(g, 0, 2, 37, 16, SOIL, 2.5);
    for (var c = 0; c < 9; c++) { var a = c / 9 * TAU + rnd(i * 20 + c); oval(g, Math.cos(a) * 34, 2 + Math.sin(a) * 14, 4 + rnd(i + c) * 3.5, 3 + rnd(c + i * 3) * 2, c % 3 ? SOIL : SOIL_L, 1.6); }
    oval(g, 0, 0, 28, 10.5, SOIL_D, 2); oval(g, 0, 2, 24, 8, '#22130D');
    if (mine) {
      var u = t - RUMBLE, d = u - RISE - STAY, up = 0, sx = 1, sy = 1;
      if (u > 0 && d < 0) { var k = clamp(u / RISE); up = back(k); sy = 1 + Math.sin(k * Math.PI) * 0.16 + (k === 1 ? Math.sin(u * 4) * 0.018 : 0); sx = 2 - sy; }
      else if (d >= 0) { var q = clamp(d / DIVE); up = q < 0.3 ? 1 + q * 0.3 : 1.09 * (1 - Math.pow((q - 0.3) / 0.7, 2)); sy = q < 0.3 ? 1 - q * 0.5 : 0.85 + q * 0.3; sx = 2 - sy; }
      if (up > 0.02) {
        g.save(); path(g, function () { g.moveTo(-34, -130); g.lineTo(34, -130); g.lineTo(34, 0); g.lineTo(28, 0); g.ellipse(0, 0, 28, 10.5, 0, 0, Math.PI); g.lineTo(-34, 0); g.closePath(); }); g.clip();
        var look = u < RISE + 0.25 ? 0 : Math.max(-1, Math.min(1, Math.sin((u - RISE - 0.25) * 4.2) * 1.7));
        var laugh = mood && u > RISE + 0.6 && d < 0;
        g.translate(0, laugh ? Math.abs(Math.sin(u * 16)) * -3 : 0);
        mole(g, up, sx, sy, laugh ? 0 : look, u % 1.1 > 0.98, laugh); g.restore();
      }
    }
    // ön toprak dudağı köstebeğin önünde kalır
    path(g, function () { g.ellipse(0, 0, 28, 10.5, 0, 0, Math.PI); g.ellipse(0, 2, 37, 16, 0, Math.PI, 0, true); g.closePath(); }, SOIL);
    path(g, function () { g.ellipse(0, 0, 28, 10.5, 0, 0.05, Math.PI - 0.05); }, null, 2.2);
    for (var p = 0; p < 4; p++) oval(g, -21 + p * 14, 11 + (p === 1 || p === 2 ? 3 : 0), 4.5, 3, p % 2 ? SOIL_L : SOIL_D);
    if (mine) { var w = clamp((t - RUMBLE - RISE * 0.7) / 0.18) * (1 - clamp((t - RUMBLE - RISE - STAY) / 0.1)); if (w > 0) { paw(g, -1, back(w)); paw(g, 1, back(w)); } }
    g.restore();
  }
  return {
    busy: function () { return true; }, ready: function () { return time > 0.3; }, mark: function () { return null; },
    left: function () { return 1; }, bars: function () { return []; }, state: function () { return {}; }, restore: function () {},
    shotEnd: function () {}, hits: function () { return false; }, collide: function () {}, intro: function () {},
    update: function (dt) {
      var was = t; time += dt; t += dt;
      var o = holes[at], cross = function (x) { return was < x && t >= x; };
      if (cross(0.2) || cross(0.4)) { spray(o, 3, 80); h.tone(70, 0.12, 0.1, 'sine'); }
      if (cross(RUMBLE)) { spray(o, 20, 250); h.shake(5); h.tone(180, 0.18, 0.12, 'triangle'); }
      if (cross(RUMBLE + RISE + STAY + DIVE * 0.8)) { spray(o, 10, 130); h.tone(110, 0.15, 0.1, 'sine'); }
      if (t > RUMBLE + RISE + STAY + DIVE + REST) { prev = at; do at = Math.random() * 16 | 0; while (at === prev); t = 0; mood = Math.random() < 0.3; }
      dirt.forEach(function (d) { d.t += dt; if (d.y < d.floor || d.vy < 0) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } });
      dirt = dirt.filter(function (d) { return d.t < 1; });
    },
    scenery: function (g) {
      var bottom = launchY + 200;
      g.fillStyle = RAID_THEME[0]; g.fillRect(-30, 112, 420, bottom);
      for (var i = 0; i < 12; i += 2) { g.fillStyle = 'rgba(255,246,228,.07)'; g.fillRect(-30, 112 + i * 62, 420, 62); }
      for (i = 0; i < 70; i++) { var x = rnd(i) * 360, y = 130 + rnd(i + 200) * (launchY - 90);
        path(g, function () { g.moveTo(x - 5, y - 4); g.lineTo(x - 2, y + 2); g.lineTo(x, y - 8); g.lineTo(x + 2, y + 2); g.lineTo(x + 6, y - 5); }); g.strokeStyle = RAID_THEME[1]; g.lineWidth = 1.8; g.stroke();
        if (i % 11 === 0) { for (var p = 0; p < 5; p++) oval(g, x + 12 + Math.cos(p * 1.256) * 3.5, y + Math.sin(p * 1.256) * 3.5, 2.6, 2.6, PAPER); oval(g, x + 12, y, 2, 2, '#FFC93C'); } }
    },
    draw: function (g) {
      // yer altından bir sonraki deliğe ilerleyen tünel kabartısı
      var a = holes[prev], b = holes[at], k = clamp(t / RUMBLE);
      if (a !== b && t < RUMBLE + 0.8) {
        g.save(); g.globalAlpha = 1 - clamp((t - RUMBLE) / 0.8);
        for (var i = 0; i <= 18 * k; i++) { var f = i / 18; oval(g, a.x + (b.x - a.x) * f + Math.sin(i * 2.3) * 4, a.y + (b.y - a.y) * f + Math.cos(i * 1.7) * 3, 9, 5.5, i % 3 ? SOIL : SOIL_L, 1.2); }
        g.restore();
      }
      holes.forEach(function (o, i) { hole(g, o, i); });
      dirt.forEach(function (d) { g.globalAlpha = 1 - clamp((d.t - 0.7) / 0.3); oval(g, d.x, d.y, d.r, d.r * 0.85, d.c, 1); });
      g.globalAlpha = 1;
    }
  };
}
