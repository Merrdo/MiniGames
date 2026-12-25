// Ara boss: Köstebek. Zamanlama (hangi geçişte çıkacağı) ve savaşın kendisi.
import { sfx, gameScene } from './audio.js';
import { paintBall, active } from './skins.js';
export const MOLE = { area: 1, t1: 24, t2: 30, max1: 8, price: 3, retry: 0.6 };
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const moleState = () => get('sapan-mole') || { at: 0, done: false, pts: 0 };
// n: az önce geçilen bölüm. Bölgenin 25–35. geçişlerinden biri; kaybedilirse %60 ile 37'ye kadar yeniden.
export function bossDue(n) {
  const a = MOLE.area * 20, s = moleState();
  if (s.done || n <= a || n >= a + 20) return false;
  if (!s.at) { const lo = Math.max(a + 5, n), hi = lo <= a + 15 ? a + 15 : a + 17; s.at = lo <= hi ? rnd(lo, hi) : -1; put('sapan-mole', s); }
  if (n !== s.at) return false;
  // hak baştan harcanır: savaştan çıkıp yeniden zar atılamaz
  s.at = n + 3 <= a + 17 && Math.random() < MOLE.retry ? rnd(n + 3, a + 17) : -1; put('sapan-mole', s);
  return true;
}
export const MOLE_ART = '<ellipse cx="92" cy="72" rx="46" ry="11" fill="#4A2C1D"/><path d="M62 72V50a30 30 0 0 1 60 0v22z" fill="#9A6B4F" stroke="#14142B" stroke-width="3"/><ellipse cx="92" cy="57" rx="13" ry="9" fill="#FF8F8F"/><circle cx="79" cy="43" r="4"/><circle cx="105" cy="43" r="4"/><path d="M87 66h10v8H87z" fill="#FFF6E4"/>';

