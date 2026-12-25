// Ara boss: Köstebek (21-40 arası geçişlerde) + seyyar dükkan
import { devOn } from './dev.js';
var RULE = { t1: 20, t2: 30, max1: 8, price: 4, tries: 3, again: 0.3 };
function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
export function araState() { return load('sapan-ara', {}); }
// n: az önce geçilen bölüm. İlk çıkış bölgenin 5-15. bölümü; kaçarsa en az 3 bölüm sonra, %30 şansla, en geç 18.
export function araDue(n) {
  var pos = (n - 1) % 20 + 1; if (n < 21 || n > 40) return false;
  if (devOn()) return true;
  var s = araState(); if (s.won) return false;
  if (!s.at) { s.at = 25 + Math.floor(Math.random() * 11); store('sapan-ara', s); }
  if (pos > 18 || n < s.at || (s.tries || 0) >= RULE.tries) return false;
  return !s.tries || Math.random() < RULE.again;
}
export var MOLE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="160" height="160"><path d="M10 80V38C10 14 24 4 40 4s30 10 30 34v42z" fill="#8B5A3C" stroke="#14142B" stroke-width="3"/><ellipse cx="40" cy="55" rx="19" ry="20" fill="#D9A679"/><circle cx="28" cy="28" r="5" fill="#14142B"/><circle cx="52" cy="28" r="5" fill="#14142B"/><ellipse cx="40" cy="41" rx="10" ry="7" fill="#FF8FA0" stroke="#14142B" stroke-width="2"/><path d="M35 50h10v8H35zM40 50v8" fill="#fff" stroke="#14142B" stroke-width="2"/></svg>';
export function openMole(host, tone, done) {
  var el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;z-index:50;background:#5E9E3F;touch-action:none;overflow:hidden';
  var cv = document.createElement('canvas'), g = cv.getContext('2d'); el.appendChild(cv); host.appendChild(el);
  var W = 360, H = W * host.clientHeight / host.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = host.clientWidth * dpr; cv.height = host.clientHeight * dpr; cv.style.cssText = 'width:100%;height:100%';
  var img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(MOLE);
  var sx = 180, sy = H - 100, holes = [], balls = [], falls = [], bag = [], aim = null;
  for (var i = 0; i < 9; i++) holes.push({ x: 70 + (i % 3) * 110, y: 190 + Math.floor(i / 3) * (H - 410) / 2, o: null });
  var phase = 1, time = RULE.t1, wait = 2, spawned = 0, pts = 0, hp = 0, next = .5, bombT = 3, dead = false, last = 0, say = 'Her köstebek yarım kalp!';
  function free() { // torbadan çek: düzenli düzensizlik
    for (var k = 0; k < 18; k++) { if (!bag.length) bag = holes.map(function (h, i) { return i; }).sort(function () { return Math.random() - .5; }); var h = holes[bag.pop()]; if (!h.o) return h; }
  }
  function put(type, life) { var h = free(); if (h) h.o = { t: type, age: 0, life: life }; return h; }
  function count(t) { return holes.filter(function (h) { return h.o && h.o.t === t; }).length; }
  function at(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  el.onpointerdown = function (e) { e.stopPropagation(); if (time > 0 && wait <= 0 && !dead) { aim = { a: at(e), x: 0, y: 0 }; el.setPointerCapture(e.pointerId); } };
  el.onpointermove = function (e) { if (!aim) return; var p = at(e), x = aim.a.x - p.x, y = aim.a.y - p.y, k = Math.min(1, 115 / (Math.hypot(x, y) || 1)); aim.x = x * k * 9; aim.y = y * k * 9; };
  el.onpointerup = el.onpointercancel = function () { if (aim && aim.y < -150 && time > 0) { balls.push({ x: sx, y: sy, vx: aim.x, vy: aim.y }); tone(150, .14, .12, 'sine'); } aim = null; };
  function step(dt) {
    if (wait > 0) { wait -= dt; return; }
    if (time > 0) {
      time -= dt; next -= dt; bombT -= dt;
      if (next <= 0) {
        if (phase === 1) { if (!count('m') && spawned < RULE.max1 && put('m', 1.6)) spawned++; next = 2.2 + Math.random() * .3; }
        else { if (count('m') < 3) put('m', 1.25); next = .5 + Math.random() * .35; }
      }
      if (phase === 2 && bombT <= 0) { if (count('b') < 2) put('b', 1.2); bombT = 1.6 + Math.random() * 1.4; }
      if (time <= 0) { time = 0; aim = null; }
    }
    holes.forEach(function (h) { if (h.o && (h.o.age += dt) > h.o.life) h.o = null; });
    balls.forEach(function (b) {
      b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 10 || b.x > W - 10) { b.vx *= -1; b.x = Math.max(10, Math.min(W - 10, b.x)); }
      holes.forEach(function (h) {
        var o = h.o; if (!o || b.hit || o.age < .08 || Math.hypot(b.x - h.x, b.y - h.y + 26) > 34) return;
        if (o.t === 'm') { b.hit = true; h.o = null; falls.push({ x: h.x, y: h.y - 30, t: 0, v: 0 }); tone(520, .12, .1); }
        else if (b.vy < 0) { b.hit = b.gone = true; h.o = null; hp -= 2; say = 'BUM! -1 kalp'; tone(60, .4, .2, 'sine'); navigator.vibrate && navigator.vibrate(80); }
        else return;
        if (!b.gone) { b.vy = 120; b.vx *= -.3; }
      });
    });
    balls = balls.filter(function (b) { return !b.gone && b.y < H + 20; });
    falls.forEach(function (f) { f.t += dt; if (f.t > .55) { f.v += 1400 * dt; f.y += f.v * dt; } if (f.y > H - 40) { f.gone = true; pts++; if (phase === 1) hp++; tone(880, .15, .08); } });
    falls = falls.filter(function (f) { return !f.gone; });
    if (phase === 2 && hp <= 0) { time = 0; holes.forEach(function (h) { h.o = null; }); }
    if (time <= 0 && !balls.length && !falls.length) {
      if (phase === 1 && hp > 0) { phase = 2; time = RULE.t2; wait = 2.2; next = .3; holes.forEach(function (h) { h.o = null; }); say = '2. aşama: bombalara dikkat!'; }
      else finish();
    }
  }
  function text(s, x, y, size, c) { g.font = '800 ' + size + 'px system-ui'; g.textAlign = 'center'; g.fillStyle = c || '#FFF6E4'; g.fillText(s, x, y); }
  function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function oval(x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
  function draw() {
    var k = cv.width / W; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    holes.forEach(function (h) {
      oval(h.x, h.y, 44, 17, '#8B5A3C'); oval(h.x, h.y, 34, 11, '#2A1A12');
      var o = h.o; if (!o) return; var up = Math.max(0, Math.min(1, o.age / .18, (o.life - o.age) / .18));
      g.save(); g.beginPath(); g.rect(h.x - 40, h.y - 90, 80, 92); g.clip();
      if (o.t === 'm') g.drawImage(img, h.x - 30, h.y - 58 * up, 60, 60);
      else { var y = h.y + 24 - 48 * up; disc(h.x, y, 20, '#14142B'); disc(h.x + 12, y - 20, 5 + Math.sin(o.age * 30) * 2, '#FFC93C'); text('!', h.x, y + 8, 22, '#FF6B57'); }
      g.restore();
    });
    falls.forEach(function (f) {
      g.save(); g.translate(f.x, f.y); g.rotate(f.t > .55 ? (f.t - .55) * 7 : Math.sin(f.t * 30) * .2); g.drawImage(img, -30, -30, 60, 60); g.restore();
      for (var i = 0; i < 3; i++) { var a = f.t * 9 + i * 2.1; text('★', f.x + Math.cos(a) * 26, f.y - 30 + Math.sin(a) * 8, 16, '#FFD21F'); }
    });
    g.strokeStyle = '#4A2C1A'; g.lineWidth = 9; g.beginPath(); g.moveTo(sx, sy + 70); g.lineTo(sx, sy + 30); g.lineTo(sx - 26, sy); g.moveTo(sx, sy + 30); g.lineTo(sx + 26, sy); g.stroke();
    if (aim) { for (var i = 1; i < 9; i++) { var t = i * .055; disc(sx + aim.x * t, sy + aim.y * t + 350 * t * t, 3, '#FFF6E4'); } }
    disc(aim ? sx - aim.x / 18 : sx, aim ? sy - aim.y / 18 : sy, 10, '#FFC93C');
    balls.forEach(function (b) { disc(b.x, b.y, 10, '#FFC93C'); });
    g.fillStyle = '#14142B'; g.fillRect(10, 40, 340, 62);
    text(Math.ceil(time) + ' sn', 55, 80, 22);
    var hearts = ''; for (var j = 0; j < Math.floor(hp / 2); j++) hearts += '♥'; if (hp % 2 > 0) hearts += '½';
    text(hearts || '♡', 180, 80, 22, '#FF6B57');
    g.drawImage(img, 268, 52, 36, 36); text(pts, 326, 80, 24, '#FFD21F');
    text(say, 180, 126, 16);
    if (wait > 0) text(phase + '. AŞAMA', 180, H / 2, 40);
  }
  function loop(t) { if (dead || !el.isConnected) return; var dt = Math.min(.033, (t - last) / 1000 || 0); last = t; if (!document.hidden) step(dt); draw(); requestAnimationFrame(loop); }
  function finish() {
    dead = true; draw();
    var won = phase === 2 && hp > 0, s = araState(), left = pts, got = 0;
    if (won) s.won = true; else s.tries = (s.tries || 0) + 1;
    s.at = Math.max(s.at || 0, (load('sapan-save', {}).l || 1) - 1 + 3); store('sapan-ara', s);
    var shop = document.createElement('div'); shop.style.cssText = 'position:absolute;inset:0;background:rgba(20,20,43,.75);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#FFF6E4;font:800 18px system-ui';
    var bs = 'border:0;border-radius:16px;padding:14px 22px;font:800 17px system-ui;';
    shop.innerHTML = '<div style="font-size:26px">' + (won ? 'Köstebek alt edildi!' : 'Köstebek bu sefer kaçtı') + '</div>' +
      '<div class="c" style="width:280px;background:#FFF6E4;color:#14142B;border-radius:20px;overflow:hidden;text-align:center;padding-bottom:14px"><div style="height:30px;background:repeating-linear-gradient(90deg,#E5432F 0 28px,#FFF6E4 28px 56px)"></div>' + MOLE.replace('width="160" height="160"', 'width="100" height="100"') +
      '<div class="p"></div><button class="buy" style="' + bs + 'background:#FFC93C;margin:8px">+1 top (' + RULE.price + ' puan)</button><div class="s" style="min-height:44px;margin:0 16px;border:3px dashed #8B5A3C;border-radius:12px;font-size:22px;line-height:38px"></div><div style="font-size:12px">sepet</div>' +
      '<div style="display:flex;justify-content:space-around;margin-top:6px;font-size:30px">◉<span></span>◉</div></div><button class="ok" style="' + bs + 'background:#2FB083;color:#fff">Alışverişi tamamla</button>';
    el.appendChild(shop);
    var car = shop.querySelector('.c'), buy = shop.querySelector('.buy'), basket = shop.querySelector('.s');
    car.animate([{ transform: 'translateX(-120vw)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)' });
    function show() { shop.querySelector('.p').textContent = 'Köstebek puanın: ' + left; buy.disabled = left < RULE.price; buy.style.opacity = buy.disabled ? .4 : 1; }
    buy.onclick = function () {
      if (left < RULE.price) return; left -= RULE.price; got++; show(); tone(660, .12, .09);
      var b = document.createElement('span'); b.textContent = '●'; b.style.cssText = 'display:inline-block;color:#F2A900'; basket.appendChild(b);
      b.animate([{ transform: 'translateY(-70px) scale(1.8)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.5,0,.8,1.4)' });
    };
    shop.querySelector('.ok').onclick = function () {
      this.onclick = null; buy.onclick = null; if (got) store('sapan-stock', (load('sapan-stock', 0)) + got);
      car.animate([{ transform: 'none' }, { transform: 'translateX(120vw)' }], { duration: 800, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { el.remove(); done(); };
    };
    show();
  }
  requestAnimationFrame(loop);
}
