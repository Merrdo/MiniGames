// Boss avı: boss bir bölüm değil, iki bölüm arasında kapıyı çalan fırsattır.
// Her 20 bölümlük bölgenin kendi boss'u vardır. Yenilirse ganimet alınır; her iki durumda da sıradaki bölüme geçilir.
import { devOn } from './dev.js';

// Bölge no → boss (0: 1–20, boss yok · 1: 21–40 · 2: 41–60 …). Kaydı olmayan bölgede afiş de boss da yoktur.
// fight(level, WH, launchY, hooks): savaşı kurar (boss.js'teki createBoss ile aynı arayüz). null: savaş henüz tasarlanmadı,
// afiş görünür ama boss çıkmaz ve oyuncunun hiçbir hakkı harcanmaz.
// Savaş eklenince: name, ammo, unit, msg, theme, portrait() (yenilince afişteki resim; kare data URL) doldurulur.
export var BOSSES = {
  1: { name: 'Boss', fight: null }
};

export var HUNT = {
  first: [5, 13], // ilk karşılaşma: bölgenin bu bölümlerinden birinin ardından
  last: 17,       // normal avda son karşılaşma bu bölümün ardından olabilir
  gap: 3,         // iki karşılaşma arası en az bölüm
  chance: 0.15,   // kaybettikten sonra her geçişte geri gelme ihtimali
  max: 3          // normal avda bölge başına en fazla karşılaşma
};

var KEY = 'sapan-boss';
function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function load() { var d = read(KEY) || {}; d.areas = d.areas || {}; return d; }
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
function area(d, k) {
  if (!d.areas[k]) d.areas[k] = { first: HUNT.first[0] + Math.floor(Math.random() * (HUNT.first[1] - HUNT.first[0] + 1)), n: 0, last: 0, since: 0, back: false, won: false };
  return d.areas[k];
}
export function areaStars(k) { // bölgede toplanan yıldız (en çok 60)
  var st = read('sapan-stars') || {}, sum = 0;
  for (var i = 1; i <= 20; i++) sum += st[k * 20 + i] || 0;
  return sum;
}

// bölüm kazanıldı (yıldızlar yazıldıktan sonra). replay: daha önce geçilmiş bölüm. true: sırada boss var
export function onWin(level, replay) {
  var k = Math.floor((level - 1) / 20), pos = level - k * 20, boss = BOSSES[k];
  if (devOn() || !boss || !boss.fight) return false;
  var d = load(), a = area(d, k), meet = false;
  if (a.won) return false;
  if (a.back) { a.since++; meet = a.since >= HUNT.gap && Math.random() < HUNT.chance; } // ustalık avı: yenene kadar, tekrar oynanan bölümlerde de
  else if (areaStars(k) === 60) { a.back = true; meet = true; }                        // 60/60: hemen geri döner
  else if (!replay && pos <= HUNT.last) {
    if (!a.n) meet = pos >= a.first;
    else meet = a.n < HUNT.max && pos - a.last >= HUNT.gap && Math.random() < HUNT.chance;
  }
  if (meet) { a.n++; a.last = pos; a.since = 0; d.due = { k: k, next: level + 1 }; }
  store(d);
  return meet;
}
// bekleyen savaş: uygulama kapatılsa da kaçılamaz
export function due() { var d = load().due; return d && BOSSES[d.k] && BOSSES[d.k].fight ? d : null; }
export function redirect(level) { var d = load(); if (d.due) { d.due.next = level; store(d); } } // savaştan sonra gidilecek bölüm
export function finish(won) {
  var d = load(); if (!d.due) return;
  if (won) area(d, d.due.k).won = true;
  delete d.due; store(d);
}
// afişin durumu. max: açık olan son bölüm
export function look(k, max) {
  var a = load().areas[k];
  if (!BOSSES[k].fight) return 'hidden';
  if (a && a.won) return 'won';
  if (a && a.back) return 'back';
  if ((a && a.n >= HUNT.max) || max - 1 - k * 20 >= HUNT.last) return due() ? 'seen' : 'gone';
  return a && a.n ? 'seen' : 'hidden';
}