const CSS = '.mf{position:fixed;inset:0;z-index:99;background:#5FA04E;touch-action:none;user-select:none;-webkit-user-select:none}.mf canvas{width:100%;height:100%;display:block}';
export function startMole(root, done) {
  const el = document.createElement('div'); el.className = 'mf'; el.innerHTML = '<style>' + CSS + '</style><canvas></canvas>'; root.appendChild(el);
  const c = el.querySelector('canvas'), g = c.getContext('2d'), W = 360, FONT = getComputedStyle(document.body).fontFamily;
  let H, K, OX, last = 0, state = 'intro', t = 0, clock = 0, phase = 1, hp = 0, pts = 0, shown = 0, hit1 = 0, spawnT = 0, bombT = 2, aim = null, reload = 0, shake = 0, bought = 0, won = false;
  let holes = [], balls = [], falls = [], orbs = [], flies = [];
  function size() {
    const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * d; c.height = r.height * d; K = Math.min(r.width / W, r.height / 620); H = r.height / K; OX = (r.width / K - W) / 2; K *= d;
    const top = 150, gap = (H - 190 - top) / 3;
    for (let i = 0; i < 9; i++) holes[i] = Object.assign(holes[i] || { up: 0, t: 0, kind: 0 }, { x: 68 + i % 3 * 112 + (Math.floor(i / 3) % 2 ? 14 : -7), y: top + 40 + Math.floor(i / 3) * gap });
  }
  const ly = () => H - 90;
  const ball = () => active('ball') || 'klasik';
  function circle(x, y, r, f) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function oval(x, y, a, b, f) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }
  function text(s, x, y, px, f, al) { g.font = '900 ' + px + 'px ' + FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineWidth = px / 5; g.lineJoin = 'round'; g.strokeStyle = '#14142B'; g.strokeText(s, x, y); g.fillStyle = f || '#FFF6E4'; g.fillText(s, x, y); }
  function box(x, y, w, h, f) { g.fillStyle = f; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 14); else g.rect(x, y, w, h); g.fill(); g.lineWidth = 3; g.strokeStyle = '#14142B'; g.stroke(); }
  function mole(x, y, dizzy, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    g.fillStyle = '#9A6B4F'; g.strokeStyle = '#14142B'; g.lineWidth = 3; g.beginPath(); g.moveTo(-27, 30); g.lineTo(-27, 0); g.arc(0, 0, 27, Math.PI, 0); g.lineTo(27, 30); g.closePath(); g.fill(); g.stroke();
    oval(0, 18, 17, 14, '#C99A7C'); oval(0, 7, 11, 8, '#FF8F8F'); g.fillStyle = '#FFF6E4'; g.fillRect(-5, 15, 10, 8);
    for (const e of [-11, 11]) if (dizzy) { g.beginPath(); g.moveTo(e - 4, -10); g.lineTo(e + 4, -2); g.moveTo(e + 4, -10); g.lineTo(e - 4, -2); g.stroke(); } else { circle(e, -6, 4, '#14142B'); circle(e + 1, -8, 1.4, '#fff'); }
    if (dizzy) for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1; text('★', Math.cos(a) * 30, -32 + Math.sin(a) * 8, 15, '#FFC93C'); }
    g.restore();
  }
  function bomb(x, y) { circle(x, y, 22, '#14142B'); circle(x - 7, y - 8, 5, '#5B5B7E'); g.strokeStyle = '#E8C48A'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 10, y - 19); g.quadraticCurveTo(x + 18, y - 34, x + 27, y - 27); g.stroke(); circle(x + 27, y - 27, 4 + Math.sin(t * 30) * 2, '#FF6B57'); }
  function heart(x, y, part) { const p = () => { g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x - 17, y - 3, x - 8, y - 15, x, y - 5); g.bezierCurveTo(x + 8, y - 15, x + 17, y - 3, x, y + 8); }; p(); g.fillStyle = '#14142B'; g.fill(); g.save(); p(); g.clip(); g.fillStyle = '#FF4D5E'; g.fillRect(x - 12, y - 15, 24 * part, 26); g.restore(); }
  function go(s) { state = s; clock = 0; aim = null; if (s === 'p1' || s === 'p2') sfx(null, 'drum', 0.8); }
  function end() { won = phase === 2 && hp > 0; if (won) { const s = moleState(); s.done = true; s.pts = pts; put('sapan-mole', s); } sfx(null, won ? 'win' : 'lose', 0.9); go('end'); }
  function spawn() {
    const busy = holes.filter(h => h.up).length, moles = holes.filter(h => h.up && h.kind === 1).length, free = holes.filter(h => !h.up);
    const h = free[rnd(0, free.length - 1)];
    if (phase === 1) { if (busy || hit1 >= MOLE.max1) return; Object.assign(h, { up: 1e-3, t: 0, kind: 1, life: 1.7 + Math.random() * 0.4 }); spawnT = 0.35 + Math.random() * 0.5; }
    else if (moles < 3) { Object.assign(h, { up: 1e-3, t: 0, kind: 1, life: 1.15 + Math.random() * 0.5 }); spawnT = 0.3 + Math.random() * 0.35; }
  }
  function update(dt) {
    t += dt; clock += dt; reload -= dt; shake = Math.max(0, shake - dt * 30); shown += (pts - shown) * Math.min(1, dt * 10);
    if (state === 'intro' && clock > 2.4) go('p1');
    if (state === 'mid' && clock > 2.2) { phase = 2; go('p2'); }
    if (state === 'end' && clock > 2.2) go(pts >= MOLE.price ? 'shopIn' : 'leave');
    const playing = state === 'p1' || state === 'p2', left = (phase === 1 ? MOLE.t1 : MOLE.t2) - clock;
    if (playing && left > 0) {
      if ((spawnT -= dt) <= 0) spawn();
      if (phase === 2 && (bombT -= dt) <= 0) { const free = holes.filter(h => !h.up); if (holes.filter(h => h.up && h.kind === 2).length < 2) Object.assign(free[rnd(0, free.length - 1)], { up: 1e-3, t: 0, kind: 2, life: 1.1 }); bombT = 1.2 + Math.random() * 1.6; }
    }
    for (const h of holes) if (h.up) { h.t += dt; h.up = Math.max(0, Math.min(1, h.t / 0.16, (h.life - h.t) / 0.2)); if (h.t >= h.life) h.up = 0; }
    for (const b of balls) {
      b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 12 || b.x > W - 12) { b.x = b.x < 12 ? 12 : W - 12; b.vx *= -0.8; }
      for (const h of holes) if (!b.dead && h.up > 0.5 && Math.hypot(b.x - h.x, b.y - (h.y - 26 * h.up)) < 36) {
        if (h.kind === 2) { if (b.vy >= 0) continue; hp--; shake = 12; h.up = 0; b.dead = true; flies.push({ x: h.x, y: h.y - 30, t: 0, s: 'BUM!' }); sfx(null, 'boom', 0.9); if (hp <= 0) end(); }
        else { if (phase === 1) { if (hit1 >= MOLE.max1) continue; hit1++; } falls.push({ x: h.x, y: h.y - 26, vx: (h.x - 180) * 0.15, vy: 0, t: 0 }); h.up = 0; b.vy = Math.abs(b.vy) * 0.3; b.vx *= -0.4; b.dead = true; shake = 4; sfx(null, 'helmet', 0.8); }
      }
    }
    balls = balls.filter(b => !b.dead && b.y < H + 30);
    for (const f of falls) { f.t += dt; if (f.t > 0.5) { f.vy += 1100 * dt; f.y += f.vy * dt; f.x += f.vx * dt; } if (f.y > H - 20) { f.dead = true; orbs.push({ x: f.x, y: H - 30, t: 0 }); sfx(null, 'thud', 0.7); } }
    falls = falls.filter(f => !f.dead);
    for (const o of orbs) if ((o.t += dt / 0.6) >= 1) { pts++; sfx(null, 'coin', 0.7); }
    orbs = orbs.filter(o => o.t < 1);
    for (const f of flies) f.t += dt;
    flies = flies.filter(f => f.t < 0.8);
    const quiet = !balls.length && !falls.length && !orbs.length;
    if (state === 'p1' && (left <= 0 || hit1 >= MOLE.max1) && quiet) { if (hit1) { hp = hit1; holes.forEach(h => h.up = 0); go('mid'); } else end(); }
    if (state === 'p2' && left <= 0 && quiet) end();
    if (state === 'shopIn' && clock > 1) go('shop');
    if (state === 'leave' && clock > 1.1) { if (bought) put('sapan-stock', (get('sapan-stock') || 0) + bought); el.remove(); done(); }
  }
  function cart(x) { // seyyar köstebek dükkanı
    const y = H * 0.5, roll = x / 18;
    box(x - 105, y, 210, 92, '#C7432F'); box(x - 92, y - 104, 8, 108, '#8A5A36'); box(x + 84, y - 104, 8, 108, '#8A5A36');
    mole(x - 34, y - 27, false);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#FFF6E4' : '#FFC93C'; g.fillRect(x - 108 + i * 36, y - 128, 36, 30); circle(x - 90 + i * 36, y - 98, 18 * 0.95, g.fillStyle); }
    g.save(); g.translate(x + 40, y - 18); paintBall(g, 17, ball(), true); g.restore();
    for (const w of [-70, 70]) { circle(x + w, y + 98, 27, '#14142B'); circle(x + w, y + 98, 18, '#E8AE55'); g.strokeStyle = '#14142B'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { const a = roll + i * 1.05; g.beginPath(); g.moveTo(x + w - Math.cos(a) * 18, y + 98 - Math.sin(a) * 18); g.lineTo(x + w + Math.cos(a) * 18, y + 98 + Math.sin(a) * 18); g.stroke(); } }
  }
  const BUY = () => [40, H * 0.5 + 215, 130, 52], OK = () => [190, H * 0.5 + 215, 130, 52];
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#5FA04E'; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(K, 0, 0, K, (OX + (Math.random() - 0.5) * shake) * K, 0);
    for (let i = 0; i < 40; i++) oval((i * 97) % 360, (i * 173) % H, 9, 3, '#549245');
    for (const h of holes) {
      oval(h.x, h.y + 3, 46, 17, '#8A5A36'); oval(h.x, h.y, 37, 12, '#2E1A12');
      if (h.up) { g.save(); g.beginPath(); g.rect(h.x - 45, h.y - 95, 90, 95); g.clip(); const y = h.y + 34 - h.up * 60; if (h.kind === 2) bomb(h.x, y); else mole(h.x, y, false); g.restore(); }
    }
    for (const f of falls) mole(f.x, f.y, true, f.t > 0.5 ? (f.t - 0.5) * 5 : Math.sin(f.t * 22) * 0.18);
    for (const b of balls) { g.save(); g.translate(b.x, b.y); g.rotate(t * 8); paintBall(g, 12, ball(), true); g.restore(); }
    // panel
    box(12, 14, 336, 74, '#14142B'); mole(42, 53, false); text(String(Math.round(shown)), 76, 52, 30, '#FFC93C', 'left');
    const playing = state === 'p1' || state === 'p2';
    text(Math.max(0, Math.ceil((phase === 1 ? MOLE.t1 : MOLE.t2) - (playing ? clock : 0))) + ' sn', 180, 52, 24);
    const n = phase === 1 && state !== 'mid' ? MOLE.max1 : hp + (hp % 2), v = phase === 1 && state !== 'mid' ? hit1 : hp;
    for (let i = 0; i < Math.ceil(n / 2); i++) heart(326 - i * 24, 52, Math.max(0, Math.min(1, (v - i * 2) / 2)));
    for (const o of orbs) { const k = o.t * o.t; circle(o.x + (42 - o.x) * k, o.y + (52 - o.y) * k - Math.sin(o.t * 3.14) * 80, 10, '#FFC93C'); }
    for (const f of flies) text(f.s, f.x, f.y - f.t * 40, 26, '#FF6B57');
    if (playing) {
      const x = aim ? aim.x : 0, y = aim ? aim.y : 0, px = 180 + x, py = ly() + y;
      g.strokeStyle = '#8A5A36'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(180, ly() + 70); g.lineTo(180, ly() + 30); g.moveTo(146, ly() - 4); g.quadraticCurveTo(180, ly() + 58, 214, ly() - 4); g.stroke();
      g.strokeStyle = '#14142B'; g.lineWidth = 4; g.beginPath(); g.moveTo(146, ly() - 4); g.lineTo(px, py); g.lineTo(214, ly() - 4); g.stroke();
      if (aim) for (let i = 1; i < 9; i++) { const s = i * 0.05; circle(px - x * 9 * s, py - y * 9 * s + 310 * s * s, 3, '#FFF6E4'); }
      if (reload <= 0 && clock < (phase === 1 ? MOLE.t1 : MOLE.t2)) { g.save(); g.translate(px, py); paintBall(g, 12, ball(), true); g.restore(); }
    }
    const pop = Math.min(1, clock * 4);
    if (state === 'intro' || state === 'mid' || state === 'end') {
      box(24, H * 0.36, 312, 150 * pop, '#14142B');
      if (pop === 1) {
        const m = state === 'intro' ? ['Kapıyı köstebek çaldı!', 'Geri çek, bırak, kafasına vur', 'Her köstebek yarım kalp'] : state === 'mid' ? ['2. aşama', 'Bombalara dikkat!', 'Kalplerin bitmeden topla'] : [won ? 'Köstebek yenildi!' : 'Tüneline kaçtı', pts + ' köstebek puanı', pts >= MOLE.price ? 'Seyyar dükkan geliyor' : 'Yola devam'];
        m.forEach((s, i) => text(s, 180, H * 0.36 + 38 + i * 38, i ? 17 : 24, i ? '#FFF6E4' : '#FFC93C'));
      }
    }
    if (state === 'shopIn' || state === 'shop' || state === 'leave') {
      const e = 1 - Math.pow(1 - Math.min(1, clock), 3);
      g.fillStyle = 'rgba(20,20,43,.55)'; g.fillRect(-OX, 0, W + 2 * OX, H);
      cart(state === 'shopIn' ? -OX - 130 + (OX + 310) * e : state === 'leave' ? 180 + (OX + 320) * clock * clock : 180);
      if (state === 'shop') {
        box(70, H * 0.5 + 138, 220, 58, '#E8AE55'); text('Sepet: ' + bought + ' top', 180, H * 0.5 + 178, 16);
        for (let i = 0; i < Math.min(9, bought); i++) { g.save(); g.translate(96 + i * 21, H * 0.5 + 152); paintBall(g, 10, ball(), true); g.restore(); }
        for (const f of flies) if (f.buy) { const k = Math.min(1, f.t * 2); g.save(); g.translate(220 - 40 * k, H * 0.5 - 18 + 180 * k - Math.sin(k * 3.14) * 70); paintBall(g, 14, ball(), true); g.restore(); }
        box(...BUY(), pts >= MOLE.price ? '#FFC93C' : '#8A8377'); text('1 top: ' + MOLE.price + ' puan', 105, BUY()[1] + 26, 16);
        box(...OK(), '#2FB083'); text('Alışverişi bitir', 255, OK()[1] + 26, 15);
      }
    }
  }
  const at = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * (W + 2 * OX) - OX, y: (e.clientY - r.top) / r.height * H }; };
  const inside = (p, r) => p.x > r[0] && p.x < r[0] + r[2] && p.y > r[1] && p.y < r[1] + r[3];
  const pull = p => { let x = p.x - 180, y = p.y - ly(); const k = Math.min(1, 100 / (Math.hypot(x, y) || 1)); return { x: x * k, y: y * k }; };
  c.onpointerdown = e => {
    const p = at(e);
    if (state === 'shop') { if (inside(p, OK())) go('leave'); else if (inside(p, BUY()) && pts >= MOLE.price) { pts -= MOLE.price; bought++; flies.push({ buy: true, t: 0, x: -99, y: 0, s: '' }); sfx(null, 'coin', 0.8); } }
    else if ((state === 'p1' || state === 'p2') && p.y > H - 180) { c.setPointerCapture(e.pointerId); aim = pull(p); }
  };
  c.onpointermove = e => { if (aim) aim = pull(at(e)); };
  c.onpointercancel = () => aim = null;
  c.onpointerup = () => {
    if (aim && aim.y > 18 && reload <= 0 && clock < (phase === 1 ? MOLE.t1 : MOLE.t2)) { balls.push({ x: 180 + aim.x, y: ly() + aim.y, vx: -aim.x * 9, vy: -aim.y * 9 }); reload = 0.3; sfx(null, 'throw', 0.8); }
    aim = null;
  };
  function frame(now) { if (!el.isConnected) return; const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; gameScene('battle'); if (!document.hidden) update(dt); if (!el.isConnected) return; draw(); requestAnimationFrame(frame); }
  size(); window.addEventListener('resize', () => el.isConnected && size()); requestAnimationFrame(frame);
}
