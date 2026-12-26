import { ICE_RULES, burst, fly, frostNew, drawCrystals, drawOrb, drawShell, shatterIce } from './ice.js';
import { MULTI, MR, addMachine, produce, drawMachine, drawShards, drawEject, loseCharge, shatter } from './multiplier.js';
import { sfx, tone as playTone, ctx, gameScene } from './audio.js';
import { devOn, resetAll } from './dev.js';
import { BOSS_THEME } from './boss.js';
import * as hunt from './hunt.js';
import { openShop, STALL } from './shop.js';
import { openWiki, BOOK } from './wiki.js';
import { LEVELS, SPECIAL } from './levels.js';
import { FIRE, blaze, torch, newHeat, drawRain } from './alev.js';
import { ITEMS as GOODS } from './catalog.js';
import { paintBall, paintIron, active, skin } from './skins.js';
import { pickTaunt, tauntGroup } from './taunts.js';
import { pickQuote } from './quotes.js';
import { RULES, weaken, blastPlan } from './rules.js';
import { createIntro } from './intro.js';
import { drawFire, drawBlade, FIRE_AT, HIT_AT } from './death.js';
import { BOSS_RULES } from './boss.js';
import { createWin } from './win.js';
export function createSapan(root, onExit, start, onHome) {
  var worn = skin(), catcher = active('catcher');

  var TAU = Math.PI * 2, WW = 360, GRAV = 620, BR = 9, IR = 11.5, STEP = 1 / 240;
  var FONT = 'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif';
  var INK = '#14142B', PAPER = '#FFF6E4';
  // zemin, gölge, hedef renkleri
  var THEMES = [
    ['#1780D0', '#0F62A6', '#FFC93C', '#FF6B57'],
    ['#0B7F70', '#076156', '#FFD166', '#FF7A8A'],
    ['#C7432F', '#9E3022', '#FFD24A', '#7FE0C3'],
    ['#6236B8', '#4A2791', '#5CE1C6', '#FFB03A'],
    ['#1E2A4A', '#121A31', '#FF5D73', '#59C3FF']
  ];

  // 101+: her 20 bölümlük bölge kendi 4 rengiyle döner (buzul, orman, gün batımı, alacakaranlık, gece)
  var ZONES = [['#0E5E8A','#08425F','#FFD45C','#FF6F91'],['#1B7A9E','#115670','#FFE08A','#FF7B54'],['#31558C','#213C66','#8CF0C8','#FF8A65'],['#245C6B','#17404B','#FFC857','#F76C9C'],['#1F6F43','#144D2E','#FFD23F','#FF7F50'],['#4E6B22','#354A15','#FFE066','#FF6B8B'],['#0F5C55','#093F3A','#F9C74F','#F9845B'],['#6B5B1E','#4A3E12','#7EE8D0','#FF7D66'],['#A34A16','#75330C','#FFE27A','#6FE7DD'],['#9C2F52','#6E1F39','#FFC15E','#7BDFF2'],['#8A3B2E','#61271E','#F6D860','#95E1A4'],['#7A2E6E','#561F4D','#FFD166','#64DFDF'],['#2D2466','#1D1747','#FFCB47','#FF5FA2'],['#44207A','#2E1456','#72F2B5','#FF9F45'],['#14345C','#0C223E','#F7E26B','#E66BFF'],['#3A2A57','#261B3B','#FFB84C','#4DD8E8'],['#23262F','#14161C','#FFD60A','#FF4D6D'],['#2B1B24','#190F15','#FF9E2C','#46D9FF'],['#102B2A','#081A19','#C6F25C','#FF6392'],['#1A1038','#0F0922','#4DF0FF','#FF4FB8']];
  var DEEP_HARD = ['#4A1030','#5C1F0A','#3F0D4F','#58101F','#2A0A0A'];
  var HARD = ['#6E121C', '#4C0A12', '#FFC247', '#F4533F']; // zor bölüm: koyu bordo

  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // Sert engelden düşen para. İleride şans sistemi coinChance()'e bağlanacak.
  var COIN_CHANCE = 0.10, COIN_VALUE = 5;
  var COIN_FLOOR = 30; // paranın çarptığı hiza: ekranın altından yükseklik (büyüt = yukarı)
  function coinChance() { return COIN_CHANCE; }
  // cüzdan kuralları (wiki de buradan okur): kalan top bonusu, puanın kaçta biri, üst sınırlar
  var ECON = { ball: 250, rate: [0.15, 0.2, 0.3], cap: 600, lose: 0.03, loseCap: 20, chain: { 5: 100, 10: 250, 15: 500 }, oldPart: 50, oldCap: 40, boss: 1000 };
  function isTarget(p) { return !p.dead && p.type === 'n'; } // sert engel, bomba ve bölücü şart değil

  var drops = [], walletT = 0, walletA = 0, hintAt = 0;
  var boss = null, raid = null, escaped = false, pegs = [], balls = [], bits = [], rings = [], fuses = [];
  var level = 1, ammo = 6, score = 0, shown = 0, best = load('sapan-best') || 0;
  var coins = devOn() ? Infinity : load('sapan-coins') || 0, bought = 0; // cüzdan ve bu bölümde alınan top
  var pending = load('sapan-stock') || 0, incoming = 0, flyers = [], shopping = false;
  var soundOn = !!load('sapan-sound'), combo = 0, comboT = 0, shake = 0, clock = 0;
  var irons = +load('sapan-iron') || 0, want = !!load('sapan-armed'); // balyoz top: çantadaki sayı, oyuncu takılı bıraktı mı
  var torches = +load('sapan-torch') || 0, wantT = false, heat = null, puffs = [];
  function torchOn() { return torches > 0 && (wantT || (ammo <= 0 && !irons)); }
  function puff(x, y) { for (var i = 0; i < 6; i++) puffs.push({ x: x + Math.random() * 16 - 8, y: y + Math.random() * 10 - 5, t: -i * 0.04 }); tone(1800, 0.12, 0.02, 'sawtooth'); }
  function cool(b) { // yanan top her sekmede söner: 3 sekme
    if (!b.burn || clock - b.bc < 0.12) return;
    b.bc = clock; if (!--b.burn) puff(b.x, b.y);
  }
  // true: temas burada bitti
  function fireTouch(b, p) {
    var hot = p.fire, lights = !hot && p.type === 'n' && !p.ice && (b.burn || b.torch > 0);
    if (!hot && !lights) return false;
    var dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 0.01, nx = dx / d, ny = dy / d, min = p.r + (b.iron ? IR : BR), vn = b.vx * nx + b.vy * ny;
    b.x = p.x + nx * min; b.y = p.y + ny * min;
    if (vn < 0) { b.vx -= 1.85 * vn * nx; b.vy -= 1.85 * vn * ny; }
    var sp = Math.hypot(b.vx, b.vy); if (sp < 220) { b.vx += nx * (220 - sp); b.vy += ny * (220 - sp); }
    b.squash = 1;
    if (p.cool > 0) return true;
    p.cool = 0.3; p.pop = 1.3;
    if (lights) { p.fire = 1; hooks.spark(p.x, p.y, '#FF6B57', 8); tone(140, 0.2, 0.08, 'sawtooth'); cool(b); }
    else if (b.torch > 0) { p.fire = 0; puff(p.x, p.y); }
    else if (b.burn) cool(b);
    else if (!b.iron) {
      b.burn = FIRE.bounces; b.bc = clock; if (ammo > 0) ammo--;
      pops.push({ x: p.x, y: p.y, t: 0, word: '−1 top' }); hooks.spark(p.x, p.y, '#FFC93C', 12); shake = 9; buzz(30); tone(90, 0.3, 0.14, 'sawtooth');
    }
    return true;
  }
  function soak(dt) { // yağmur, kayıp ve duman
    puffs = puffs.filter(function (s) { return (s.t += dt) < 0.6; });
    if (!heat) return;
    if (heat.done && heat.rain < 3) {
      heat.rain += dt;
      if (heat.rain > 1.1) pegs.forEach(function (p) { if (p.fire) { p.fire = 0; p.pop = 1.3; puff(p.x, p.y); } });
    }
    if (state === 'burnout') {
      pegs.forEach(function (p) { if (p.fire) { var k = stateT - 0.5 - (p.x % 90) / 300; if (k > 0) { p.y += k * 900 * dt; } } });
      if (stateT > 1.8) { giveUp(); save(); }
    }
  }
  function armed() { return irons > 0 && (want || ammo <= 0); } // normal top bitince kendiliğinden takılır
  var earned = 0, bonus = 0, old = false, born = -9, state = 'aim', stateT = 0, aim = null, shots = 0, newBest = false, msg = '', msgT = 0, comfort = 0, consoled = 0, topCombo = 0, stars = 0, misses = 0, walls = 0, bombEnd = false, shotStart = 0, gain = 0, leftNote = '', clearedAt = null;
  function starSum() { var st = load('sapan-stars') || {}; return Object.keys(st).reduce(function (n, k) { return n + st[k]; }, 0); }
  var note = { s: '', a: 0, combo: false, out: false }; // alttaki yazı (güzel!, x2...)

  /* ---------- Yerleşim ---------- */
  var stage = root, dead = false, paused = false, pops = [], sky = null, tick = 0;
  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  stage.appendChild(cv);
  var W, H, K, OX, OY, WH, dpr;
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    WH = Math.max(640, Math.min(900, H / W * WW));
    K = Math.min(W / WW, H / WH);
    OX = (W - WW * K) / 2; OY = (H - WH * K) / 2;
    sky = null;
    pauseBtn.style.top = (OY + 74 * K - 22) + 'px'; pauseBtn.style.right = (OX + 14) + 'px';
    homeBtn.style.top = pauseBtn.style.top; homeBtn.style.right = pauseBtn.style.right;
  }
  function launchY() { return WH - 118; }

  /* ---------- Bölümler ---------- */
    function plan(n) {
    if (LEVELS[n]) {
      var grid = LEVELS[n][1], c = function (ch) { return grid.split(ch).length - 1; };
      return { easy: !SPECIAL[n] && n % 8 !== 0 && (n % 10 === 1 || n % 10 === 6), hard: n % 8 === 0, ammo: LEVELS[n][0], bombs: c('b'), splits: c('s'), armor: c('h') };
    }
    var p = (n - 1) % 8, tier = Math.floor((n - 1) / 8), easy = p === 0, hard = n % 8 === 0; // 8 ve katları zor
    return {
      easy: easy, hard: hard,
      ammo: easy ? 8 : hard ? (tier ? 5 : 6) : Math.max(4, 7 - Math.floor((tier + 1) / 2)),
      bombs: easy ? 3 : tier ? 1 : 2,
      splits: 1,
      armor: n < 3 ? 0 : easy ? Math.min(2, tier) : Math.min(7, 2 + tier + Math.floor(p / 3)) // sert engel sayısı
    };
  }
  function current() { // oynanan sahne: bölüm ya da araya giren boss
    return raid === null ? plan(level) : { boss: true, easy: false, hard: false, ammo: hunt.BOSSES[raid].ammo || 6 };
  }
  function seeded(n) { var a = Math.imul(n, 2654435761) >>> 0; return function () {
    a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // elle çizilen bölüm: sütunlar 25 birim arayla, satırlar ekran boyuna göre sıkışır ve ortalanır
  function handMade(grid, tight) {
    var rows = grid.split('|'), top = 150, bottom = launchY() - 150, mid = (138 + bottom) / 2;
    var gap = Math.min(tight || 50, (bottom - top) / (rows.length - 1 || 1)), half = gap * (rows.length - 1) / 2, list = [];
    var y0 = Math.min(bottom - half, Math.max((top + bottom) / 2, launchY() - 320)) - half; // uzun ekranda sapandan uzaklaşmasın
    rows.forEach(function (row, i) {
      row.split('').forEach(function (ch, j) {
        if (ch === '.') return;
        var y = y0 + i * gap;
        var paint = { y: 2, r: 3, k: 4 }[ch]; // özel bölümde rengi diziliş belirler
        list.push({ fire: ch === 'f' ? 1 : 0, x: 30 + j * 25, y: y, r: 15, type: ch === 'o' || ch === 'f' || paint ? 'n' : ch, hp: ch === 'h' ? RULES.hard.hp : 1, col: paint || ((tight ? i < rows.length / 2 : y < mid) ? 2 : 3), pop: 0, cool: 0 });
      });
    });
    return list;
  }
  function shapeTop() { return Math.max(140, Math.max(launchY() / 2, launchY() - 320) - 135); }
  var charge = 0, flash = 0, zaps = [];
  function sparksLeft() { return pegs.filter(function (p) { return p.type === 'q' && !p.dead; }).length; }
  function orbit(dt) { // kıvılcımlar elips üzerinde döner; açı konumdan bulunur, ayrıca kaydedilmez
    var art = SPECIAL[level] && SPECIAL[level].art; flash = Math.max(0, flash - dt * 2.2);
    zaps = zaps.filter(function (z) { return (z.t += dt) < 0.4; });
    if (!art) return;
    charge += (1 - sparksLeft() / 6 - charge) * Math.min(1, dt * 7);
    if ((state !== 'aim' && state !== 'fly') || clock - born < 1.6) return;
    var cy = shapeTop() + art.cy;
    pegs.forEach(function (p) {
      if (p.type !== 'q') return;
      var a = Math.atan2((p.y - cy) / 110, (p.x - 180) / 56) + dt * 0.7;
      p.x = 180 + Math.cos(a) * 56; p.y = cy + Math.sin(a) * 110;
    });
  }
  function strike(f) { // tam şarj: her harften şimşeğe en yakın üç top patlar
    flash = 1; shake = 14; buzz(60); tone(60, 0.5, 0.2, 'sine'); tone(880, 0.2, 0.08, 'square');
    [-1, 1].forEach(function (side) {
      pegs.filter(function (p) { return !p.dead && p.type === 'n' && (p.x - 180) * side > 0; })
        .sort(function (a, b) { return Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y); })
        .slice(0, RULES.strike.perSide).forEach(function (p) { zaps.push({ x0: f.x, y0: f.y, x: p.x, y: p.y, t: 0 }); damage(p); });
    });
    msg = 'ŞİMŞEK ÇAKTI!'; msgT = 1.4;
  }
  function drawZaps() {
    zaps.forEach(function (z) {
      g.beginPath(); g.moveTo(z.x0, z.y0);
      for (var i = 1; i < 5; i++) g.lineTo(z.x0 + (z.x - z.x0) * i / 5 + (Math.random() - 0.5) * 16, z.y0 + (z.y - z.y0) * i / 5 + (Math.random() - 0.5) * 16);
      g.lineTo(z.x, z.y); g.lineJoin = 'round'; g.globalAlpha = 1 - z.t / 0.4;
      g.strokeStyle = '#FFD21F'; g.lineWidth = 7; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1;
    });
    if (flash > 0) { g.fillStyle = 'rgba(255,246,228,' + 0.6 * flash * flash + ')'; g.fillRect(-WW, -WH, WW * 3, WH * 3); }
  }
  var gold = {}; // hangi harfin sarısı çıktı: 3 = S, 4 = E
  function goldLetter(col) {
    if (gold[col] || pegs.some(function (p) { return !p.dead && p.type === 'n' && p.col === col; })) return;
    gold[col] = true;
    var key = col === 4 ? 'k' : 'r', y0 = shapeTop();
    SPECIAL[level].points.filter(function (q) { return q[2] === key; }).forEach(function (q, i) { // parça parça belirir
      fuses.push({ spawn: true, x: q[0], y: y0 + q[1], t: 0.35 + i * 0.07 });
    });
    msg = col === 4 ? 'Sıra sarı E’de!' : 'Sıra sarı S’de!'; msgT = 1.8;
  }
  function spawn(f) {
    pegs.push({ x: f.x, y: f.y, col: 2, r: 15, type: 'n', hp: 1, dead: false, gone: false, cool: 0, pop: 0 });
    rings.push({ x: f.x, y: f.y, t: 0 }); tone(330 + (f.y % 200) * 2, 0.08, 0.05, 'triangle');
  }
  function drawArt(art) { // özel bölümün zemin süsü: toplar içinden geçer
    var y0 = shapeTop(), cy = y0 + art.cy;
    function poly(pts, color, dx, dy, line) {
      g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0] + (dx || 0), q[1] + (dy || 0)); }); g.closePath();
      if (line) { g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = color; g.stroke(); }
      g.fillStyle = color; g.fill();
    }
    function at(list) { return list.map(function (q) { return [180 + q[0], cy + q[1]]; }); }
    var bolt = at([[18, -86], [-42, 12], [-6, 12], [-24, 86], [44, -18], [8, -18], [36, -86]]);
    poly(bolt, 'rgba(0,0,0,.35)', 6, 9, 14);
    poly(bolt, PAPER, 0, 0, 14); // krem dış hat
    poly(bolt, INK, 0, 0, 6);
    poly(bolt, '#4A3D14'); // sönük
    if (charge > 0.01) {
      g.save(); g.beginPath(); g.rect(100, cy + 86 - 172 * charge, 160, 172 * charge + 2); g.clip();
      poly(bolt, '#FFD21F');
      poly(at([[36, -86], [8, -18], [44, -18], [-24, 86], [20, -8], [-4, -8], [26, -86]]), '#F2A900'); // gölgeli yüz
      g.restore();
    }
  }
  function shaped(points) { // özel şekil: serbest koordinatlar (270 birim yüksek), ekrana göre ortalanır
    var y0 = shapeTop();
    return points.map(function (q) {
      var paint = { y: 2, r: 3, k: 4 }[q[2]];
      return { x: q[0], y: y0 + q[1], r: q[2] === 'q' ? 11 : 15, type: paint ? 'n' : q[2], hp: q[2] === 'h' ? RULES.hard.hp : 1, col: paint || 2, pop: 0, cool: 0 };
    });
  }
  function field() { return { top: 138, bottom: launchY() - 130 }; }
  function layoutFor(level) { var list = baseLayout(level); if (MULTI[level]) addMachine(list, MULTI[level], field()); return list; }
  function baseLayout(level) { // bir bölümün dizilişi; oyun ve wiki önizlemesi aynısını kullanır
    if (SPECIAL[level] && SPECIAL[level].points) return shaped(SPECIAL[level].points);
    if (LEVELS[level]) return handMade(LEVELS[level][1], LEVELS[level][2]);
    var rnd = seeded(level), squeeze = 0.9 + rnd() * 0.1, phase = rnd() * 6, gaps = {};
    var pts = [], kind = (level - 1) % 5, i, r, c;
    var top = 138, bottom = launchY() - 150, mid = (top + bottom) / 2, hh = bottom - top;
    function add(x, y) {
      x = 180 + (x - 180) * squeeze;
      if (level > 5) { var k = Math.round(Math.abs(x - 180)) + ',' + Math.round(y); if (!(k in gaps)) gaps[k] = rnd() < 0.12; if (gaps[k]) return; }
      if (x < 26 || x > WW - 26 || y < top || y > bottom) return;
      for (var j = 0; j < pts.length; j++) if (Math.hypot(pts[j][0] - x, pts[j][1] - y) < 50) return;
      pts.push([x, y]);
    }
    if (kind === 0) { // petek
      for (r = 0; r < 5; r++) for (c = 0; c < (r & 1 ? 5 : 6); c++) add((r & 1 ? 70 : 42) + c * 55, top + 30 + r * 58);
    } else if (kind === 1) { // halkalar
      add(180, mid);
      for (i = 0; i < 7; i++) add(180 + Math.cos(i / 7 * TAU) * 68, mid + Math.sin(i / 7 * TAU) * 68);
      for (i = 0; i < 16; i++) add(180 + Math.cos(i / 16 * TAU) * 142, mid + Math.sin(i / 16 * TAU) * Math.min(150, hh / 2));
    } else if (kind === 2) { // dalgalar
      for (r = 0; r < 4; r++) for (c = 0; c < 7; c++) add(180 + (c - 3) * 51 / squeeze, top + 40 + r * 76 + Math.sin(c * 1.05 + r + phase) * 22);
    } else if (kind === 3) { // ok uçları
      for (r = 0; r < 4; r++) for (i = -3; i <= 3; i++) add(180 + i * 50, top + 24 + r * 72 + Math.abs(i) * 25);
    } else { // iki küme
      [[88, top + 90], [272, top + 90], [180, bottom - 80]].forEach(function (o) {
        add(o[0], o[1]);
        for (i = 0; i < 6; i++) add(o[0] + Math.cos(i / 6 * TAU) * 60, o[1] + Math.sin(i / 6 * TAU) * 60);
      });
    }
    var list = pts.map(function (p) { return { x: p[0], y: p[1], r: 15, type: 'n', hp: 1, col: p[1] < mid ? 2 : 3, pop: 0, cool: 0 }; });
    var order = list.slice(), n = 0;
    for (i = order.length - 1; i > 0; i--) { var j = rnd() * (i + 1) | 0, tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    armorUp(list, plan(level).armor, kind, top, mid, bottom);
    order = order.filter(function (p) { return p.type === 'n'; });
    function give(type, count) { for (var j = 0; j < count && n < order.length; j++, n++) { order[n].type = type; if (type === 'h') order[n].hp = RULES.hard.hp; } }
    var d = plan(level);
    give('b', d.bombs);
    give('s', d.splits);
    give('z', level >= ICE_RULES.from ? 1 : 0); // elle tasarım gelene kadar
    if (d.hard) list = special(level, mid);
    return list;
  }
  function build() {
    crystals.length = 0; intro.cancel(); paid = false; failed = false; taunt = '';
    ammo = current().ammo; escaped = false; score = shown = 0; newBest = false; bought = 0; incoming = 0; flyers = []; pending = load('sapan-stock') || 0;
    pegs = raid !== null ? [] : layoutFor(level);
    boss = raid !== null ? hunt.BOSSES[raid].fight((raid + 1) * 20, WH, launchY(), hooks) : null;
    pegs.forEach(function (p) { p.pop = 1; });
    heat = newHeat(pegs); puffs = []; wantT = false;
    balls = []; shards = []; bits = []; rings = []; fuses = []; zaps = []; flash = 0; charge = 0; gold = {}; pops = []; drops = []; walletT = 0; combo = 0; comfort = consoled = topCombo = misses = walls = 0; bombEnd = false; gain = shotStart = 0; leftNote = ''; clearedAt = null; stars = starSum();
    msg = boss ? hunt.BOSSES[raid].msg || 'fırsat kapıda!' : SPECIAL[level] ? SPECIAL[level].msg : MULTI[level] ? 'çoğaltıcıya dikkat!' : 'bölüm ' + level; msgT = boss ? 2.6 : 1.8; state = 'aim'; stateT = 0; born = clock;
    paintTheme();
  }
  // Sert engeller rastgele değil: her dizilişte aynalı bir şekil kurar, aralarından top geçer
  function armorUp(list, count, kind, top, mid, bottom) {
    if (!count) return;
    var shape = [ // [ortadaki nokta, aynalı çiftler: [merkezden uzaklık, y]]
      [[0, top + 204], [[82, top + 146], [110, top + 88], [27, top + 262], [137, top + 262]]], // petek: V kalkan
      [[0, mid], [[100, mid + 105], [100, mid - 105], [142, mid], [68, mid]]],                 // halka: göbek ve köşeler
      [[0, top + 192], [[102, top + 116], [51, top + 268], [153, top + 210], [102, top + 40]]],  // dalga: şaşırtmalı tamponlar
      [[0, top + 96], [[100, top + 218], [150, top + 99], [50, top + 265], [100, top + 74]]],  // ok: ucu ve kanatlar
      [[0, bottom - 80], [[92, top + 90], [60, bottom - 80], [92, top + 38], [152, top + 90]]] // küme: göbekler
    ][kind];
    var placed = 0;
    function mark(dx, y) {
      var found = null, near = 70;
      list.forEach(function (p) { var d = Math.hypot(p.x - 180 - dx, p.y - y); if (p.type === 'n' && d < near) { near = d; found = p; } });
      if (found && placed < count) { found.type = 'h'; found.hp = RULES.hard.hp; placed++; }
    }
    if (count % 2) mark(shape[0][0], shape[0][1]);
    shape[1].forEach(function (o) { if (count - placed >= 2) { mark(-o[0], o[1]); mark(o[0], o[1]); } });
    if (placed < count) mark(shape[0][0], shape[0][1]);
  }
  function themeFor(n) { if (SPECIAL[n]) return SPECIAL[n].theme; var z = n > 100 ? Math.min(4, (n - 101) / 20 | 0) : -1;
    if (plan(n).hard) return z < 0 ? HARD : [DEEP_HARD[z], '#1F0710', '#FFC247', '#F4533F'];
    return z < 0 ? THEMES[(n - 1) % THEMES.length] : ZONES[z * 4 + (n - 1) % 4]; }
  function theme() { return raid === null ? themeFor(level) : hunt.BOSSES[raid].theme || BOSS_THEME; }
  function paintTheme() {
    var c = theme()[0];
    document.documentElement.style.background = document.body.style.background = stage.style.background = c;
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', c);
  }
  function save() {
    store('sapan-save', escaped || (raid === null && (state === 'over' || (state === 'offer' && !load('sapan-stock')))) ? { l: level, a: plan(level).ammo, s: 0, p: [], v: 5 } : {
      v: 5, raid: raid === null ? undefined : raid, sp: raid === null && SPECIAL[level] ? 7 : 0, l: level, a: ammo + incoming, s: score, x: bought, k: paid, f: failed,
      p: pegs.map(function (p) { return [p.x, p.y, p.type, p.hp, p.col, p.ice || 0, p.fire || 0]; }), ht: heat, gd: gold, bs: boss ? boss.state() : undefined
    });
  }
  function restore() {
    var d = load('sapan-save');
    var owed = hunt.due(), fighting = !!d && d.raid !== undefined;
    if (!d || !d.p || (d.a <= 0 && !irons && !torches && !fighting) || (fighting && (!owed || owed.k !== d.raid))) return false;
    level = d.l; raid = fighting ? d.raid : null; ammo = d.a; score = shown = d.s; bought = d.x || 0; paid = !!d.k; failed = !!d.f;
    if (!fighting && ((!(d.v >= 4) && LEVELS[level]) || (d.v < 5 && level % 8 === 0 && LEVELS[level]) || (SPECIAL[level] && d.sp !== 7 && d.p.length))) { build(); save(); return true; } // eski dizilişten kalan kayıt: bölüm yeni haliyle başlar
    if (fighting) { // yarım kalan boss: kılıçların durumu korunur
      var keep = { a: ammo, s: score, x: bought, k: paid, f: failed }; build(); if (d.bs) boss.restore(d.bs); paid = keep.k; failed = keep.f;
      ammo = keep.a; score = shown = keep.s; bought = keep.x; return true;
    }
    if (!d.p.length) { build(); save(); return true; }
    boss = null;
    crystals.length = 0; gold = d.gd || {}; pegs = d.p.map(function (p) { return { x: p[0], y: p[1], type: p[2], hp: p[3], col: p[4], ice: p[5] || 0, fire: p[6] || 0, r: p[2] === 'q' ? 11 : p[2] === 'm' ? MR : 15, pop: 1, cool: 0 }; });
    heat = d.ht || null; puffs = []; msg = 'bölüm ' + level; msgT = 1.2; paintTheme();
    return true;
  }
  function deliver() { // dükkandan alınan toplar uçarak sıraya girer
    var n = pending; pending = 0; store('sapan-stock', 0);
    for (var i = 0; i < n; i++) flyers.push({ t: -i * 0.13, i: i, n: n, slot: Math.min(11, reserve() + i) });
    incoming += n; bought += n; if (n) paid = true; msg = '+' + n + ' top'; msgT = 1.6; shots = shots || 1; aim = null; pid = null; save();
  }
  var seat = null, seatT = 0; // yaya oturan top
  function reserve() { return Math.max(0, ammo - (state === 'aim' && !armed() && ammo > 0 ? 1 : 0)); }
  function slot(i) { return { x: 20 + i * 15, y: launchY() + 30 }; }
  function land(dt) {
    for (var i = 0; i < flyers.length; i++) {
      var f = flyers[i]; f.t += dt;
      if (f.t < 0.8) continue;
      var to = slot(f.slot); flyers.splice(i--, 1); incoming--; ammo++;
      rings.push({ x: to.x, y: to.y, t: 0, c: PAPER, to: 26 }); tone(523 * Math.pow(2, f.i % 8 / 12), 0.14, 0.09);
    }
  }
  function drawFlyers() {
    flyers.forEach(function (f) {
      var k = Math.max(0, Math.min(1, f.t / 0.8)), to = slot(f.slot);
      var sx = WW / 2 + (f.i - (f.n - 1) / 2) * Math.min(42, 260 / f.n), sy = WH * 0.5;
      var pop = f.t < 0 ? 0 : Math.min(1, f.t / 0.2), go = Math.max(0, (k - 0.3) / 0.7), e = go * go * (3 - 2 * go);
      var x = sx + (to.x - sx) * e, y = sy + (to.y - sy) * e - Math.sin(e * Math.PI) * 90 - Math.sin(Math.min(1, k / 0.3) * Math.PI) * 22;
      var r = (17 - 11.5 * e) * pop;
      if (r > 0) { disc(x + 3 * (1 - e), y + 5 * (1 - e), r, INK); orb(x, y, r, e * 6); }
    });
  }
  function shop() { // duraklatma menüsünden ya da kayıp ekranından
    if (shopping) return;
    shopping = true; paused = true; aim = null; pid = null; menu.classList.remove('on');
    openShop(root, theme()[0], state === 'over' ? 0 : ammo + incoming, function () { // kapanmaya başlarken
      if (dead) return;
      shopping = false; paused = false; worn = skin(); catcher = active('catcher'); irons = +load('sapan-iron') || 0; torches = +load('sapan-torch') || 0; coins = devOn() ? Infinity : load('sapan-coins') || 0; pending = load('sapan-stock') || 0;
      if ((pending || irons || torches) && state === 'offer') { state = 'aim'; stateT = 0; msgT = 0; save(); }
      if ((pending || irons || torches) && state === 'over') { state = 'aim'; stateT = 0; combo = 0; born = clock; save(); } // bölüm kaldığı yerden sürer
    });
  }
  /* ---------- Hızlı top al: bölüm kaybedilince sağ altta süreli yuvarlak düğme ---------- */
  var quick = null, QTIME = 6, QMAX = 8, QPRICE = GOODS[0].price;
  function quickPos() { return { x: WW - 44, y: WH - 76 }; }
  function quickStop() { return (load('sapan-stock') || 0) >= QMAX || coins < QPRICE; }
  function quickStep(dt) {
    if (state !== 'offer') { quick = null; return; }
    if (!quick) { if (stateT > 0.35) { quick = { t: 0, left: 1, n: 0, out: 0, tap: 0, ups: [] }; tone(660, 0.12, 0.08); tone(990, 0.16, 0.08, 'triangle', 0.12); } return; }
    quick.t += dt; quick.tap = Math.max(0, quick.tap - dt * 4);
    quick.ups = quick.ups.filter(function (u) { return (u.t += dt) < 0.7; });
    if (!quick.out) {
      if (quick.t > 0.7) quick.left -= dt / QTIME;
      if (quickStop()) quick.left = Math.min(quick.left, 0.12);
      if (quick.left <= 0) quick.out = 0.001;
    } else if ((quick.out += dt) > (quick.no ? 0.6 : 0.35)) { // süre bitti ya da vazgeçildi
      var n = quick.n; quick = null; msgT = 0;
      if (n) { pending = load('sapan-stock') || 0; state = 'aim'; stateT = 0; combo = 0; } else giveUp();
      save();
    }
  }
  function quickBuy() {
    if (state !== 'offer' || !quick || quick.out || quick.t < 0.45 || quickStop()) return;
    coins -= QPRICE; if (!devOn()) store('sapan-coins', coins);
    pending = (load('sapan-stock') || 0) + 1; store('sapan-stock', pending);
    quick.n++; quick.tap = 1; quick.ups.push({ t: 0 }); tone(523 * Math.pow(2, quick.n / 6), 0.14, 0.1); buzz(15); save();
  }
  function quickCancel(p) { // düğme dışına dokunmak vazgeçmek demek: titrer, aşağı gider
    if (!quick || quick.out || quick.t < 0.6) return; // yükselirken yanlışlıkla kapanmasın
    var c = quickPos(); if (Math.hypot(p.x - c.x, p.y - c.y) < 52) return; // kıl payı ıskalama sayılmaz
    quick.no = true; quick.out = 0.001; tone(220, 0.12, 0.09, 'square'); tone(165, 0.2, 0.09, 'triangle', 0.1);
  }
  function drawQuick() {
    if (!quick) return;
    var c = quickPos(), t = quick.t, rise = back(Math.min(1, t / 0.55));
    var wob = t > 0.45 ? Math.sin(t * 26) * 0.2 * Math.max(0, 1 - (t - 0.45) / 0.7) : 0;
    var s = 1 - Math.sin(quick.tap * Math.PI) * 0.12, left = Math.max(0, quick.left);
    var fall = Math.pow(quick.out / 0.35, 2) * 150, sx = 0;
    if (quick.no) { // önce yerinde titrer (0.25 sn), sonra düşer
      var shk = Math.max(0, 1 - quick.out / 0.28); sx = Math.sin(quick.out * 85) * 8 * shk; wob = Math.sin(quick.out * 70) * 0.22 * shk;
      fall = Math.pow(Math.max(0, quick.out - 0.25) / 0.35, 2) * 170;
    }
    g.save(); g.translate(c.x + sx, c.y + (1 - rise) * 140 + fall); g.rotate(wob); g.scale(s, s);
    disc(0, 4, 31, 'rgba(20,20,43,.3)'); disc(0, 0, 31, PAPER);
    g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,20,43,.12)'; g.beginPath(); g.arc(0, 0, 25.5, 0, TAU); g.stroke();
    if (left > 0.005) { // süre halkası: başlangıç ucu saat yönünde ilerleyerek erir
      g.strokeStyle = left < 0.3 ? '#E5432F' : '#F2A900'; g.beginPath(); g.arc(0, 0, 25.5, -Math.PI / 2 + TAU * (1 - left), Math.PI * 1.5); g.stroke(); }
    disc(0, 0, 20, INK); orb(0, 0, 12, Math.sin(t * 3) * 0.25);
    g.lineWidth = 19; g.strokeStyle = INK; g.beginPath(); g.moveTo(-15, 34); g.lineTo(15, 34); g.stroke(); // fiyat
    g.save(); g.translate(-13, 34); g.scale(0.62, 0.62); coin(0, 0); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 12px system-ui, sans-serif';
    g.fillStyle = PAPER; g.fillText(quickStop() ? 'bitti' : QPRICE, 7, 35);
    if (quick.n) { disc(23, -23, 11.5, PAPER); disc(23, -23, 9.5, '#E5432F'); g.fillStyle = PAPER; g.fillText('×' + quick.n, 23, -22.5); }
    quick.ups.forEach(function (u) { g.globalAlpha = 1 - u.t / 0.7; g.font = '800 17px system-ui, sans-serif'; g.lineWidth = 3.5; g.strokeStyle = INK; g.strokeText('+1', -8, -40 - u.t * 40); g.fillStyle = PAPER; g.fillText('+1', -8, -40 - u.t * 40); g.globalAlpha = 1; });
    g.restore();
  }
  function newGame() { build(); save(); }
  function advance() { // kazanılan sahneden sonrakine: bölümden sonra boss girebilir, boss'tan sonra bölüm
    var owed = hunt.due();
    if (raid !== null) raid = null;
    else { level++; if (owed) raid = owed.k; }
  } // aynı bölümü tekrar oyna

  /* ---------- Ses, titreşim ---------- */
  var ac = null;
  function unlock() { return (ac = ctx()); }
  function tone(f, dur, vol, type, delay) { if (soundOn) try { playTone(unlock(), f, type || 'triangle', vol, delay); } catch (e) {} }
  function jingle(n, delay) { if (soundOn) try { sfx(unlock(), n, 0.8, delay); } catch (e) {} }
  function score_music() { gameScene(paused ? 'menu' : state === 'over' ? 'over' : state === 'win' ? null : boss ? 'battle' : 'calm'); }
  var shotAt = null;
  function buzz() {} // oyun içi titreşim yok; yalnızca dokunulan düğmelerde

  /* ---------- Fizik ---------- */
  function velocity() { // çekme vektöründen hız
    if (!aim) return null;
    var dx = aim.sx - aim.x, dy = aim.sy - aim.y, len = Math.hypot(dx, dy);
    if (len < 16 || dy > -4) return null;
    var p = Math.min(1, len / 120), sp = (420 + 500 * p) * (armed() ? 1.04 : 1);
    return { x: dx / len * sp, y: dy / len * sp, p: p };
  }
  function move(b, dt) {
    b.vy += (b.iron ? 880 : GRAV) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    var hit = false;
    var r = b.iron ? IR : BR, side = b.iron ? 0.5 : 0.92; // ağır top duvarda hızını yitirir
    if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * side; hit = true; }
    if (b.x > WW - r) { b.x = WW - r; b.vx = -Math.abs(b.vx) * side; hit = true; }
    if (b.y < r + 112) { b.y = r + 112; b.vy = Math.abs(b.vy) * (b.iron ? 0.35 : 0.8); hit = true; }
    return hit;
  }
  function damage(p) {
    if (p.dead || p.fire) return;
    p.cool = 0.12;
    if (heat && !heat.done && p.type === 'n' && !p.ice && ++heat.got >= heat.need) { heat.done = true; msg = 'yağmur geliyor!'; msgT = 2; tone(55, 0.8, 0.18, 'sine'); }
    if (p.ice) { // önce buz kırılır
      p.ice = 0; p.pop = 1.3; shatterIce(p, clock); hooks.spark(p.x, p.y, '#8FE3FF', 10); hooks.ring(p.x, p.y, '#8FE3FF', 34);
      tone(1500, 0.07, 0.06, 'square'); tone(2100, 0.12, 0.04, 'sine', 0.03); return;
    }
    if (--p.hp > 0) { walls++; p.pop = 0.5; tone(160, 0.09, 0.08, 'square'); return; }
    p.dead = true;
    combo++; comboT = 1;
    score += 10 * Math.min(combo, 20);
    pops.push({ x: p.x, y: p.y, t: 0, v: 10 * Math.min(combo, 20) });
    topCombo = Math.max(topCombo, combo);
    var extra = ECON.chain[combo]; // uzun seri ödülü
    if (extra) { score += extra; pops.push({ x: p.x, y: p.y - 24, t: 0, word: 'seri ' + combo + '! +' + extra }); shake = Math.max(shake, { 5: 4, 10: 6, 15: 8 }[combo]); tone(520 + combo * 30, 0.18, 0.09, 'triangle', 0.05); }
    var col = p.type === 'z' ? '#8FE3FF' : p.type === 'b' ? INK : p.type === 's' ? PAPER : theme()[p.col];
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * TAU + Math.random() * 0.5, s = 90 + Math.random() * 150;
      bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, t: 0, c: col, r: 2.5 + Math.random() * 3, a: a });
    }
    rings.push({ x: p.x, y: p.y, t: 0, c: PAPER, to: 32 });
    tone(330 * Math.pow(2, [0, 2, 4, 7, 9][(combo - 1) % 5] / 12 + Math.min(2, Math.floor((combo - 1) / 5))), 0.18, 0.09);
    buzz(7);
    if (p.type === 'h' && Math.random() < coinChance()) dropCoin(p.x, p.y);
    if (p.type === 'n' && SPECIAL[level] && SPECIAL[level].art && (p.col === 3 || p.col === 4)) goldLetter(p.col);
    if (p.type === 'z') { burst(crystals, p, pegs); shake = Math.max(shake, 5); tone(880, 0.25, 0.08); tone(1320, 0.3, 0.06, 'sine', 0.08); }
    if (p.type === 'b') fuses.push({ x: p.x, y: p.y, t: RULES.bomb.fuse });
    if (p.type === 'q' && !sparksLeft()) fuses.push({ strike: true, x: 180, y: shapeTop() + SPECIAL[level].art.cy, t: 0.35 });
  }
  function dropCoin(x, y) { // para hemen cüzdana yazılır (çıkılsa da kaybolmaz), ekranda sonra görünür
    coins += COIN_VALUE; if (!devOn()) store('sapan-coins', coins);
    drops.push({ x: x, y: y, vx: (Math.random() - 0.5) * 70, vy: -300, t: 0, hit: -1, spark: 0 });
    rings.push({ x: x, y: y, t: 0, c: '#FFC93C', to: 46 }); tone(990, 0.12, 0.07, 'sine');
  }
  function moveDrops(dt) {
    for (var i = 0; i < drops.length; i++) {
      var q = drops[i]; q.t += dt;
      if (q.hit < 0) { // düşüyor
        q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < 16 || q.x > WW - 16) { q.vx = -q.vx; q.x = Math.max(16, Math.min(WW - 16, q.x)); }
        if ((q.spark -= dt) <= 0) { q.spark = 0.05; bits.push({ x: q.x + (Math.random() - 0.5) * 12, y: q.y - 8, vx: 0, vy: -40, t: 0.25, c: '#FFE9A8', r: 3.5 }); }
        if (q.y >= WH - COIN_FLOOR) { // yere çarptı: paraya dönüşür
          q.y = WH - COIN_FLOOR; q.hit = 0; shake = Math.max(shake, 3); jingle('coin');
          pops.push({ x: q.x, y: q.y - 26, t: 0, word: '+' + COIN_VALUE, gold: true });
          rings.push({ x: q.x, y: q.y, t: 0, c: '#FFC93C', to: 58 }); rings.push({ x: q.x, y: q.y, t: 0, c: PAPER, to: 34 });
          for (var j = 0; j < 12; j++) { var a = -Math.PI * (j + 0.5) / 12, v = 110 + Math.random() * 130; bits.push({ x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: j % 3 ? '#FFC93C' : PAPER, r: 2 + Math.random() * 3 }); }
        }
      } else {
        q.hit += dt; walletT = 1.4;
        if (q.hit >= 1.1) { drops.splice(i--, 1); tone(784, 0.1, 0.06); }
      }
    }
    if (!drops.length) walletT = Math.max(0, walletT - dt);
    walletA = walletT > 0 ? Math.min(1, walletA + dt / 0.5) : 0;
  }
  var WALLET = { x: 20, y: 110 };
  function spinCoin(x, y, scale, spin) {
    g.save(); g.translate(x, y); g.scale(scale * Math.max(0.18, Math.abs(Math.cos(spin))), scale);
    disc(0, 0, 12.5, INK); coin(0, 0); g.restore();
  }
  function drawDrops() {
    var wx = WW - 20, wy = 122; // duraklat düğmesinin altı: üst bilgiyle çakışmaz
    g.font = '800 15px ' + FONT;
    var waiting = 0;
    drops.forEach(function (q) { if (q.hit < 1.1) waiting += COIN_VALUE; });
    var label = devOn() ? '∞' : String(coins - waiting), w = g.measureText(label).width + 44;
    if (walletT > 0) {
      var soft = walletA * walletA * (3 - 2 * walletA), show = soft * Math.min(1, walletT * 2.5), bump = drops.length ? 0 : Math.max(0, (walletT - 1.15) / 0.25);
      g.save(); g.globalAlpha = show; g.translate(wx + (1 - show) * 24, wy); g.scale(1 + bump * 0.1, 1 + bump * 0.1);
      g.fillStyle = INK; round(-w, -12, w, 30, 15); g.fill();
      g.fillStyle = PAPER; round(-w, -15, w, 30, 15); g.fill();
      spinCoin(-w + 17, 0, 0.8, 0); text(label, -13, 1, 15, INK, 'right'); g.restore();
    }
    drops.forEach(function (q) {
      if (q.hit < 0) { spinCoin(q.x, q.y, 1.1, q.t * 11); return; }
      var x = Math.max(24, Math.min(WW - 24, q.x)), tx = wx - w + 17;
      if (q.hit < 0.35) { spinCoin(x, q.y - Math.sin(q.hit / 0.35 * Math.PI) * 22, 1.2, q.hit * 18); return; } // yerden seker
      var f = Math.min(1, (q.hit - 0.35) / 0.75), e = f * f, u = 1 - e, mx = (x + tx) / 2 - 70, my = (q.y + wy) / 2;
      spinCoin(u * u * x + 2 * u * e * mx + e * e * tx, u * u * q.y + 2 * u * e * my + e * e * wy, 1.2 - 0.4 * e, f * 12);
    });
  }
  function blast(f) {
    if (f.strike) return strike(f);
    if (f.spawn) return spawn(f);
    rings.push({ x: f.x, y: f.y, t: 0, c: PAPER, to: RULES.bomb.radius, fill: true });
    shake = 11; buzz(30); tone(70, 0.35, 0.16, 'sine');
    var had = targets();
    pegs.forEach(function (p) { if (!p.dead && Math.hypot(p.x - f.x, p.y - f.y) < RULES.bomb.radius) { if (p.fire) return; if (p.type === 'm') { if (p.col > 0) loseCharge(p); return; } if (!p.ice) weaken(p, RULES.bomb.damage); damage(p); } });
    if (had && !targets()) bombEnd = true; // son hedefi patlama kırdı
  }
  function collide(b) {
    for (var i = 0; i < pegs.length; i++) {
      var p = pegs[i];
      if (p.dead || p.wait > 0) continue;
      var dx = b.x - p.x, dy = b.y - p.y, min = p.r + (b.iron ? IR : BR), d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      if (fireTouch(b, p)) continue;
      if (p.type === 'm') { if (p.used !== shots && p.col > 0) multiply(p); continue; } // içinden geçilir, atış başına bir kez
      if (p.type === 'h' || p.ice) { // sert hedef ve buz: seker
        var d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
        b.x = p.x + nx * min; b.y = p.y + ny * min;
        var bounce = b.iron ? 1.35 : 1.9, least = b.iron ? 110 : 240; // balyoz tok ve kısa seker
        if (vn < 0) { b.vx -= bounce * vn * nx; b.vy -= bounce * vn * ny; if (b.iron && vn < -80) thud(Math.min(7, -vn / 70)); }
        var sp = Math.hypot(b.vx, b.vy);
        if (sp < least) { b.vx += nx * (least - sp); b.vy += ny * (least - sp); }
        b.squash = 1;
        if (p.cool > 0) continue;
        cool(b);
        if (p.type === 'h') p.hit = true; // son canında da sektirir
        if (b.iron && !p.ice) weaken(p, RULES.iron.damage); // balyoz: güçlü vurur, yine de seker
      } else { // yumuşak hedef: delip geçer
        var drag = b.iron ? 0.992 : 0.965; b.vx *= drag; b.vy *= drag;
        if (b.iron) shake = Math.min(8, shake + 1.5);
      }
      var split = p.type === 's';
      damage(p);
      if (split && balls.length < RULES.split.max) {
        RULES.split.angles.forEach(function (a) {
          var c = Math.cos(a), s = Math.sin(a);
          balls.push({ x: b.x, y: b.y, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, trail: [], squash: 1, age: 0, iron: b.iron });
        });
        tone(660, 0.12, 0.08); tone(990, 0.16, 0.08, 'triangle', 0.07);
      }
    }
  }
  function multiply(m) {
    m.used = shots; m.col--; m.burst = 1; m.pop = 1.45;
    var before = pegs.length;
    produce(m, pegs, field());
    if (m.ice) frostNew(pegs.slice(before), clock);
    rings.push({ x: m.x, y: m.y, t: 0, c: PAPER, to: 70 });
    hooks.spark(m.x, m.y, theme()[2], 12); shake = Math.max(shake, m.hp * 2);
    tone(220, 0.2, 0.1, 'square'); tone(440 + m.hp * 60, 0.25, 0.09, 'triangle', 0.09);
    msg = 'çoğaltıldı!'; msgT = 1.1;
  }
  var shards = [], crystals = [];
  function breakUp(m, scatter) {
    var before = pegs.length;
    shatter(m, pegs, field(), shards, scatter);
    if (m.ice) frostNew(pegs.slice(before), clock);
    hooks.ring(m.x, m.y, PAPER, 90); hooks.ring(m.x, m.y, theme()[2], 55); hooks.spark(m.x, m.y, PAPER, 16);
    shake = 10; tone(90, 0.3, 0.14, 'sine'); tone(700, 0.1, 0.06, 'square', 0.04);
  }
  function thud(power) { shake = Math.max(shake, power); tone(75, 0.18, 0.04 + power * 0.018, 'sine'); }
  var hooks = { // boss efektleri oyunun parçacıklarını, sesini ve puanını kullanır
    tone: function (a, b, c, d, e) { tone(a, b, c, d, e); },
    shake: function (n) { shake = Math.max(shake, n); },
    ring: function (x, y, c, to) { rings.push({ x: x, y: y, t: 0, c: c, to: to }); },
    spark: function (x, y, c, n) { for (var i = 0; i < n; i++) { var a = i / n * TAU + Math.random() * 0.5, s = 90 + Math.random() * 160; bits.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, t: 0, c: c, r: 2.5 + Math.random() * 3, a: a }); } },
    score: function (v, x, y) { score += v; pops.push({ x: x, y: y, t: 0, v: v }); },
    say: function (s) { msg = s; msgT = 1.8; },
    bonus: function (n, x, y) { ammo += n; pops.push({ x: x, y: y + 30, t: 0, word: '+' + n + ' top' }); }
  };
  function catcherX() { return WW / 2 + Math.sin(catchClock * 1.5) * (WW / 2 - 48); }
  function step(dt) {
    var cy = WH - 46, cx = catcherX();
    for (var i = balls.length - 1; i >= 0; i--) {
      var b = balls[i], prev = b.y;
      b.age += dt;
      var fall = Math.hypot(b.vx, b.vy);
      if (b.torch > 0 && (b.torch -= dt) <= 0) puff(b.x, b.y);
      if (move(b, dt) && b.age > 0.05) { cool(b); if (b.iron) thud(Math.min(7, fall / 110)); else tone(200, 0.05, 0.03, 'sine'); }
      collide(b);
      if (boss) boss.collide(b);
      if (catcher && !boss && b.vy > 0 && prev <= cy && b.y > cy && Math.abs(b.x - cx) < 34) {
        if (b.tc) { torches++; store('sapan-torch', torches); msg = '+1 alev topu'; } else if (b.own) { irons++; store('sapan-iron', irons); msg = '+1 balyoz'; } else { ammo++; msg = '+1 top'; }
        msgT = 1.1; rings.push({ x: cx, y: cy, t: 0, c: PAPER, to: 52 });
        tone(523, 0.15, 0.1); tone(784, 0.25, 0.1, 'triangle', 0.08); buzz(25);
        balls.splice(i, 1);
      } else if (b.y > WH + 30 || b.age > 14) balls.splice(i, 1);
    }
  }
  function fire() {
    var v = velocity(); aim = null;
    if (boss && boss.busy()) return;
    if (!v || state !== 'aim' || incoming || (!armed() && !torchOn() && ammo <= 0)) return;
    var lit = torchOn(), iron = !lit && armed();
    // balyoz normal top hakkını azaltmaz ama yıldız hesabında atılmış sayılır
    if (iron) { irons--; store('sapan-iron', irons); bought++; if (!irons) { want = false; store('sapan-armed', want); } }
    else if (lit) { torches--; store('sapan-torch', torches); bought++; wantT = false; } else ammo--;
    shots++; shotStart = score; combo = 0; msgT = 0; state = 'fly';
    balls = [{ x: WW / 2, y: launchY(), vx: v.x, vy: v.y, trail: [], squash: 1, age: 0, iron: iron, own: iron, tc: lit, torch: lit ? FIRE.torch : 0, burn: 0, bc: 0 }];
    if (iron) { thud(6); tone(55, 0.35, 0.18, 'sine'); } else tone(150, 0.14, 0.12, 'sine');
    buzz(12);
  }
  var paid = false, failed = false, taunt = ''; // bu denemede top alındı mı, kayıp sayıldı mı, ekrandaki yazı
  function escape() { // boss kaçtı: kayıp ekranı yok, sıradaki bölüme geçilir
    escaped = true; hunt.finish(false); state = 'win'; stateT = 0; msgT = 0; save();
  }
  function giveUp() {
    if (raid !== null) { escape(); return; }
    state = 'over'; stateT = 0; msgT = 0; jingle('lose', 0.95);
    var f = load('sapan-fails'), n = f && f.l === level ? f.n : 0;
    if (!failed) { failed = true; n++; store('sapan-fails', { l: level, n: n }); } // aynı denemede dükkandan dönüp yine bitirmek tek kayıp sayılır
    comfort = Math.max(0, Math.min(ECON.loseCap, Math.floor((score - consoled) * ECON.lose))); consoled = score; // teselli payı
    coins += comfort; if (!devOn()) store('sapan-coins', coins);
    var ctx = { boss: !!boss, left: targets(), total: boss ? 3 : layoutFor(level).filter(isTarget).length, fails: n, bought: paid };
    ctx.group = tauntGroup(ctx); ctx.bought = bought; ctx.misses = misses;
    taunt = pickTaunt(ctx); taunt = pickQuote('lose', ctx) || taunt;
  }
  function headline(y) { // uzun yazı iki satıra bölünür, yine sığmazsa küçülür
    var rows = [taunt], size = 38, max = 326;
    function width() { g.font = '800 ' + size + 'px ' + FONT; return Math.max.apply(null, rows.map(function (r) { return g.measureText(r).width; })); }
    if (width() > max && taunt.indexOf(' ') > 0) {
      var w = taunt.split(' '), best = 1e9;
      for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length) - (/[,.?!…]$/.test(a) ? 7 : 0); if /* noktalamadan bölmeyi yeğler */ (m < best) { best = m; rows = [a, b]; } }
      size = 28;
    }
    tall = rows.length > 1 ? 14 : 0; // iki satırda alttakiler biraz daha iner
    var wd = width(); if (wd > max) size = Math.floor(size * max / wd);
    rows.forEach(function (r, i) { text(r, WW / 2, y + (i - (rows.length - 1) / 2) * size * 1.22, size, PAPER); });
  }
  function endShot() {
    pegs = pegs.filter(function (p) { return !p.dead; });
    if (boss) boss.shotEnd();
    if (!combo) misses++; // hiçbir şey kırmayan atış
    if (heat && !heat.done && heat.got + pegs.filter(function (p) { return p.type === 'n' && !p.fire; }).length < heat.need) {
      state = 'burnout'; stateT = 0; msg = 'her yer yandı!'; msgT = 1.8; jingle('fire'); return;
    }
    if (combo >= 6) { msg = combo >= 14 ? 'inanılmaz!' : combo >= 10 ? 'harika!' : 'güzel!'; msgT = 1.2; }
    if (raid !== null && !targets()) { // boss yenildi
      state = 'win'; stateT = 0; hunt.finish(true);
      coins += ECON.boss; if (!devOn()) store('sapan-coins', coins); // geçici ganimet; boss'un kendi ganimeti savaşla birlikte tasarlanacak
      earned = ECON.boss; jingle('win');
    } else if (!targets()) {
      state = 'win'; stateT = 0;
      var lost0 = load('sapan-fails'), fails = lost0 && lost0.l === level ? lost0.n : 0; store('sapan-fails', null);
      pegs.filter(function (p) { return p.type === 'h' || p.type === 'm' || p.type === 'z'; }).forEach(function (p, i) { p.gone = 0.1 + i * 0.07; }); // kalan sert engeller dağılır
      // cüzdan: eski bölüm çok az verir; kalan top bonusu yalnızca yeni bölümde ve bölümün kendi toplarından
      old = !!(load('sapan-stars') || {})[level] || (load('sapan-max') || 1) > level;
      bonus = old ? 0 : Math.max(0, Math.min(plan(level).ammo, ammo - bought)) * ECON.ball;
      var share = Math.max(0, ammo - bought) / plan(level).ammo, rank = share >= 1 / 3 ? 2 : share >= 1 / 6 ? 1 : 0;
      earned = old ? Math.min(ECON.oldCap, Math.round(score / ECON.oldPart)) : Math.min(ECON.cap, Math.round((score + bonus) * ECON.rate[rank]));
      score += bonus; coins += earned; if (!devOn()) store('sapan-coins', coins);
      jingle('win');
    } else if (ammo <= 0 && !pending && !incoming && !irons && !torches) {
      if (coins >= QPRICE) { state = 'offer'; stateT = 0; msg = 'toplar bitti!'; msgT = 99; } // önce hızlı top al
      else giveUp();
    } else { state = 'aim'; }
    if (score > best) { best = score; newBest = true; store('sapan-best', best); }
    if (state !== 'win') save();
    else if (raid !== null) store('sapan-save', { l: level, a: plan(level).ammo, s: 0, p: [], v: 5 }); // level zaten sıradaki bölüm
    else {
      var st = load('sapan-stars') || {};
      finale.start({ left: Math.max(0, ammo - bought), total: plan(level).ammo, level: level,
        quote: pickQuote('win', { blast: bombEnd, one: !bought && plan(level).ammo - ammo === 1, hard: plan(level).hard, stars: rank + 1,
          misses: misses, combo: topCombo, walls: walls, earned: old ? 0 : earned, level: level }),
        tags: [
          !bought && plan(level).ammo - ammo === 1 && 'tek', !ammo && 'sonTop', bought && 'para', fails >= 2 && 'inat',
          rank < 2 && misses >= 2 && 'iska', rank < 2 && walls >= 5 && 'duvar', topCombo >= 15 && (rank ? 'seri' : 'serizor'),
          !old && earned >= 350 && 'kazanc', rank === 2 && !misses && 'isabet'
        ].filter(Boolean) });
      var left = Math.max(0, ammo - bought) / plan(level).ammo; // satın alınan top yıldız kazandırmaz
      var had = starSum();
      st[level] = Math.max(st[level] || 0, left >= 1 / 3 ? 3 : left >= 1 / 6 ? 2 : 1);
      if (!devOn() || level <= (load('sapan-max') || 1)) store('sapan-stars', st); // geliştirici modunda atlanan bölüme yıldız yazılmaz
      if (!devOn()) store('sapan-max', Math.max(load('sapan-max') || 1, level + 1));
      store('sapan-save', { l: level + 1, a: plan(level + 1).ammo, s: 0, p: [], v: 5 });
      stars = starSum(); gain = stars - had;
      hunt.onWin(level, old); // sırada boss varsa kayıtlı kalır, geçişte başlar
    }
  }

  /* ---------- Güncelleme ---------- */
  var acc = 0, catchClock = 0;
  var intro = createIntro({
    g: function () { return g; }, WH: function () { return WH; }, FONT: FONT,
    tone: function (a, b, c, d, e) { tone(a, b, c, d, e); }, shake: function (n) { shake = Math.max(shake, n); },
    kit: { disc: disc, orb: orb, text: text, round: round, coin: coin, peg: drawPeg, color: function (i) { return theme()[i]; } },
    world: function () {
      var head = boss && boss.ready() ? boss.mark() : null;
      return { pegs: pegs, chance: coinChance(), coin: COIN_VALUE, irons: irons, ironAt: { x: ironX(), y: launchY() },
        catcher: catcher && !boss ? { x: catcherX(), y: WH - 46 } : null,
        boss: head && { x: head.x, y: head.y, head: BOSS_RULES.headHp, sword: BOSS_RULES.swordHp } };
    }
  });
  function introReady() { return state === 'aim' && !sliding && !aim && !pending && !incoming && !drops.length && !fuses.length && (!boss || boss.ready()); }
  function update(dt) {
    clock += dt; stateT += dt;
    if (state === 'over') deathCues(stateT - dt);
    if (starScreen()) winCues(stateT - dt);
    if (intro.active()) { intro.update(dt); shake = Math.max(0, shake - dt * 30); return; }
    if (introReady() && clock - born > 1.5 && intro.open()) return;
    catchClock += dt;
    orbit(dt);
    quickStep(dt);
    if (pending && state === 'aim' && !sliding && clock - born > 1.1) deliver();
    land(dt);
    soak(dt);
    if (state === 'fly') {
      acc += dt;
      while (acc >= STEP) { step(STEP); if (boss) boss.update(STEP, balls); acc -= STEP; }
      balls.forEach(function (b) {
        b.trail.push(b.x, b.y); if (b.trail.length > 24) b.trail.splice(0, 2);
        b.squash = Math.max(0, b.squash - dt * 7);
      });
    }
    if (boss && state !== 'fly') boss.update(dt, []);
    for (var i = fuses.length - 1; i >= 0; i--) {
      fuses[i].t -= dt;
      if (fuses[i].t <= 0) blast(fuses.splice(i, 1)[0]);
    }
    if (state === 'fly' && !balls.length && !fuses.length && !crystals.length && !pegs.some(function (p) { return p.wait > 0 || (p.type === 'm' && !p.col && !p.dead); }) && !(boss && boss.busy())) endShot();
    pegs.forEach(function (p) {
      if (p.type === 'm') p.look = balls[0];
      if (p.burst) p.burst = Math.max(0, p.burst - dt * 1.4);
      if (p.type === 'm' && !p.col && !p.dead) { // hakkı bitti: titrer, çatlar, parçalanır
        if (!p.die) { p.die = 0.8; tone(120, 0.5, 0.08, 'sawtooth'); }
        else if ((p.die -= dt) <= 0) breakUp(p, true);
      }
      if (p.wait > 0 && (p.wait -= dt) <= 0) { p.wait = 0; p.pop = 1.35; rings.push({ x: p.x, y: p.y, t: 0, c: PAPER, to: 25 }); tone(600 + Math.random() * 300, 0.06, 0.04, 'sine'); }
    });
    fly(crystals, dt, clock, function (p) { p.pop = 1.2; hooks.spark(p.x, p.y, PAPER, 6); tone(1200 + Math.random() * 500, 0.08, 0.04, 'sine'); });
    moveDrops(dt);
    pegs.forEach(function (p) {
      if (p.dead || !p.gone || (p.gone -= dt) > 0) return;
      if (p.type === 'm') return breakUp(p, false);
      p.dead = true; hooks.spark(p.x, p.y, PAPER, 8); hooks.ring(p.x, p.y, PAPER, 30); tone(200, 0.05, 0.03, 'sine');
    });
    if (state === 'win' && !starScreen() && stateT > 2.6 && !drops.length) { slide(function () { advance(); build(); save(); }); } // boss sonrası kendiliğinden geçer
    pegs.forEach(function (p) { p.cool -= dt;
            p.pv = (p.pv || 0) + ((1 - p.pop) * 320 - (p.pv || 0) * 17) * dt; p.pop = Math.max(0, p.pop + p.pv * dt); });
    shards.forEach(function (q) { q.t += dt; });
    shards = shards.filter(function (q) { return q.t < 0.9; });
    bits.forEach(function (q) { q.t += dt; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; });
    bits = bits.filter(function (q) { return q.t < 0.6; });
    rings.forEach(function (q) { q.t += dt; });
    rings = rings.filter(function (q) { return q.t < 0.35; });
    shake = Math.max(0, shake - dt * 30);
    pops.forEach(function (q) { q.t += dt; }); pops = pops.filter(function (q) { return q.t < 0.7; });
    comboT = Math.max(0, comboT - dt * 4);
    msgT = Math.max(0, msgT - dt);
    var counting = state === 'fly' && combo > 1;
    var say = counting ? 'x' + Math.min(combo, 20) : msgT > 0 && (shots > 0 || state !== 'aim') && state !== 'over' && state !== 'win' ? msg : '';
    if (say) {
      if (counting !== note.combo) note.a = Math.min(note.a, 0.35); // yazı değişirken yeniden belirir
      note.s = say; note.combo = counting; note.out = false; note.a = Math.min(1, note.a + dt * 7);
    } else { note.out = true; note.a = Math.max(0, note.a - dt * 2.6); }
    shown += (score - shown) * Math.min(1, dt * 12);
    if (score - shown < 1) shown = score;
  }

  /* ---------- Çizim ---------- */
  function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function orb(x, y, r, spin, iron) { g.save(); g.translate(x, y); g.rotate(spin || 0); if (iron) paintIron(g, r); else paintBall(g, r, worn); g.restore(); }
  function text(s, x, y, size, color, align, weight) {
    g.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    g.fillStyle = color; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  // Elle tasarlanmış zor bölümler: n normal, h kırılmaz, b bomba, s bölücü
  function special(n, mid) {
    var list = [], k = n / 8 - 1;
    function put(type, x, dy) {
      list.push({ x: x, y: mid + dy, r: 15, type: type, hp: type === 'h' ? RULES.hard.hp : 1, col: dy < 0 ? 2 : 3, pop: 1, cool: 0 });
    }
    function row(types, x, step, dy) { for (var i = 0; i < types.length; i++) if (types[i] !== ' ') put(types[i], x + i * step, dy); }
    function ring(types, radius, turn) { for (var i = 0; i < types.length; i++) { var a = i / types.length * TAU + turn; put(types[i], 180 + Math.cos(a) * radius, Math.sin(a) * radius); } }
    if (k % 4 === 0) { // kale: kapının ortasında bomba, iki yanda direk
      put('s', 180, -125); row('nnn', 126, 54, -65); row('nnn', 126, 54, -15); row('nnn', 126, 54, 35);
      row('h b h', 72, 54, 100); [-40, 25].forEach(function (y) { put('h', 60, y); put('h', 300, y); });
    } else if (k % 4 === 1) { // elmas
      put('h', 180, -140); row('n n', 126, 54, -95); row('n s n', 72, 54, -48); row('b n n b', 36, 48, 0);
      row('h n h', 72, 54, 48); row('n n', 126, 54, 95); put('h', 180, 140);
    } else if (k % 4 === 2) { // sıralı duvarlar, arada tamponlar
      row('nnnnnn', 45, 54, -115); row('nhn nhn', 36, 48, -55); row('b n s n b', 36, 36, 5);
      row('hn nh', 72, 54, 65); row('nnnn', 99, 54, 125);
    } else { // çifte halka, dört yönde kalkan
      ring('hnnhnnhnnhnn', 138, 0); ring('nnnnnn', 70, Math.PI / 6); put('b', 180, 0);
    }
    return list;
  }
  var sliding = false;
  function slide(change) { // eskisi solar, zemin renk değiştirir, yenisi aşağıdan dizilir
    if (sliding) return; sliding = true;
    var out = cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = function () {
      if (dead) return; stage.style.transition = 'background .3s'; change(); draw(); out.cancel();
      cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }).onfinish = function () { sliding = false; };
    };
  }
  function targets() { return boss ? boss.left() : pegs.filter(isTarget).length; }
  function flame(x, y, k, t) { // titreşen alev ve sıçrayan kıvılcımlar
    var sway = Math.sin(t * 11) * 1.6 * k, h = (9 + Math.sin(t * 17) * 1.8 + Math.sin(t * 29) * 1) * k;
    function drop(s, c) {
      var w = 4.6 * k * s, top = y - h * s;
      g.fillStyle = c; g.beginPath(); g.moveTo(x + sway * s, top);
      g.bezierCurveTo(x + w * 0.5, y - h * s * 0.45, x + w * 1.35, y + w * 0.9, x, y + w * 0.9);
      g.bezierCurveTo(x - w * 1.35, y + w * 0.9, x - w * 0.5, y - h * s * 0.45, x + sway * s, top); g.fill();
    }
    drop(1, '#FF6B57'); drop(0.68, '#FFC93C'); drop(0.36, PAPER);
    for (var i = 0; i < 3; i++) {
      var q = (t * 1.7 + i / 3) % 1, a = -Math.PI / 2 + (i - 1) * 0.95, d = (5 + q * 10) * k;
      disc(x + Math.cos(a) * d, y + Math.sin(a) * d + q * q * 5 * k, 1.7 * k * (1 - q), i === 1 ? PAPER : '#FFC93C');
    }
  }
  function drawPeg(p, colors) {
    var t = colors || theme(), r = p.r * p.pop;
    if (p.fire) return blaze(g, p.x, p.y, r, clock, p.x * 0.13 + p.y * 0.07, t[p.col] || t[2], t[1]);
    if (p.type === 'z') drawOrb(g, p, r, t[1], clock); else drawBase(p, colors);
    if (p.ice) drawShell(g, p, r, clock);
  }
  function drawBase(p, colors) {
    var t = colors || theme(), r = p.r * p.pop;
    if (p.type === 'm') return drawMachine(g, p, r, t, clock);
    disc(p.x + 3, p.y + 5, r, t[1]);
    if (p.type === 'b') { // bomba
      var k = r / 15, x = p.x, y = p.y + 2 * k;
      disc(x, y, 14 * k, INK); // gövde
      g.strokeStyle = PAPER; g.lineCap = 'round'; g.lineWidth = 2.5 * k;
      g.beginPath(); g.arc(x, y, 8.5 * k, Math.PI * 1.05, Math.PI * 1.4); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 9 * k; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(x + 6 * k, y - 10 * k); g.lineTo(x + (p.ice ? 9 : 11) * k, y - (p.ice ? 12 : 15) * k); g.stroke(); // tapa
      if (p.ice) return; // donmuş bomba: fitil ve ateş sönük, buzdan taşmaz
      g.strokeStyle = '#D99A5B'; g.lineWidth = 2.5 * k; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 11 * k, y - 15 * k); g.quadraticCurveTo(x + 13 * k, y - 20 * k, x + 17 * k, y - 18 * k); g.stroke(); // fitil
      flame(x + 17 * k, y - 18 * k, k, clock + p.x * 0.07);
    } else if (p.type === 's') { // üçe bölen
      disc(p.x, p.y, r, PAPER);
      for (var i = 0; i < 3; i++) { var a = i / 3 * TAU + clock * 1.6; disc(p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a) * r * 0.45, r * 0.22, INK); }
    } else if (p.type === 'h') {
      disc(p.x, p.y, r + 2, INK); disc(p.x, p.y, Math.max(0, r - 1), PAPER); disc(p.x, p.y, Math.max(0, r - 5), '#8D93AD'); // küçülürken yarıçap eksiye inmesin
      g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
      if (p.hp > 1) { g.moveTo(p.x - 4, p.y - 4); g.lineTo(p.x + 4, p.y + 4); g.moveTo(p.x + 4, p.y - 4); g.lineTo(p.x - 4, p.y + 4); }
      else { g.moveTo(p.x - 2, p.y - r + 2); g.lineTo(p.x + 3, p.y - 3); g.lineTo(p.x - 3, p.y + 3); g.lineTo(p.x + 2, p.y + r - 2); } // çatlak
      g.stroke();
    } else if (p.type === 'q') { // kıvılcım: dört köşeli yıldız
      g.beginPath();
      for (var j = 0; j < 8; j++) { var an = j / 8 * TAU + clock * 2, d = j % 2 ? r * 0.48 : r * 1.25; g.lineTo(p.x + Math.cos(an) * d, p.y + Math.sin(an) * d); }
      g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = t[2]; g.fill();
    } else {
      disc(p.x, p.y, r, t[p.col]);
    }
  }
  function drawFlying(p) { if (p.wait < 0.32) drawEject(g, p.from, p, 1 - p.wait / 0.32, drawPeg); }
  /* ---------- Kayıp: titre, dökül, kuru kafa ---------- */
  var QUAKE = 0.7; // dökülmeden önceki titreme süresi
  function ease(a, b) { return Math.max(0, Math.min(1, (stateT - a) / b)); }
  function back(k) { return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); }
  function rise(x, y, seed, paint) { // yeni bölüm: aşağıdan titreyerek çıkıp yerine dizilir
    var t = clock - born - (y / WH) * 0.35 - seed * 0.12; // üsttekiler önce yerleşir
    if (t >= 0.9) { paint(); return; }
    if (t <= 0) return;
    var k = Math.min(1, t / 0.65), up = 1 + 1.9 * Math.pow(k - 1, 3) + 0.9 * Math.pow(k - 1, 2);
    var amp = 4.5 * (1 - t / 0.9);
    g.save();
    g.translate(x + Math.sin(t * 58 + seed * 40) * amp, y + (1 - up) * (WH - y + 90) + Math.cos(t * 47 + seed * 70) * amp * 0.5);
    g.rotate((seed - 0.5) * 0.9 * (1 - k)); g.translate(-x, -y); paint(); g.restore();
  }
  function loose(x, y, paint, key) { // bölüm girişinde yükselir, kayıpta düşer
    var seed = Math.abs(Math.sin((key === undefined ? x : key) * 12.9 + y * 78.2) * 437.5) % 1;
    var cleared = starScreen(); // bölüm geçildi: kalanlar ve sapan sahneden çekilir
    if (state !== 'over' && !cleared) { rise(x, y, seed, paint); return; }
    var f = stateT - (cleared ? 0.2 : QUAKE) - (1 - y / WH) * 0.35 - seed * 0.16; // alttakiler önce düşer
    var amp = cleared ? 0 : ease(0, QUAKE) * 3.5, dx, dy, a = 0;
    if (f < 0) { dx = Math.sin(stateT * 61 + seed * 40) * amp; dy = Math.cos(stateT * 53 + seed * 70) * amp * 0.6; }
    else { dx = (seed - 0.5) * 90 * f; dy = 1500 * f * f - 120 * f; a = (seed - 0.5) * 7 * f; }
    if (y + dy > WH + 140) return;
    g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.translate(-x, -y); paint(); g.restore();
  }
  function skull(x, y, jaw, color) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y - 10, 52, 0, TAU); g.fill();
    round(x - 38, y + 8, 76, 34, 14); g.fill();
    round(x - 27, y + 36 + jaw, 54, 24, 11); g.fill();
  }
  var tall = 0;
  var LOST_DONE = 2.9; // kayıp ekranının son hareketi (puan ve cüzdan sayacı, 2 + 0.8 sn) bittikten sonra
  function air() { return (WH < 700 ? 2 : 28) + tall; }
  function lostY() { return WH < 700 ? 158 : Math.max(180, WH * 0.27); }
  function popIn(x, y, at, paint) { // zıplayarak belirir
    var k = ease(at, 0.4); if (!k) return;
    var s = back(k); g.save(); g.translate(x, y); g.scale(s, s); paint(); g.restore();
  }
  function card(x, y, at, big, small, icon, hot) { // puan / cüzdan kutusu
    popIn(x, y, at, function () {
      g.fillStyle = INK; round(-66, -38, 132, 88, 22); g.fill();
      g.fillStyle = PAPER; round(-66, -44, 132, 88, 22); g.fill();
      icon(0, -23);
      text(String(big), 0, 6, 26, INK);
      if (hot) { g.fillStyle = '#E5432F'; round(-46, 20, 92, 18, 9); g.fill(); }
      text(small, 0, 29, 11, hot ? PAPER : '#6B6557', 'center', 700);
    });
  }
  function star(x, y) {
    g.fillStyle = '#F2A900'; g.beginPath();
    for (var i = 0; i < 10; i++) { var a = i / 10 * TAU - TAU / 4, r = i % 2 ? 5 : 11; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fill();
  }
  function point(x, y) { disc(x, y, 10, '#FF7A8A'); disc(x, y, 4, PAPER); }
  function coin(x, y) { disc(x, y, 10, '#FFC93C'); g.strokeStyle = '#D99A1E'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.stroke(); }
  function stats(y) { // kalan hedefler top olarak, puan ve cüzdan kutu olarak
    var left = pegs.filter(isTarget);
    var more = left.length > 7 ? left.length - 6 : 0, list = more ? left.slice(0, 6) : left;
    var n = list.length + (more ? 1 : 0), x0 = WW / 2 - (n - 1) * 19;
    list.forEach(function (p, i) {
      popIn(x0 + i * 38, y + 138, 1.65 + i * 0.07, function () {
        var wob = 1 + Math.sin(stateT * 4 - i * 0.7) * 0.05; g.scale(wob, wob);
        drawPeg({ x: 0, y: 0, r: 15, pop: 1, type: p.type, hp: p.hp, col: p.col });
      });
    });
    if (more) popIn(x0 + list.length * 38, y + 138, 2.05, function () { text('+' + more, 0, 0, 17, PAPER); });
    if (boss) for (var s = 0, m = boss.left(); s < m; s++) popIn(WW / 2 + (s - (m - 1) / 2) * 46, y + 143, 1.65 + s * 0.07, function () { boss.icon(g, 0, 0, 0.36); });
    var a = ease(1.8, 0.3);
    g.globalAlpha = a; text(boss ? boss.left() + ' kafa kaldı' : left.length + ' hedef kaldı', WW / 2, y + 170, 13, PAPER, 'center', 600); g.globalAlpha = 1;
    var c = 1 - Math.pow(1 - ease(2, 0.8), 3); // sayılar akarak dolar
    card(WW / 2 - 74, y + 232, 1.85, stars, 'toplam yıldız', star);
    var pay = convert(score, Math.floor(score * ECON.lose) > comfort ? 'en çok ' + comfort + ' para' : '%3’ü paraya', comfort, 2.4, y + 209, 1.5);
    card(WW / 2 + 74, y + 232, 1.97, devOn() ? '∞' : coins - comfort + pay.value, pay.value ? 'cüzdan +' + pay.value : 'cüzdan', coin);
    pay.fly();
  }
  function deathKind() { return boss ? 'blade' : plan(level).hard ? 'fire' : null; }
  function deathCues(was) { // tutuşma ve saplanma anının sesi, sarsıntısı
    var kind = deathKind();
    function at(s) { return was < s && stateT >= s; }
    if (kind === 'fire' && at(FIRE_AT)) { shake = 13; jingle('fire'); jingle('boom'); }
    if (kind === 'blade') {
      if (at(HIT_AT - 0.12)) jingle('throw');
      if (at(HIT_AT)) { shake = 18; jingle('chop'); jingle('break'); jingle('clang', 0.04); }
    }
  }
  function lost() {
    var t = theme(), y = lostY();
    g.fillStyle = 'rgba(20,20,43,' + 0.35 * ease(0.8, 0.5) + ')'; g.fillRect(-WW, -WH, WW * 3, WH * 3);
    var k = ease(1.15, 0.5);
    if (k > 0) {
      var land = stateT - 1.65, jaw = land > 0 && land < 0.6 ? Math.abs(Math.sin(land * 21)) * 11 * (1 - land / 0.6) : 0;
      g.save(); g.translate(WW / 2, y - (1 - back(k)) * -170); g.rotate(Math.sin(k * 9) * 0.16 * (1 - k));
      if (WH < 700) g.scale(0.76, 0.76); // kısa ekranda kuru kafa küçülür, yazıya yer açılır
      var kind = deathKind();
      if (kind === 'blade') drawBlade(g, stateT, jaw, t[1], boss.sword);
      else if (kind === 'fire') drawFire(g, stateT, jaw, t[1]);
      else {
        skull(7, 9, jaw, t[1]); skull(0, 0, jaw, PAPER);
        disc(-21, -6, 15, INK); disc(21, -6, 15, INK);
        g.fillStyle = INK; g.beginPath(); g.moveTo(0, 12); g.lineTo(8, 26); g.lineTo(-8, 26); g.closePath(); g.fill();
        for (var i = -1; i <= 1; i++) { round(i * 13 - 2, 40 + jaw, 4, 13, 2); g.fill(); }
      }
      g.restore();
    }
    var a = ease(1.55, 0.35);
    if (a > 0) {
      g.globalAlpha = a;
      headline(y + (WH < 700 ? 90 : 109) + (1 - back(a)) * 24);
      g.globalAlpha = 1;
    }
    stats(y + air()); // yazıya nefes payı
  }
  /* ---------- Bölüm sonu: yıldız ekranı (çizimi win.js'te) ---------- */
  function starScreen() { return state === 'win' && raid === null && !escaped; }
  var finale = createWin({ g: function () { return g; }, FONT: FONT, disc: disc, orb: orb, text: text, round: round });
  function winY() { return WH < 700 ? 190 : Math.max(204, WH * 0.28); }
  function winCues(was) {
    finale.cues(was, stateT, {
      shot: function () { jingle('throw'); },
      star: function (k) { shake = 9 + k * 4; jingle('thud'); jingle(k === 2 ? 'drum' : 'clang', 0.03); if (k === 2) jingle('boom', 0.06); },
      ball: function () { tone(988, 0.1, 0.07, 'sine'); }
    });
  }
  function convert(points, label, amount, t0, ty, at) { // sonuç ve kayıp ekranı ortak
    var n = amount ? Math.min(10, Math.ceil(amount / 10)) : 0, landed = 0, i;
    var show = ease(at, 0.3), part = ease(t0, 0.35), t = stateT - t0 - 0.35;
    g.save(); g.globalAlpha *= show;
    text(String(points), 20, 72, points > 9999 ? 22 : 28, PAPER, 'left'); // 5 hane bölüm yazısına taşmasın
    var wide = Math.max(90, g.measureText(String(points)).width + 36);
    text('puan', 20 + wide - 32, 75, 12, PAPER, 'left', 600);
    var gw = Math.max(7, wide * (points ? Math.min(1, amount / points) : 0));
    g.fillStyle = 'rgba(20,20,43,.55)'; round(20, 89, wide, 7, 3.5); g.fill();
    if (amount && part) { g.fillStyle = '#FFC93C'; round(20, 89, gw * part, 7, Math.min(3.5, gw * part / 2)); g.fill(); }
    g.globalAlpha *= part;
    text(label, 20, 108, 12, '#FFC93C', 'left', 700);
    g.restore();
    for (i = 0; i < n; i++) if (t >= i * 0.09 + 0.6) landed++;
    return { value: n ? Math.round(amount * landed / n) : 0, fly: function () {
      for (var j = 0; j < n; j++) {
        var k = (t - j * 0.09) / 0.6;
        if (k <= 0 || k >= 1) continue;
        var sx = 20 + gw / 2;
        spinCoin(sx + (WW / 2 + 74 - sx) * (1 - (1 - k) * (1 - k)), 92 + (ty - 92) * k * k, 0.8, k * 10);
      }
    } };
  }
  function won() {
    var y = winY(), c = out3Count(1.25, 0.8), r = finale.result();
    var bank = { x: WW / 2 - 74, y: y + 218 };
    var total = Math.round((score - bonus) * c + bonus * finale.banked(stateT));
    var o = {
      y: y, WH: WH, shade: theme()[1], colors: [theme()[2], theme()[3], PAPER, '#FFC93C'],
      from: { x: WW / 2, y: launchY() }, slot: slot, bank: bank, each: r.left && bonus ? Math.round(bonus / r.left) : 0
    };
    finale.backdrop(stateT, o);
    var t0 = Math.max(r.done, 2) + 0.2, add = Math.max(0, Math.min(1, (stateT - t0) / 0.6)); // yıldızlar oturduktan sonra
    card(bank.x, bank.y, 1.2, stars - gain + Math.round(gain * add), gain && add ? '+' + gain + ' yıldız' : 'toplam yıldız', star);
    var full = !old && Math.round(total * ECON.rate[r.stars - 1]) <= earned;
    var label = old ? 'eski bölüm' : full ? ['%15’i', '%20’si', '%30’u'][r.stars - 1] + ' paraya' : 'en çok ' + earned + ' para';
    var pay = convert(total, label, earned, t0 + 0.5, y + 195, 0.6);
    card(WW / 2 + 74, y + 218, 1.3, devOn() ? '∞' : coins - earned + pay.value, pay.value ? 'cüzdan +' + pay.value : 'cüzdan', coin);
    if (gain && add && stateT < t0 + 1) { // yıldız kartından yükselen +3
      var up = (stateT - t0); g.save(); g.globalAlpha = Math.min(1, up * 6, (1 - up) * 3); text('+' + gain, bank.x + 40, bank.y - 30 - up * 26, 22, '#FFC93C', 'center', 800); g.restore();
    }
    finale.draw(stateT, o);
    pay.fly();
  }
  function out3Count(at, len) { return 1 - Math.pow(1 - ease(at, len), 3); }

  function draw() {
    score_music();
    var t = theme(), i;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = t[0]; g.fillRect(0, 0, W, H);
    if (t.length > 4) { g.fillStyle = t[4]; g.fillRect(W / 2, 0, W / 2, H); } // özel bölüm: zemin yarı yarıya
    var sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    function place(cam) { // cam varsa tanıtım kamerası
      g.setTransform(dpr * K, 0, 0, dpr * K, dpr * (OX + sx * K), dpr * (OY + sy * K));
      if (cam) { g.translate(cam.x, cam.y); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy); }
    }
    place(intro.camera());
    if (OX > 1) { g.fillStyle = t[1]; g.fillRect(-6, 0, 6, WH); g.fillRect(WW, 0, 6, WH); }

    if (boss) boss.scenery(g);
    else if (SPECIAL[level] && SPECIAL[level].art) drawArt(SPECIAL[level].art);
    if (boss) { // kayıpta ejderha da diğer parçalar gibi aşağı dökülür
      var f = state === 'over' ? Math.max(0, stateT - QUAKE) : 0;
      if (f < 1.2) { g.save(); g.translate(state === 'over' && !f ? Math.sin(stateT * 60) * 3 : 0, 900 * f * f); boss.draw(g); g.restore(); }
    }
    pegs.forEach(function (p) { if (!p.dead && !intro.hides(p)) loose(p.x, p.y, function () { if (p.wait > 0) drawFlying(p); else drawPeg(p); }); });
    drawZaps();
    drawCrystals(g, crystals, clock);
    drawShards(g, shards);
    rings.forEach(function (q) {
      var k = Math.min(1, q.t / 0.35), r = 10 + (q.to - 10) * (1 - Math.pow(1 - k, 3));
      g.strokeStyle = q.c; g.lineWidth = 5 * (1 - k) + 0.01; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke();
    });
    bits.forEach(function (q) { disc(q.x, q.y, q.r * (1 - q.t / 0.6), q.c); });
    pops.forEach(function (q) {
      if (q.gold) { // yere değen paranın değeri
        g.save(); g.globalAlpha *= Math.min(1, (0.7 - q.t) * 5);
        var px = Math.max(24, Math.min(WW - 24, q.x)), py = q.y - 14 - q.t * 46;
        text(q.word, px + 1.5, py + 2, 19, INK); text(q.word, px, py, 19, '#FFC93C'); g.restore(); return;
      }
      text(q.word || '+' + q.v, q.word ? Math.max(48, Math.min(WW - 48, q.x)) : q.x, q.y - 14 - q.t * 46, Math.max(1, 12 * Math.min(1, (0.7 - q.t) * 5)), PAPER);
    });

    /* yakalayıcı */
    var cx = catcherX(), cy = WH - 46;
    if (catcher && !boss && !intro.covers('catcher')) loose(cx, cy, function () {
      g.fillStyle = INK; round(cx - 36, cy - 2, 72, 22, 11); g.fill();
      g.fillStyle = PAPER; round(cx - 36, cy - 6, 72, 22, 11); g.fill();
      text('+1', cx, cy + 6, 14, INK);
    }, WW / 2);

    /* toplar */
    balls.forEach(function (b) {
      g.strokeStyle = t[1]; g.lineCap = 'round';
      g.save(); if (b.slip) g.globalAlpha *= 0.45;
      for (var j = 2; j < b.trail.length; j += 2) {
        g.lineWidth = (b.iron ? IR * 1.9 : BR * 1.5) * j / b.trail.length;
        g.beginPath(); g.moveTo(b.trail[j - 2], b.trail[j - 1]); g.lineTo(b.trail[j], b.trail[j + 1]); g.stroke();
      }
      g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx));
      var s = b.iron ? -b.squash * 0.06 : Math.min(0.28, Math.hypot(b.vx, b.vy) / 3200) - b.squash * 0.3; // demir esnemez
      if (b.torch > 0 || b.burn) { // alev topu / tutuşmuş top
        g.restore(); g.save(); g.translate(b.x, b.y);
        if (b.torch > 0) torch(g, BR + 2, clock, Math.atan2(-b.vy, -b.vx)); else blaze(g, 0, 0, BR + 1, clock, 0, PAPER);
      } else { g.scale(1 + s, 1 - s); orb(0, 0, b.iron ? IR : worn === 'klasik' ? BR : BR + 1, b.age * (b.iron ? 4 : 9), b.iron); } g.restore();
      g.restore();
    });

    /* sapan */
    var ly = launchY(), v = velocity(), px = WW / 2, py = ly;
    if (state !== 'aim') seat = null;
    if (state === 'aim') shotAt = null; else if (shotAt === null) shotAt = clock;
    loose(WW / 2, ly, function () {
    if (state !== 'aim') {
      var tw = Math.max(0, 1 - (clock - shotAt) / 0.45), by = ly + Math.sin((clock - shotAt) * 38) * 22 * tw * tw;
      g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(WW / 2 - 24, ly); g.quadraticCurveTo(WW / 2, by, WW / 2 + 24, ly); g.stroke(); }
    if (state !== 'aim') { disc(WW / 2 - 24, ly, 7, PAPER); disc(WW / 2 + 24, ly, 7, PAPER); }
    });
    if (state === 'aim') loose(WW / 2, ly, function () {
      var kind = boss && boss.busy() ? null : torchOn() ? 'torch' : armed() ? 'iron' : ammo > 0 ? 'ball' : null;
      if (kind !== seat) { seat = kind; seatT = clock; }
      var k = aim ? 1 : Math.min(1, Math.max(0, (clock - seatT) / 0.42)), e = k * k * (3 - 2 * k);
      if (armed()) py += 9 * e; // ağırlık lastiği sarkıtır
      else py += Math.sin(Math.max(0, Math.min(1, (clock - seatT - 0.42) / 0.22)) * Math.PI) * 4; // yumuşak oturma
      if (aim && v) { px -= v.x / Math.hypot(v.x, v.y) * v.p * 34; py -= v.y / Math.hypot(v.x, v.y) * v.p * 34; }
      g.lineWidth = armed() ? 6 : 4; g.strokeStyle = INK;
      g.beginPath(); g.moveTo(WW / 2 - 24, ly); g.lineTo(px, py); g.lineTo(WW / 2 + 24, ly); g.stroke();
      disc(WW / 2 - 24, ly, 7, PAPER); disc(WW / 2 + 24, ly, 7, PAPER);
      if (kind) {
        var from = armed() ? { x: ironX(), y: ly } : slot(Math.min(11, ammo - 1)), r0 = armed() ? 13 : 6;
        if (torchOn()) { g.save(); g.translate(px, py); torch(g, BR + 2, clock, -Math.PI / 2); g.restore(); } else
        orb(from.x + (px - from.x) * e, from.y + (py - from.y) * e - Math.sin(e * Math.PI) * 46, r0 + ((armed() ? IR + 2 : BR + 2) - r0) * e, (e - 1) * 5, armed());
      }
      if (v) { // yol tahmini
        var b = { x: WW / 2, y: ly, vx: v.x, vy: v.y, iron: armed() }, n = 0;
        for (i = 1; i <= 170 && n < (boss ? 5 : 14); i++) {
          move(b, STEP);
          if ((boss && boss.hits(b.x, b.y, BR)) || pegs.some(function (p) { return Math.hypot(p.x - b.x, p.y - b.y) < p.r + (armed() ? IR : BR); })) { disc(b.x, b.y, 6, PAPER); break; }
          if (i % 12 === 0) { disc(b.x, b.y, 4 - n * 0.2, PAPER); n++; }
        }
      } else if (shots === 0 && !aim && kind && !intro.active()) text('geri çek, bırak', WW / 2, ly - 46, 17, PAPER);
    });

    /* üst bilgi */
    place(null);
    var hy = 74;
    var dp = current(), red = dp.hard || dp.boss, ink = red ? PAPER : INK;
    // sonuç ekranında üst bilgi yukarı kayıp kaybolur, yerine küçük bölüm yazısı belirir
    var end = state === 'over' || starScreen(), gone = end ? Math.min(1, stateT / 0.35) : 0;
    if (gone < 1) {
      g.save(); g.globalAlpha *= 1 - gone; g.translate(0, -gone * gone * 60);
      g.fillStyle = INK; round(WW / 2 - 56, hy - 30, 112, 58, 20); g.fill();
      g.fillStyle = red ? '#E5432F' : PAPER; round(WW / 2 - 56, hy - 35, 112, 58, 20); g.fill();
      text(dp.boss ? 'ARA' : SPECIAL[level] ? SPECIAL[level].title : 'BÖLÜM', WW / 2, hy - 20, 10, ink);
      text(dp.boss ? 'BOSS' : String(level), WW / 2, hy + 4, dp.boss ? 26 : 30, ink);
      g.save(); g.translate(30, hy - 10); star(0, 0); g.restore(); text(String(stars), 46, hy - 9, 22, PAPER, 'left');
      var n = targets();
      if (boss) text(n + ' ' + (hunt.BOSSES[raid].unit || 'kafa'), 20, hy + 13, 12, PAPER, 'left', 600);
      else if (n > 0) {
        var had = leftNote; clearedAt = null; leftNote = n <= 5 ? 'son ' + n + ' hedef' : '';
        if (leftNote) {
          if (!had) hintAt = clock;
          var h = Math.min(1, (clock - hintAt) / 0.6); h = h * h * (3 - 2 * h); // yumuşak belirme
          g.save(); g.globalAlpha *= h; text(leftNote, 20 - (1 - h) * 10, hy + 13, 13, PAPER, 'left', 700); g.restore();
        }
      }
      else if (leftNote) {
        if (clearedAt === null) clearedAt = clock;
        var wipe = Math.max(0, Math.min(1, (clock - clearedAt - 0.15) / 0.45));
        if (wipe < 1) { g.save(); g.beginPath(); g.rect(0, hy, 20 + 110 * (1 - wipe), 28); g.clip(); text(leftNote, 20, hy + 13, 13, PAPER, 'left', 700); g.restore(); }
      }
      g.restore();
    }
    if (end && !boss) {
      var came = Math.max(0, Math.min(1, (stateT - 0.45) / 0.35)), up = 1 - Math.pow(1 - came, 3);
      g.save(); g.globalAlpha *= up; text((SPECIAL[level] ? SPECIAL[level].title : 'Bölüm') + ' ' + level, WW / 2, hy - 14 - (1 - up) * 14, 18, PAPER); g.restore();
    }
    if (boss) boss.bars().forEach(function (v, i) { // her kafanın canı ayrı bölme
      var x = WW / 2 - 80 + i * 55;
      g.fillStyle = INK; round(x, hy + 30, 50, 12, 6); g.fill();
      if (v > 0) { g.fillStyle = '#FF6B57'; round(x + 3, hy + 33, Math.max(6, 44 * v), 6, 3); g.fill(); }
    });
    if (!starScreen()) for (i = 0; i < Math.min(reserve(), 12); i++) (function (x, y) { loose(x, y, function () { orb(x, y, worn === 'klasik' ? 5.5 : 6.5); }); })(20 + i * 15, launchY() + 30);
    if (!starScreen() && reserve() > 12) text('+' + (reserve() - 12), 20 + 12 * 15 + 2, launchY() + 30, 13, PAPER, 'left');

    if (note.a > 0) {
      var na = note.a * note.a * (3 - 2 * note.a); // yumuşak geçiş
      g.save(); g.globalAlpha = na; g.translate(WW / 2, launchY() - (note.combo ? 40 : 70) - (note.out ? (1 - na) * 16 : 0));
      g.scale(0.85 + 0.15 * na, 0.85 + 0.15 * na); text(note.s, 0, 0, note.combo ? 30 + comboT * 12 : 26, PAPER);
      if (note.combo && score > shotStart) text('+' + (score - shotStart), 0, -30 - comboT * 6, 16, '#FFC93C', 'center', 800);
      g.restore();
    }

    if (state === 'aim' && irons > 0) loose(ironX(), ly, function () { // balyoz seçici
      var x = ironX(), y = ly;
      disc(x, y + 4, 27, INK); disc(x, y, 27, armed() ? '#FFC93C' : PAPER); orb(x, y, 13, 0, true);
      disc(x + 20, y - 18, 11, INK); text(String(irons), x + 20, y - 18, 13, PAPER);
      text(armed() ? 'takılı' : 'balyoz', x, y + 42, 12, PAPER);
    });

    puffs.forEach(function (s) { if (s.t < 0) return; g.globalAlpha = 0.6 * (1 - s.t / 0.6); disc(s.x, s.y - s.t * 40, 4 + s.t * 14, PAPER); g.globalAlpha = 1; });
    if (heat && heat.done) drawRain(g, WW, WH, heat.rain);
    if (heat && !heat.done && (state === 'aim' || state === 'fly')) { // yağmur barı
      var fill = heat.got / heat.need;
      g.fillStyle = INK; round(110, 114, 140, 18, 9); g.fill();
      g.fillStyle = '#5CC8FF'; if (fill > 0) { round(113, 117, Math.max(12, 134 * fill), 12, 6); g.fill(); }
      text(heat.got + ' / ' + heat.need, 180, 123.5, 11, PAPER);
      disc(104, 126, 9, '#5CC8FF'); g.beginPath(); g.moveTo(96.5, 121); g.lineTo(104, 108); g.lineTo(111.5, 121); g.fill();
    }
    if (state === 'aim' && torches > 0) { // alev topu seçici
      disc(46, ly - 62, 27, INK); disc(46, ly - 66, 27, torchOn() ? '#FFC93C' : PAPER);
      g.save(); g.translate(46, ly - 61); torch(g, 10, clock, -Math.PI / 2); g.restore();
      disc(66, ly - 84, 11, INK); text(String(torches), 66, ly - 84, 13, PAPER); text(torchOn() ? 'takılı' : 'alev', 46, ly - 28, 12, PAPER);
    }
    drawFlyers();
    if (boss) boss.intro(g, WW, WH, FONT);
    if (state === 'over') lost();
    if (state === 'offer') drawQuick();
    if (starScreen()) won();
    else if (state === 'win') { // boss sonucu
      var o = 1 - Math.pow(1 - Math.min(1, stateT / 0.45), 3), y = WH * 0.46;
      g.save(); g.translate(WW / 2, y); g.scale(o, o);
      g.fillStyle = t[1]; round(-134, -88, 268, 196, 30); g.fill();
      g.fillStyle = PAPER; round(-140, -98, 268, 196, 30); g.fill();
      text(escaped ? 'bu sefer kaçtı' : hunt.BOSSES[raid].name + ' yenildi!', -6, -38, 26, INK);
      text(escaped ? 'yola devam' : 'ganimet senin', -6, 6, 15, INK, 'center', 600);
      if (!escaped) text('+' + earned + ' puan cüzdana', -6, 48, 16, INK);
      g.restore();
    }
    drawDrops();
    intro.draw(place);
  }
  function round(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  /* ---------- Dokunma ---------- */
  function pos(e) { return { x: (e.offsetX - OX) / K, y: (e.offsetY - OY) / K }; }
  var pid = null;
  function ironX() { return WW - 46; }
  cv.addEventListener('pointerdown', function (e) {
    if (soundOn) { try { sfx(unlock(), '', 0); } catch (x) {} score_music(); }
    if (boss && boss.busy()) return; // ejderha gelmeden nişan alınamaz
    var p = pos(e);
    if (paused) return;
    if (intro.active()) return; // tanıtım yalnızca "Devam" düğmesiyle geçilir
    if (state === 'aim' && intro.pending()) return; // tanıtım açılmadan nişan alınmaz
    if (state === 'offer') { quickCancel(p); return; }
    if (state !== 'aim' || pid !== null || clock - born < 1) return;
    pid = e.pointerId;
    try { cv.setPointerCapture(pid); } catch (err) {}
    if (irons > 0 && Math.hypot(p.x - ironX(), p.y - launchY()) < 34) { // balyozu tak / çıkar
      wantT = false; want = !armed(); store('sapan-armed', want); thud(want ? 3 : 0); return;
    }
    if (torches > 0 && Math.hypot(p.x - 46, p.y - launchY() + 66) < 34) { wantT = !torchOn(); if (wantT) { want = false; store('sapan-armed', want); } thud(2); return; }
    msgT = 0; aim = { sx: p.x, sy: p.y, x: p.x, y: p.y };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid || !aim) return;
    var p = pos(e); aim.x = p.x; aim.y = p.y;
    });
  cv.addEventListener('pointerup', function (e) { if (e.pointerId === pid) { pid = null; fire(); } });
  ['touchstart', 'touchmove', 'touchend'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  cv.addEventListener('pointercancel', function (e) { if (e.pointerId === pid) { pid = null; aim = null; } });


  // wiki, animasyonlarını oyunun kendi çizim fonksiyonlarıyla yapar
  function wikiKit() {
    return {
      paint: function (ctx, fn) { var main = g; g = ctx; try { fn(); } finally { g = main; } },
      disc: disc, orb: orb, text: text, round: round, flame: flame, coin: coin, star: star, peg: drawPeg,
      plan: plan, layout: layoutFor, theme: themeFor, now: theme(), bottom: launchY() - 150,
      econ: ECON, chance: coinChance(), coinValue: COIN_VALUE,
    };
  }
  function wiki() { openWiki(root, theme()[0], wikiKit()); }

  var pauseBtn = document.createElement('label'), menu = document.createElement('div');
  pauseBtn.className = 'pause'; pauseBtn.setAttribute('aria-label', 'Duraklat');
  menu.className = 'menu pattern';
  var hx = '<input type="checkbox" switch class="hx" tabindex="-1" aria-hidden="true">';
  pauseBtn.innerHTML = hx;
  menu.innerHTML = '<label data-a="wiki" class="wikitab">' + BOOK + '<span><b>Oyun Wikisi</b><small>Ne ne işe yarıyor?</small></span><em>›</em>' + hx + '</label><div><h2>Duraklatıldı</h2><label data-a="go"><span>Devam et</span>' + hx + '</label><div class="icons"><label data-a="shop" class="ic bag" aria-label="Dükkan">' + STALL + hx + '</label><label data-a="again" class="ic" aria-label="Yeniden başlat"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8M21 3v5h-5"/></svg>' + hx + '</label><label data-a="snd" class="snd ic" aria-label="Ses"><svg viewBox="0 0 32 32"><path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor"/><path class="w1" d="M21 12q3 4 0 8"/><path class="w2" d="M24.5 8.5q6 7.5 0 15"/><path class="x" d="M5 5l22 22"/></svg>' + hx + '</label></div><label data-a="exit"><span>Bölümler</span>' + hx + '</label><label data-a="home"><span>Ana menü</span>' + hx + '</label>' + (devOn() ? '<label data-a="reset" class="devreset" aria-label="Tüm ilerlemeyi sıfırla">Sıfırla' + hx + '</label>' : '') + '</div>';
  // tanıtımdaki "Devam": tuvaldeki çizimin üstünde görünmez düğme; anahtar iOS'ta, vibrate Android'de titretir
  var introBtn = document.createElement('label');
  introBtn.className = 'introgo'; introBtn.setAttribute('aria-label', 'Devam'); introBtn.innerHTML = hx;
  introBtn.onchange = function () {
    try { if (navigator.vibrate) navigator.vibrate(14); } catch (e) {}
    intro.tap();
  };
  var retry = document.createElement('label');
  retry.className = 'retry'; retry.innerHTML = '<span>Yeniden oyna</span>' + hx;
  retry.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return;
    setTimeout(function () { if (!dead && state === 'over') slide(newGame); }, 50);
  };
  var shopBtn = document.createElement('label');
  shopBtn.className = 'retry bag'; shopBtn.setAttribute('aria-label', 'Dükkan'); shopBtn.innerHTML = STALL + hx;
  var homeBtn = document.createElement('label'); // kayıp ekranında duraklatın yerine
  homeBtn.className = 'home'; homeBtn.setAttribute('aria-label', 'Bölümler');
  homeBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3l9.5 8.2a1 1 0 0 1-.7 1.8H19v7a1 1 0 0 1-1 1h-4v-6h-4v6H6a1 1 0 0 1-1-1v-7H3.200a1 1 0 0 1-.7-1.800z"/></svg>' + hx;
  homeBtn.onclick = function (e) { if (e.target.tagName !== 'INPUT') setTimeout(function () { if (!dead) onExit(); }, 50); };
  shopBtn.onclick = function (e) { if (e.target.tagName !== 'INPUT') setTimeout(function () { if (!dead && state === 'over') shop(); }, 50); };
  var quickBtn = document.createElement('label');
  quickBtn.className = 'quick'; quickBtn.setAttribute('aria-label', 'Hızlı top al'); quickBtn.innerHTML = hx;
  quickBtn.onclick = function (e) { if (e.target.tagName !== 'INPUT') quickBuy(); };
  var nextBtn = document.createElement('label'); // yıldız ekranı: devam et ya da aynı bölümü tekrar oyna
  nextBtn.className = 'retry'; nextBtn.innerHTML = '<span>Devam</span>' + hx;
  var againBtn = document.createElement('label');
  againBtn.className = 'retry alt'; againBtn.innerHTML = '<span>Tekrar oyna</span>' + hx;
  function leaveWin(go) {
    return function (e) {
      if (e.target.tagName === 'INPUT') return;
      setTimeout(function () { if (!dead && starScreen() && !sliding) slide(go); }, 50);
    };
  }
  nextBtn.onclick = leaveWin(function () { advance(); build(); save(); });
  againBtn.onclick = leaveWin(newGame);
  root.appendChild(nextBtn); root.appendChild(againBtn);
  root.appendChild(shopBtn); root.appendChild(homeBtn); root.appendChild(quickBtn);
  root.appendChild(introBtn); root.appendChild(retry); root.appendChild(pauseBtn); root.appendChild(menu);
  var snd = menu.querySelector('.snd'), resetBtn = menu.querySelector('.devreset'), sure = 0;
  function disarm() { clearTimeout(sure); sure = 0; if (resetBtn) { resetBtn.firstChild.nodeValue = 'Sıfırla'; resetBtn.classList.remove('sure'); } }
  function reset() { // yanlışlıkla silinmesin: iki dokunuş ister
    if (!sure) { resetBtn.firstChild.nodeValue = 'Emin misin?'; resetBtn.classList.add('sure'); sure = setTimeout(disarm, 3000); return; }
    dead = true; resetAll(); location.reload();
  }
  function setPause(v) { disarm(); paused = v; setTimeout(score_music); aim = null; pid = null; snd.classList.toggle('off', !soundOn); menu.style.setProperty('--c', theme()[0]); menu.style.setProperty('--s', theme()[1]); var again = menu.querySelector('[data-a="again"]'); if (again) again.style.display = raid === null ? '' : 'none'; menu.classList.toggle('on', v); }
  pauseBtn.onclick = function () { setPause(true); };
  menu.onclick = function (e) {
    if (e.target.tagName === 'INPUT') return; // anahtarın ikinci tıklaması
    var a = e.target.getAttribute('data-a'); if (!a) return;
    setTimeout(function () { // önce titreşim çalsın
      if (dead) return;
    if (a === 'reset') { reset(); return; }
    if (a === 'snd') { soundOn = !soundOn; store('sapan-sound', soundOn); setPause(true); tone(523, 0.15, 0.1); return; }
    if (a === 'exit') { onExit(); return; }
    if (a === 'home') { onHome(); return; }
    if (a === 'shop') { shop(); return; }
    if (a === 'wiki') { if (!root.querySelector('.wiki')) wiki(); return; }
    setPause(false);
      if (a === 'again') slide(newGame); // bölüm baştan, parçalar aşağıdan dizilir
    }, 50);
  };
  function onHide() { if (document.hidden && state !== 'over' && !starScreen()) setPause(true); }
  document.addEventListener('visibilitychange', onHide);
  var last = 0;
  function frame(now) {
    if (dead) return;
    var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
    if (!paused) update(dt);
    var under = !paused || shopping; // dükkan açıkken kayıp ekranı altta aynen durur
    var lostUi = state === 'over' && stateT > 2.1 && under, ly = OY + (Math.max(WH * 0.66, lostY() + (WH < 700 ? 292 : 278)) + air()) * K;
    var winUi = starScreen() && !sliding && stateT > 1.5 && under;
    pauseBtn.style.display = state === 'over' || starScreen() ? 'none' : '';
    homeBtn.style.display = ((state === 'over' && stateT > LOST_DONE) || (winUi && stateT > finale.result().done)) && under ? 'grid' : 'none';
    var wy = OY + Math.max(WH * 0.7, winY() + 306) * K;
    nextBtn.style.display = winUi ? 'block' : 'none'; nextBtn.style.top = wy + 'px';
    againBtn.style.display = winUi && !hunt.due() ? 'block' : 'none'; againBtn.style.top = wy + (H < 700 ? 68 : 78) + 'px';
    retry.style.display = lostUi ? 'block' : 'none'; shopBtn.style.display = lostUi ? 'grid' : 'none';
    var go = !paused && intro.button();
    introBtn.style.display = go ? 'block' : 'none';
    if (go) { // çizilen düğmeden biraz geniş
      introBtn.style.left = (OX + (go.x - 82) * K) + 'px'; introBtn.style.top = (OY + (go.y - 26) * K) + 'px';
      introBtn.style.width = 164 * K + 'px'; introBtn.style.height = 52 * K + 'px';
    }
    var qp = quickPos();
    quickBtn.style.display = state === 'offer' && !paused && quick && !quick.out && quick.t > 0.45 ? 'block' : 'none';
    quickBtn.style.left = (OX + qp.x * K) + 'px'; quickBtn.style.top = (OY + qp.y * K) + 'px'; quickBtn.style.width = quickBtn.style.height = 76 * K + 'px';
    retry.style.top = ly + 'px'; shopBtn.style.top = ly + (H < 700 ? 72 : 82) + 'px';
    draw();
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', layout);
  
  layout();
  var had = restore(), owed = hunt.due();
  if (owed) { // bekleyen boss önce gelir, sonra istenen bölüm
    if (start) hunt.redirect(start);
    var next = start || owed.next;
    if (had && raid !== null) { level = next; save(); }
    else { raid = owed.k; level = next; had = false; }
  }
  else if (!had) level = start || load('sapan-max') || 1; else if (start && start !== level) { level = start; had = false; }
  if (!had) newGame();
  else if (!targets() || (raid !== null && ammo <= 0 && !irons && !torches && !pending)) endShot(); // eski kayıtta yalnızca sert engel kaldıysa bölüm geçilmiş sayılır
  if (soundOn) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  if (!devOn()) store('sapan-max', Math.max(load('sapan-max') || 1, level));
  requestAnimationFrame(frame);

  draw();
  var ro = window.ResizeObserver ? new ResizeObserver(layout) : null;
  if (ro) ro.observe(stage);
  return { destroy: function () {
    dead = true; if (ro) ro.disconnect();
    if (state === "win") { advance(); build(); save(); }
    window.removeEventListener('resize', layout);
    document.removeEventListener('visibilitychange', onHide);
    if (ac) ac.close();
    root.innerHTML = '';
  } };
}
