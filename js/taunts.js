// Kayıp ekranı yazıları. Oyun ve wiki aynı listeyi okur.
export var TAUNTS = [
  { id: 'kilpayi', name: 'Kıl payı', when: '1–2 hedef kaldıysa', lines: ['Kıl payı!', 'Yok artık, bu da mı kaçar?!', 'Ucundan döndü be!', 'Bir top! Tek bir top!', 'Burnunun dibindeydi!'] },
  { id: 'az', name: 'Az kaldı', when: 'hedeflerin en çok dörtte biri durduysa', lines: ['Az kalsın oluyordu!', 'Ah be, tam da sonunda!', 'Kokusunu almıştın!', 'Sonunu niye getirmiyorsun?', 'Bu sefer olacak, hissediyorum.'] },
  { id: 'orta', name: 'Orta', when: 'hedeflerin %25–60’ı durduysa', lines: ['Tam ısınmıştın, toplar bitti!', 'Olacak gibiydi be!', 'Yarım yamalak!', 'Elin alışıyor gibi… Gibi.', 'Yarısı tamam, öbür yarısı kime kaldı?', 'Hadi ama, sende bu iş var!', 'Olacak o kadar!'] },
  { id: 'kotu', name: 'Kötü', when: 'hedeflerin %60–85’i durduysa', lines: ['Beceriksiz!', 'Yapma be usta!', 'O nasıl atıştı öyle?', 'Sapan sende, suç kimde?', 'Toplar sana küstü.', 'Rüzgâr vardı, değil mi? Tabii tabii…', 'Idjit!'] },
  { id: 'felaket', name: 'Felaket', when: 'hedeflerin %85’ten fazlası durduysa', lines: ['Bu neydi şimdi?!', 'Yuh artık!', 'Elin ayağına mı dolaştı?', 'Hedefler gülmekten kırılıyor.', 'Sapan bile utandı.', 'Dur, sen bunu bilerek yaptın!', 'Ben görmedim, sen de unut.', 'Houston, we have a problem.', 'Oha falan oldum yani!'] },
  { id: 'boss3', name: 'Boss: 3 kafa', when: 'ejderhanın hiçbir kafası düşmediyse', lines: ['Ejderha esnedi bile.', 'Pulunu bile çizemedin!', 'Ejderha “Bu kim?” diyor.', 'Daha büyük bir sapan lazım.'] },
  { id: 'boss2', name: 'Boss: 2 kafa', when: 'bir kafa düştüyse', lines: ['Bir gitti, ikisi sana gülüyor.', 'Kafanın biri yetmez!'] },
  { id: 'boss1', name: 'Boss: 1 kafa', when: 'tek kafa kaldıysa', lines: ['Son kafaydı be!', 'Ejderha ucuz yırttı!'] },
  { id: 'para', name: 'Top alıp kaybettin', when: 'o bölümde top satın aldıysan', lines: ['Paralar da gitti!', 'Takviye de kurtarmadı.', 'Dükkâncı sana bayılıyor.', 'Yatırım tavsiyesi değildir.', 'Reddedemeyeceği teklifti, reddetmedin.'] },
  { id: 'inat', name: 'Üst üste kayıp', when: 'aynı bölümde 3. kayıp ve sonrası', lines: ['Yine mi sen?!', 'Bu bölümle senin derdin ne?', 'İnadına bayıldım!', 'Bölüm seni ezberledi.', 'Burada kira ödemeye başla artık.', 'I’ll be back.', 'Winchester’lar bile bu kadar ölmedi.'] }
];
// Öncelik: boss, kıl payı, üst üste kayıp, top satın alma, sonra kalan hedef oranı
export function tauntGroup(c) { // { boss, left, total, fails, bought }
  if (c.boss) return 'boss' + Math.max(1, Math.min(3, c.left));
  if (c.left <= 2) return 'kilpayi';
  if (c.fails >= 3) return 'inat';
  if (c.bought) return 'para';
  var r = c.left / (c.total || 1);
  return r <= 0.25 ? 'az' : r <= 0.6 ? 'orta' : r <= 0.85 ? 'kotu' : 'felaket';
}
// gruptaki yazıların hepsi çıkmadan aynısı tekrar gelmez
export function pickTaunt(c) {
  var id = tauntGroup(c), lines = TAUNTS.filter(function (t) { return t.id === id; })[0].lines, seen = {}, last;
  try { seen = JSON.parse(localStorage.getItem('sapan-taunt')) || {}; } catch (e) {}
  var used = seen[id] || [];
  last = used[used.length - 1];
  if (used.length >= lines.length) used = [];
  var rest = lines.filter(function (s) { return used.indexOf(s) < 0 && s !== last; });
  var s = rest[Math.floor(Math.random() * rest.length)];
  seen[id] = used.concat(s);
  try { localStorage.setItem('sapan-taunt', JSON.stringify(seen)); } catch (e) {}
  return s;
}
