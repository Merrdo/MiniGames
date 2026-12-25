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
var RUMBLE = 0.55, RISE = 0.42, STAY = 2, DIVE = 0.26, REST = 0.3;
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
  function mole(g, up, sx, sy, look, blink, laugh, dizzy, bare) {
    g.translate(0, (1 - up) * 70); g.scale(sx, sy);
    path(g, function () { g.moveTo(-27, 26); g.bezierCurveTo(-30, -22, -24, -56, 0, -57); g.bezierCurveTo(24, -56, 30, -22, 27, 26); g.closePath(); }, FUR, 3);
    path(g, function () { g.moveTo(14, -50); g.bezierCurveTo(26, -34, 27, -8, 24, 20); g.lineTo(13, 20); g.bezierCurveTo(19, -8, 20, -30, 14, -50); }, FUR_D);
    var f = look * 5;
    oval(g, f, -17, 17, 14, FUR_L);
    [-1, 1].forEach(function (m) {
      var ex = f + m * 10, ey = -33;
      if (dizzy) { path(g, function () { for (var j = 0; j < 26; j++) { var an = j * 0.55 + time * 11 * m, rr = j * 0.23; g[j ? 'lineTo' : 'moveTo'](ex + Math.cos(an) * rr, ey + Math.sin(an) * rr); } }, null, 1.5); }
      else if (blink || laugh) path(g, function () { g.moveTo(ex - 4, ey); g.quadraticCurveTo(ex, ey + (laugh ? -5 : 3), ex + 4, ey); }, null, 2.4);
      else { oval(g, ex, ey, 3.6, 4.2, INK); oval(g, ex + 1.2 + look, ey - 1.5, 1.3, 1.3, PAPER); }
      path(g, function () { g.moveTo(ex - m * 5, ey - 9); g.lineTo(ex + m * 6, ey - 6); }, null, 3.2); // çatık kaş
      for (var w = 0; w < 3; w++) path(g, function () { g.moveTo(f + m * 8, -19 + w * 3); g.quadraticCurveTo(f + m * 20, -22 + w * 4, f + m * 31, -23 + w * 7 + Math.sin(time * 9 + w) * 0.8); }, null, 1);
    });
    if (dizzy) oval(g, f + 7, -4, 4.5, 7, '#E8677A', 1.8, -0.4);
    if (laugh) { oval(g, f, -10, 9, 6 + Math.sin(time * 30) * 1.5, '#5A1330', 2); }
    path(g, function () { g.rect(f - 5, -15, 10, 8); g.moveTo(f, -15); g.lineTo(f, -7); }, PAPER, 1.6);
    var tw = 1 + Math.sin(time * 14) * 0.05;
    oval(g, f * 1.3, -23, 9 * tw, 7 / tw, SKIN, 2.4); oval(g, f * 1.3 - 3, -25.5, 2.6, 1.7, '#FFD3CF');
    if (!bare) { g.save(); g.translate(f * 0.4, -47); g.rotate(-0.09 + look * 0.05 + (dizzy ? Math.sin(time * 7) * 0.22 : 0)); helmet(g); g.restore(); }
  }
  function helmet(g) {
    path(g, function () { g.moveTo(-23, 2); g.bezierCurveTo(-23, -22, -7, -24, -1, -22); g.lineTo(3, -18); g.lineTo(8, -21); g.bezierCurveTo(20, -18, 23, -8, 23, 2); g.closePath(); }, '#F5B92E', 3);
    path(g, function () { g.moveTo(-17, -5); g.quadraticCurveTo(-16, -16, -8, -18); }, null, 0); g.strokeStyle = '#FFE08A'; g.lineWidth = 3.5; g.stroke();
    path(g, function () { g.rect(-27, 0, 54, 6); }, '#D8951A', 2.5);
    oval(g, 0, -8, 8.5, 8.5, '#8E96B5', 2.5); oval(g, 0, -8, 5, 5, '#FFF3B0'); oval(g, -1.5, -9.5, 1.6, 1.6, '#FFFFFF');
  }
  function paw(g, m, k) {
    g.save(); g.translate(m * 24, 3); g.scale(k * m, k); g.rotate(0.15);
    [0, 1, 2].forEach(function (i) { path(g, function () { g.moveTo(-7 + i * 6, 1); g.lineTo(-5 + i * 7, 12); g.lineTo(-1 + i * 6, 2); }, PAPER, 1.6); });
    oval(g, 0, -1, 10, 7, SKIN, 2.4); g.restore();
  }
  function blade(g, x, y, len, lean, c, w) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3 + lean * 0.3, y - len * 0.6, x + lean, y - len); g.quadraticCurveTo(x + w * 0.6 + lean * 0.2, y - len * 0.5, x + w, y); g.fillStyle = c; g.fill(); }
  function tuft(g, x, y, k, seed) { for (var j = 0; j < 5; j++) blade(g, x + (j - 2) * 2.6 * k, y + rnd(seed + j) * 2, (6 + rnd(seed + j * 7) * 8) * k, (j - 2) * 2.4 * k, ['#3F7A2C', '#4E8F33', '#8CC152'][(seed + j) % 3], 1.7 * k); }
  var yard = null;
  function paintYard() {
    var H = launchY + 220, c = document.createElement('canvas'); c.width = 1260; c.height = (H - 100) * 3;
    var g = c.getContext('2d'), i, j, x, y; g.scale(3, 3); g.translate(30, -100);
    var sun = g.createLinearGradient(0, 130, 360, H); sun.addColorStop(0, '#7DB548'); sun.addColorStop(0.55, '#5F9E3A'); sun.addColorStop(1, '#447D2E');
    g.fillStyle = sun; g.fillRect(-30, 100, 420, H);
    g.fillStyle = 'rgba(255,246,190,.07)'; for (i = -1; i < 8; i++) for (j = 0; j < 16; j++) if ((i + j) % 2) g.fillRect(i * 60, 150 + j * 60, 60, 60);
    for (i = 0; i < 1100; i++) { x = -30 + rnd(i) * 420; y = 150 + rnd(i + 3000) * (H - 150); blade(g, x, y, 3 + rnd(i + 7) * 4, rnd(i + 9) * 4 - 2, i % 3 ? 'rgba(40,90,30,.35)' : 'rgba(200,230,120,.4)', 0.9); }
    holes.forEach(function (o) { var r = g.createRadialGradient(o.x, o.y + 4, 14, o.x, o.y + 4, 54); r.addColorStop(0, 'rgba(150,100,55,.8)'); r.addColorStop(1, 'rgba(150,100,55,0)'); g.save(); g.translate(0, o.y * 0.45); g.scale(1, 0.55); g.translate(0, 4); g.fillStyle = r; g.beginPath(); g.arc(o.x, o.y - 4, 54, 0, TAU); g.fill(); g.restore(); });
    // arkada çalılar ve ahşap çit
    for (i = 0; i < 22; i++) oval(g, -30 + i * 20, 128 + rnd(i) * 9, 19, 17, i % 2 ? '#2F5E27' : '#3A7030');
    [134, 153].forEach(function (ry) { g.fillStyle = '#8B5A33'; g.fillRect(-30, ry, 420, 6); g.fillStyle = '#B98452'; g.fillRect(-30, ry, 420, 2); });
    for (i = 0; i < 17; i++) { x = -22 + i * 25; var top = 122 + rnd(i + 40) * 5;
      g.fillStyle = 'rgba(20,35,10,.25)'; g.fillRect(x + 3, 134, 13, 36);
      path(g, function () { g.moveTo(x, 165); g.lineTo(x, top + 7); g.lineTo(x + 7, top); g.lineTo(x + 14, top + 7); g.lineTo(x + 14, 165); g.closePath(); }, '#C9955F', 1.6);
      g.fillStyle = '#E0B47C'; g.fillRect(x + 2, top + 8, 3, 150 - top); oval(g, x + 8, 137, 1.6, 1.6, '#4A2F1C'); oval(g, x + 8, 156, 1.6, 1.6, '#4A2F1C'); }
    for (i = 0; i < 40; i++) tuft(g, -25 + i * 10.5, 168 + rnd(i + 60) * 4, 1, i);
    // çimen öbekleri, çiçekler, taşlar (deliklerden uzakta)
    for (i = 0; i < 90; i++) { x = -15 + rnd(i + 11) * 390; y = 180 + rnd(i + 500) * (H - 200);
      if (holes.some(function (o) { return Math.hypot(o.x - x, (o.y - y) * 1.6) < 55; })) continue;
      if (i % 9 === 0) { oval(g, x + 1, y + 2, 8, 4, 'rgba(20,35,10,.25)'); oval(g, x, y, 7, 4.5, '#A9AD9C', 1.3); oval(g, x - 2, y - 1.5, 3, 1.4, '#D4D6C6'); }
      else { tuft(g, x, y, 0.9 + rnd(i) * 0.4, i); if (i % 7 === 0) for (j = 0; j < 3; j++) { var fx = x + j * 9 - 9, fy = y - 9 - rnd(i + j) * 6, col = i % 2 ? '#FFF6E4' : '#F7A8C4'; for (var p = 0; p < 5; p++) oval(g, fx + Math.cos(p * 1.256) * 2.8, fy + Math.sin(p * 1.256) * 2.8, 2.3, 2.3, col); oval(g, fx, fy, 1.8, 1.8, '#F5B92E'); } }
    }
    // havuç sırası
    for (i = 0; i < 4; i++) { x = 262 + i * 24; y = launchY - 30 + (i % 2) * 3;
      oval(g, x, y + 4, 13, 6, '#7A4C2C'); oval(g, x, y, 6.5, 5, '#F2852B', 1.5); path(g, function () { g.moveTo(x - 3, y); g.lineTo(x + 1, y + 1); }, null, 1);
      for (j = -1; j < 2; j++) blade(g, x + j * 2, y - 3, 17 - Math.abs(j) * 4, j * 8, j ? '#3F8A2E' : '#62AD3C', 2.6); }
    // toprağa saplı kürek
    g.save(); g.translate(30, launchY - 22); g.rotate(-0.28);
    oval(g, 0, 12, 17, 7, '#7A4C2C'); g.fillStyle = '#B98452'; g.fillRect(-3.5, -50, 7, 44); g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(-3.5, -50, 7, 44);
    path(g, function () { g.rect(-11, -60, 22, 10); }, '#D9543F', 2); path(g, function () { g.moveTo(-12, -7); g.lineTo(12, -7); g.lineTo(10, 11); g.lineTo(-10, 11); g.closePath(); }, '#AEB6C9', 2); g.fillStyle = '#E3E8F2'; g.fillRect(-8, -4, 4, 12); g.restore();
    var v = g.createRadialGradient(180, launchY * 0.55, 160, 180, launchY * 0.55, 520); v.addColorStop(0, 'rgba(10,30,5,0)'); v.addColorStop(1, 'rgba(10,30,5,.4)'); g.fillStyle = v; g.fillRect(-30, 100, 420, H);
    return c;
  }
  var ko = null;
  function up() { var u = t - RUMBLE; return u <= 0 ? 0 : u < RISE + STAY ? back(clamp(u / RISE)) : 1 - clamp((u - RISE - STAY) / DIVE); }
  function target() { var o = holes[at]; return { x: o.x, y: o.y - 30 * o.s }; }
  function touches(x, y, r) { var m = target(); return !ko && up() > 0.6 && Math.hypot(x - m.x, y - m.y) < 25 * holes[at].s + r; }
  function next() { prev = at; do at = Math.random() * 16 | 0; while (at === prev); t = 0; ko = null; mood = Math.random() < 0.3; }
  function stars(g, y, a) {
    g.save(); g.globalAlpha = a;
    for (var i = 0; i < 4; i++) { var an = time * 6 + i * TAU / 4, x = Math.cos(an) * 29, sy = y + Math.sin(an) * 8, r = 6 + Math.sin(an) * 1.5;
      path(g, function () { for (var j = 0; j < 10; j++) { var q = j * TAU / 10 + time * 3, d = j % 2 ? r * 0.45 : r; g[j ? 'lineTo' : 'moveTo'](x + Math.cos(q) * d, sy + Math.sin(q) * d); } g.closePath(); }, '#FFD23F', 1.6); }
    g.restore();
  }
  function knocked(g) {
    var k = ko.t, d = k - 1.1, hit = 1 - clamp(k / 0.2), sway = Math.sin(k * 8) * 0.13;
    if (ko.fall && d > 0) { // bayılıp yana devrilir, sonra ayağından içeri çekilir
      var f = clamp(d / 0.4), drag = clamp((d - 1.3) / 0.4), bump = f === 1 ? Math.abs(Math.sin((d - 0.4) * 14)) * Math.max(0, 0.2 - (d - 0.4)) : 0;
      g.save(); g.translate(ko.dir * 10 * f * (1 - drag), -7 * f * (1 - drag) + drag * 14); g.rotate(ko.dir * (f * f * 1.45 - bump)); g.scale(1 - drag, 1 - drag);
      oval(g, 0, 3, 26, 11, FUR, 3); oval(g, -13, 12, 8, 5, SKIN, 2); oval(g, 13, 12, 8, 5, SKIN, 2);
      g.translate(0, -5); g.beginPath(); g.rect(-45, -90, 90, 100); g.clip(); mole(g, 1, 1, 1, 0, false, false, true, true); g.restore();
      var hk = clamp(d / 0.55); g.save(); g.globalAlpha = 1 - drag; g.translate(-ko.dir * 38 * hk, -47 + 52 * hk * hk - Math.sin(hk * Math.PI) * 34); g.rotate(-ko.dir * hk * TAU); helmet(g); g.restore();
      stars(g, -20, clamp(f * 2 - 1) * (1 - drag)); return;
    }
    var s = ko.fall ? 0 : clamp(d / 0.7);
    g.save(); g.beginPath(); g.moveTo(-60, -140); g.lineTo(60, -140); g.lineTo(60, 0); g.lineTo(28, 0); g.ellipse(0, 0, 28, 10.5, 0, 0, Math.PI); g.lineTo(-60, 0); g.closePath(); g.clip();
    g.rotate(sway * (1 - hit) + s * Math.sin(d * 16) * 0.2);
    mole(g, 1 - s * s, (1 + hit * 0.28) * (1 - s * Math.abs(Math.sin(d * 11)) * 0.25), 1 - hit * 0.25, sway * 4, false, false, true, false); g.restore();
    stars(g, -64 + s * s * 60, clamp(k * 6) * (1 - s));
    if (hit > 0) { g.save(); g.globalAlpha = hit; path(g, function () { for (var j = 0; j < 16; j++) { var q = j * TAU / 16, r = (j % 2 ? 12 : 30) * (1.3 - hit * 0.3); g[j ? 'lineTo' : 'moveTo'](Math.cos(q) * r, -34 + Math.sin(q) * r); } g.closePath(); }, PAPER, 2); g.restore(); }
  }
  function hole(g, o, i) {
    var mine = i === at, shake = mine && t < RUMBLE ? Math.sin(t * 75) * 2.4 * (t / RUMBLE) : 0, c, a;
    g.save(); g.translate(o.x + shake, o.y); g.scale(o.s, o.s);
    oval(g, 2, 8, 42, 18, 'rgba(30,45,10,.28)');
    oval(g, 0, 2, 39, 17, '#6B4226');
    for (c = 0; c < 17; c++) { a = c / 17 * TAU; var cx = Math.cos(a) * (32 + rnd(i * 30 + c) * 4), cy = 1 + Math.sin(a) * 13.5, r = 4.5 + rnd(i + c * 5) * 3.5; oval(g, cx, cy + 1.5, r, r * 0.68, '#5A3520'); oval(g, cx, cy, r, r * 0.66, c % 4 ? SOIL : '#9C6A3E'); oval(g, cx - r * 0.25, cy - r * 0.25, r * 0.45, r * 0.22, 'rgba(255,214,160,.35)'); }
    oval(g, 0, 0, 28, 10.5, SOIL_D);
    var pit = g.createLinearGradient(0, -9, 0, 11); pit.addColorStop(0, '#120906'); pit.addColorStop(1, '#4A2B1A'); oval(g, 0, 0.5, 26, 9.5, pit);
    if (mine && ko) knocked(g);
    else if (mine && up() > 0.02) {
      var u = t - RUMBLE, k = clamp(u / RISE), d = u - RISE - STAY, sy = d < 0 ? 1 + Math.sin(k * Math.PI) * 0.16 : 1;
      var look = u < RISE + 0.25 ? 0 : Math.max(-1, Math.min(1, Math.sin((u - RISE - 0.25) * 4.2) * 1.7)), laugh = mood && u > RISE + 0.6 && d < 0;
      g.save(); path(g, function () { g.moveTo(-34, -130); g.lineTo(34, -130); g.lineTo(34, 0); g.lineTo(28, 0); g.ellipse(0, 0, 28, 10.5, 0, 0, Math.PI); g.lineTo(-34, 0); g.closePath(); }); g.clip();
      g.translate(0, laugh ? Math.abs(Math.sin(u * 16)) * -3 : 0); mole(g, up(), 2 - sy, sy, laugh ? 0 : look, u % 1.1 > 0.98, laugh); g.restore();
    }
    if (!(mine && ko && ko.fall && ko.t > 1.1)) {
      path(g, function () { g.ellipse(0, 0, 28, 10.5, 0, 0, Math.PI); g.ellipse(0, 2, 39, 17, 0, Math.PI, 0, true); g.closePath(); }, SOIL);
      path(g, function () { g.ellipse(0, 0.5, 28, 10.5, 0, 0.08, Math.PI - 0.08); }); g.strokeStyle = '#C68E55'; g.lineWidth = 2.5; g.stroke();
      for (c = 0; c < 9; c++) { var px = -28 + c * 7, py = 12 + Math.sin(c / 8 * Math.PI) * 4 + rnd(i * 9 + c) * 2; oval(g, px, py, 3 + rnd(c + i) * 2.5, 2.4, c % 3 ? '#A8743F' : '#6B4226'); }
      tuft(g, -34, 13, 0.85, i); tuft(g, 33, 14, 0.75, i + 5); if (i % 3 === 0) tuft(g, 6, 21, 0.6, i + 2);
    }
    if (mine && !ko) { var w = clamp((t - RUMBLE - RISE * 0.7) / 0.18) * (1 - clamp((t - RUMBLE - RISE - STAY) / 0.1)); if (w > 0) { paw(g, -1, back(w)); paw(g, 1, back(w)); } }
    g.restore();
  }
  return {
    busy: function () { return time < 0.4; }, ready: function () { return time > 0.4; }, mark: function () { return null; },
    left: function () { return 1; }, bars: function () { return []; }, state: function () { return {}; }, restore: function () {},
    shotEnd: function () {}, hits: touches, intro: function () {},
    collide: function (b) {
      if (!touches(b.x, b.y, 9)) return;
      var m = target(), nx = b.x - m.x, ny = b.y - m.y, n = Math.hypot(nx, ny) || 1, dot = (b.vx * nx + b.vy * ny) / n;
      if (dot < 0) { b.vx -= 1.6 * dot * nx / n; b.vy -= 1.6 * dot * ny / n; }
      ko = { t: 0, fall: Math.random() < 0.5, dir: nx > 0 ? -1 : 1 };
      h.shake(10); h.tone(130, 0.18, 0.2, 'square'); h.tone(990, 0.3, 0.08, 'triangle', 0.1); h.tone(1320, 0.3, 0.07, 'triangle', 0.22); h.ring(m.x, m.y, PAPER, 56); h.spark(m.x, m.y, '#FFD23F', 12);
    },
    update: function (dt) {
      var was = t, o = holes[at]; time += dt;
      dirt.forEach(function (d) { d.t += dt; if (d.y < d.floor || d.vy < 0) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } });
      dirt = dirt.filter(function (d) { return d.t < 1; });
      if (ko) { var p = ko.t; ko.t += dt; if (ko.fall && p < 1.5 && ko.t >= 1.5) { spray({ x: o.x + ko.dir * 35, y: o.y }, 9, 110); h.tone(80, 0.2, 0.16, 'sine'); }
        if (ko.t > (ko.fall ? 2.9 : 1.9)) { spray(o, 10, 130); next(); } return; }
      t += dt;
      var cross = function (x) { return was < x && t >= x; };
      if (cross(0.2) || cross(0.4)) { spray(o, 3, 80); h.tone(70, 0.12, 0.1, 'sine'); }
      if (cross(RUMBLE)) { spray(o, 20, 250); h.shake(5); h.tone(180, 0.18, 0.12, 'triangle'); }
      if (cross(RUMBLE + RISE + STAY + DIVE * 0.8)) { spray(o, 10, 130); h.tone(110, 0.15, 0.1, 'sine'); }
      if (t > RUMBLE + RISE + STAY + DIVE + REST) next();
    },
    scenery: function (g) { if (!yard) yard = paintYard(); g.drawImage(yard, -30, 100, 420, yard.height / 3); },
    draw: function (g) {
      var a = holes[prev], b = holes[at], k = clamp(t / RUMBLE);
      if (a !== b && t < RUMBLE + 0.8) {
        g.save(); g.globalAlpha = 1 - clamp((t - RUMBLE) / 0.8);
        for (var i = 0; i <= 18 * k; i++) { var f = i / 18, x = a.x + (b.x - a.x) * f + Math.sin(i * 2.3) * 4, y = a.y + (b.y - a.y) * f + Math.cos(i * 1.7) * 3; oval(g, x, y + 2, 10, 6, '#5A3520'); oval(g, x, y, 9, 5, i % 3 ? SOIL : SOIL_L); }
        g.restore();
      }
      holes.forEach(function (o, i) { if (i !== at) hole(g, o, i); }); hole(g, holes[at], at); // devrilen köstebek komşuların üstünde kalır
      dirt.forEach(function (d) { g.globalAlpha = 1 - clamp((d.t - 0.7) / 0.3); oval(g, d.x, d.y, d.r, d.r * 0.85, d.c, 1); });
      g.globalAlpha = 1;
      // bahçede dolaşan kelebek
      var bx = 180 + Math.sin(time * 0.37) * 150, by = launchY - 85 + Math.sin(time * 1.1) * 28, w = Math.abs(Math.sin(time * 14));
      [-1, 1].forEach(function (m) { oval(g, bx + m * 5 * w, by - 2, 5.5 * w + 0.5, 6.5, '#FFB238', 1.2, m * 0.5); oval(g, bx + m * 4 * w, by + 5, 3.5 * w + 0.5, 4, '#FF7E5F', 1); }); oval(g, bx, by + 1, 1.4, 7, INK);
    }
  };
}
