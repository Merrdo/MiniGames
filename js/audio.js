// Sesler: CC0 kayıtlar. Efektler tek tek, müzikler ekrana göre yumuşak geçişle çalar.
const SFX = 'throw pop wood boom bounce thud coin split clang break helmet chop wound drum fire win lose death click'.split(' ');
const MAP = { '150|sine': 'throw', '160|square': 'wood', '70|sine': 'boom', '200|sine': 'bounce', '75|sine': 'thud', '55|sine': 'thud', '523|': 'coin', '784|': '', '660|': 'split', '990|triangle': '',
  '1500|sawtooth': 'break', '90|sine': '', '1400|triangle': 'clang', '990|square': 'helmet', '320|square': 'helmet', '180|sine': 'bounce', '1175|': 'wound', '587|triangle': '', '240|square': '',
  '150|square': 'chop', '95|sine': '', '70|sawtooth': 'drum', '62|sine': 'fire', '130|sawtooth': '', '48|square': '', '48|sine': 'drum', '52|sine': 'drum' };
let ac = null, master, buf = {}, last = {}, tracks = {}, now = null, game = 'calm', overAt = 0;
const on = () => { try { return localStorage.getItem('sapan-sound') === 'true'; } catch (e) { return false; } };
export function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    SFX.forEach(n => fetch('./audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a, b => { buf[n] = b; })).catch(() => {}));
  }
  if (ac.state !== 'running') ac.resume();
  return ac;
}
export function sfx(_, name, vol, delay) {
  ctx();
  const t = ac.currentTime + (delay || 0);
  if (!buf[name] || t - (last[name] || -1) < 0.05) return;
  last[name] = t;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[name]; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = vol;
  s.connect(g); g.connect(master); s.start(t);
}
export function tone(c, f, type, vol, delay) {
  const k = Math.round(f) + '|', m = MAP[k + type] ?? MAP[k];
  const name = m ?? (type === 'square' ? 'clang' : 'pop');
  if (name) sfx(c, name, name === 'pop' || name === 'bounce' ? 0.7 : 1, delay);
}
export function gameScene(s) {
  if (s === 'over' && game !== 'over') { overAt = Date.now(); if (on()) sfx(null, 'death', 1); }
  game = s;
}
function scene() {
  if (!on() || document.hidden) return null;
  if (document.querySelector('.shop')) return 'shop';
  const view = document.querySelector('#host .view:last-child');
  if (!view) return 'hub';
  if (view.querySelector('.map')) return 'menu';
  return game === 'over' && Date.now() - overAt < 2200 ? null : game;
}
function fade(t, to, secs) {
  const p = t.gain.gain, n = ac.currentTime;
  p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(to, n + secs);
}
function track(name) {
  const el = new Audio(), gain = ac.createGain(), t = tracks[name] = { el, gain };
  el.loop = true; gain.gain.value = 0;
  ac.createMediaElementSource(el).connect(gain); gain.connect(ac.destination);
  fetch('./audio/' + name + '.mp3').then(r => r.blob()).then(b => { el.src = URL.createObjectURL(b); if (now === name) el.play().catch(() => {}); }).catch(() => {});
  return t;
}
function tick() {
  if (!ac) return;
  const want = scene();
  if (want !== now) {
    const old = tracks[now];
    if (old) { fade(old, 0, 1.4); setTimeout(() => { if (tracks[now] !== old) old.el.pause(); }, 1500); }
    now = want;
  }
  if (!want) return;
  const t = tracks[want] || track(want);
  if (t.el.paused && t.el.src) { t.el.play().catch(() => {}); t.faded = false; }
  if (t.wanted !== now || !t.faded) { fade(t, 0.5, 1.4); t.faded = true; t.wanted = now; }
  for (const n in tracks) if (n !== want) tracks[n].faded = false;
}
setInterval(tick, 200);
document.addEventListener('pointerdown', () => { if (on()) { ctx(); tick(); } }, true);
document.addEventListener('click', e => { if (on() && e.target.closest('button,[data-a]')) sfx(null, 'click', 0.6); }, true);
