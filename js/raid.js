// Ara boss: bölüm değil, iki bölüm arasında kapıyı çalan fırsat.
// Her boss kendi 20'lik bölgesinde yaşar. Zar bir kez atılır ve kaydedilir: oyunu kapatmak sonucu değiştirmez.
export var RAID = {
  areas: { 1: { id: 'kostebek', name: 'KÖSTEBEK' } }, // 1 = 21–40. Yeni boss: buraya satır.
  first: [5, 14],     // ilk geliş: bölgenin kaçıncı bölümünden sonra (21–40 için 25–34)
  last: 18,           // bundan sonra hiç çıkmaz (21–40 için 38)
  gap: [3, 5],        // kaçırılınca kaç bölüm sonra dönebilir
  chance: [0.6, 0.3], // 1. ve 2. kaçırmadan sonra dönme ihtimali
  balls: 10, goal: 6,
  coins: 750, irons: 2
};
var KEY = 'sapan-raid';
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
function pick(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
export function areaOf(n) { return Math.floor((n - 1) / 20); }
export function raidInfo(area) { return read()[area] || { at: null, tries: 0, won: false, on: 0 }; }

// n. bölüm ilk kez geçildi. Bu geçişte boss çıkacaksa true.
export function raidAfter(n) {
  var area = areaOf(n); if (!RAID.areas[area]) return false;
  var all = read(), base = area * 20, end = base + RAID.last;
  var r = all[area] || (all[area] = { at: null, tries: 0, won: false, on: 0 });
  if (r.won) return false;
  if (r.at === null) { // bölgeye girince (ya da güncellemeyle ortasında) bir kez belirlenir
    var lo = Math.max(base + RAID.first[0], n), hi = base + RAID.first[1];
    r.at = lo <= hi ? pick(lo, hi) : n <= end ? pick(n, end) : 0;
  }
  var go = r.at > 0 && n >= r.at && n <= end;
  if (go) { r.on = n + 1; r.last = n; r.tries++; r.at = 0; r.left = RAID.balls; r.hits = 0; }
  write(all); return go;
}
// bu bölüme girmeden önce bekleyen boss (yarıda çıkılan dövüş de buradan sürer)
export function raidPending(level) {
  var r = read()[areaOf(level - 1)];
  return r && r.on === level ? r : null;
}
export function raidKeep(level, left, hits) {
  var all = read(), r = all[areaOf(level - 1)];
  if (r && r.on === level) { r.left = left; r.hits = hits; write(all); }
}
// dövüş bitti; dönebilecekse true
export function raidEnd(level, won) {
  var area = areaOf(level - 1), all = read(), r = all[area]; if (!r || r.on !== level) return false;
  r.on = 0; r.at = 0;
  if (won) r.won = true;
  else if (Math.random() < (RAID.chance[r.tries - 1] || 0)) {
    var lo = r.last + RAID.gap[0], hi = Math.min(r.last + RAID.gap[1], area * 20 + RAID.last);
    if (lo <= hi) r.at = pick(lo, hi);
  }
  write(all); return r.at > 0;
}
