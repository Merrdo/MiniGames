// Gerçek ses kayıtları (CC0). tone(f) çağrıları buradaki kayıtlara eşlenir.
const SFX = 'throw pop wood boom bounce thud coin split clang break helmet chop wound drum fire win lose death click'.split(' ');
const MAP = { '150|sine': 'throw', '160|square': 'wood', '70|sine': 'boom', '200|sine': 'bounce', '75|sine': 'thud', '55|sine': 'thud', '523|': 'coin', '784|': '', '660|': 'split', '990|triangle': '',
  '1500|sawtooth': 'break', '90|sine': '', '1400|triangle': 'clang', '990|square': 'helmet', '320|square': 'helmet', '180|sine': 'bounce', '1175|': 'wound', '587|triangle': '', '240|square': '',
  '150|square': 'chop', '95|sine': '', '70|sawtooth': 'drum', '62|sine': 'fire', '130|sawtooth': '', '48|square': '', '48|sine': 'drum', '52|sine': 'drum' };
let buf = {}, loading = false, last = {}, now = null, mc = null, cur = null, data = {};
function out(ac) { // efektler üst üste binince bozulmasın
  if (!ac.bus) { ac.bus = ac.createDynamicsCompressor(); ac.bus.threshold.value = -6; ac.bus.connect(ac.destination); }
  return ac.bus;
}
export function sfx(ac, name, vol, delay) {
  if (!loading) { loading = true; SFX.forEach(n => fetch('./audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a, b => { buf[n] = b; })).catch(() => {})); }
  const t = ac.currentTime + (delay || 0);
  if (!buf[name] || t - (last[name] || -1) < 0.05) return; // aynı ses üst üste patlamasın
  last[name] = t;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[name]; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = vol;
  s.connect(g); g.connect(out(ac)); s.start(t);
}
export function tone(ac, f, type, vol, delay) {
  const k = Math.round(f) + '|', m = MAP[k + type] ?? MAP[k];
  const name = m ?? (type === 'square' ? 'clang' : 'pop');
  if (name) sfx(ac, name, Math.min(1, 0.7 + vol * 2), delay);
}
// Buton tıklama sesi
let ui = null;
addEventListener('click', e => {
  if (localStorage.getItem('sapan-sound') === 'false' || !e.target.closest('button,[data-a]')) return;
  ui = ui || new (window.AudioContext || window.webkitAudioContext)();
  ui.resume(); sfx(ui, 'click', 0.6);
}, true);
// Müzik Web Audio ile çalar: iPhone'da da yumuşak geçiş olur.
const LEVEL = { pause: 0.35, gameover: 0.55, battle: 0.45 };
function fade(t, to, sec) {
  const g = t.g.gain, n = mc.currentTime;
  g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(to, n + sec);
}
export function music(name) { // 'hub','map','calm','battle','shop','pause','gameover' ya da null
  if (name && localStorage.getItem('sapan-sound') === 'false') name = null;
  if (name === now) return;
  now = name;
  if (!mc) {
    if (!name) return;
    mc = new (window.AudioContext || window.webkitAudioContext)();
    const wake = () => { if (mc.state !== 'running' && !document.hidden) mc.resume(); };
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(e => addEventListener(e, wake, true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) mc.suspend(); else mc.resume(); });
  }
  if (cur) { const old = cur; cur = null; fade(old, 0, 1.2); old.s.stop(mc.currentTime + 1.25); }
  if (!name) return;
  data[name] = data[name] || fetch('./audio/' + name + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => mc.decodeAudioData(a, ok, no)));
  data[name].then(b => {
    if (now !== name || cur) return;
    const s = mc.createBufferSource(), g = mc.createGain(), t = { s: s, g: g, name: name };
    s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = b.duration - 0.06;
    g.gain.value = 0; s.connect(g); g.connect(mc.destination); s.start();
    cur = t; fade(t, LEVEL[name] || 0.5, 1.2);
  }).catch(() => { delete data[name]; if (now === name) now = null; });
}
