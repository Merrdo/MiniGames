// Gerçek ses kayıtları (CC0). tone(f) çağrıları buradaki kayıtlara eşlenir.
const SFX = 'throw pop wood boom bounce thud coin split clang break helmet chop wound drum fire win lose'.split(' ');
const MAP = { '150|sine': 'throw', '160|square': 'wood', '70|sine': 'boom', '200|sine': 'bounce', '75|sine': 'thud', '55|sine': 'thud', '523|': 'coin', '784|': '', '660|': 'split', '990|triangle': '',
  '1500|sawtooth': 'break', '90|sine': '', '1400|triangle': 'clang', '990|square': 'helmet', '320|square': 'helmet', '180|sine': 'bounce', '1175|': 'wound', '587|triangle': '', '240|square': '',
  '150|square': 'chop', '95|sine': '', '70|sawtooth': 'drum', '62|sine': 'fire', '130|sawtooth': '', '48|square': '', '48|sine': 'drum', '52|sine': 'drum' };
let buf = {}, loading = false, last = {}, tracks = {}, now = null;
export function sfx(ac, name, vol, delay) {
  if (!loading) { loading = true; SFX.forEach(n => fetch('./audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a, b => { buf[n] = b; })).catch(() => {})); }
  const t = ac.currentTime + (delay || 0);
  if (!buf[name] || t - (last[name] || -1) < 0.05) return; // aynı ses üst üste patlamasın
  last[name] = t;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[name]; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = vol;
  s.connect(g); g.connect(ac.destination); s.start(t);
}
export function tone(ac, f, type, vol, delay) {
  const k = Math.round(f) + '|', m = MAP[k + type] ?? MAP[k];
  const name = m ?? (type === 'square' ? 'clang' : 'pop');
  if (name) sfx(ac, name, Math.min(1, 0.25 + vol * 4), delay);
}
export function music(name, retry) { // name: 'calm', 'battle' ya da null
  if (name === now && !retry) return;
  now = name;
  for (const n in tracks) if (n !== name) tracks[n].pause();
  if (!name) return;
  if (!tracks[name]) { tracks[name] = new Audio('./audio/' + name + '.mp3'); tracks[name].loop = true; }
  if (tracks[name].paused) tracks[name].play().catch(() => {});
}
