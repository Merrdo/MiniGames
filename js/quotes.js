// Dizi ve film replikleri. Oyun ve wiki aynı listeyi okur.
// Her replik tek bir davranışa bağlıdır: o davranış olunca %50 ihtimalle replik, yoksa normal yazı çıkar.
// Birden fazla davranış uyarsa replikler tek havuzda toplanır, içinden rastgele çekilir.
var q = function (side, line, source, when, scene, test) { return { side: side, line: line, source: source, when: when, scene: scene, test: test }; };
export var QUOTES = [
  q('win', 'Yeah, science!', 'Breaking Bad', 'Son hedefi patlama kırınca', 'Jesse, kimya bilgisi işe yarayınca coşar.', function (c) { return c.blast; }),
  q('win', 'Hasta la vista, baby.', 'Terminator 2', 'Tek atışta bitirince', 'Terminator, genç John’dan öğrendiği bu lafı ateş etmeden önce söyler.', function (c) { return c.one; }),
  q('win', 'Say my name.', 'Breaking Bad', 'Zor bölümü 3 yıldızla geçince', 'Walter White bir pazarlıkta adının söylenmesini ister.', function (c) { return c.hard && c.stars === 3; }),
  q('win', 'Elementary, my dear Watson.', 'Sherlock Holmes', '3 yıldız ve hiç boş atış yok', 'Holmes’un çıkarımını çok basit diye anlatması. Kitaplarda birebir geçmez.', function (c) { return c.stars === 3 && !c.misses; }),
  q('win', 'Sonsuzluğa ve ötesine!', 'Toy Story', 'Tek atışta 15+ seri', 'Oyuncak astronot Buzz Lightyear’ın sloganı.', function (c) { return c.combo >= 15; }),
  q('win', '10 puan Gryffindor’a!', 'Harry Potter', '10–14 seri yapıp geçince', 'İyi bir iş yapan öğrencinin binasına puan verilir.', function (c) { return c.combo >= 10 && c.combo < 15; }),
  q('win', 'Geçemezsin!', 'Yüzüklerin Efendisi', 'Sert engele 5+ vuruş yapıp geçince', 'Gandalf dar bir köprüde dev bir yaratığın önünü keser.', function (c) { return c.walls >= 5; }),
  q('win', 'Kıymetlimisss!', 'Yüzüklerin Efendisi', '350+ para kazanınca', 'Gollum, gözü gibi baktığı yüzüğe böyle seslenir.', function (c) { return c.earned >= 350; }),
  q('win', 'We’ve got work to do.', 'Supernatural', 'Her 10. bölümü geçince', 'Kardeşler yeni bir işe koyulurken söyler.', function (c) { return c.level % 10 === 0; }),

  q('lose', 'Dracarys.', 'Game of Thrones', 'Ejderhanın hiçbir kafası düşmeyince', 'Daenerys’in ejderhalarına ateş püskürtme emri.', function (c) { return c.group === 'boss3'; }),
  q('lose', 'Daha büyük bir sapan lazım.', 'Jaws uyarlaması', 'Ejderhaya 1–2 kafa kala', 'Şerif köpekbalığını yakından görünce daha büyük bir tekne gerektiğini söyler.', function (c) { return c.group === 'boss2' || c.group === 'boss1'; }),
  q('lose', 'Wilsooon!', 'Cast Away', '1–2 hedef kala', 'Issız adadaki adam, arkadaş edindiği voleybol topuna seslenir.', function (c) { return c.group === 'kilpayi'; }),
  q('lose', 'Déjà vu.', 'The Matrix', 'Aynı bölümde 5. kayıptan itibaren', 'Neo aynı kediyi iki kez görünce söyler.', function (c) { return c.group === 'inat' && c.fails >= 5; }),
  q('lose', 'I’ll be back.', 'The Terminator', 'Aynı bölümde 3. ve 4. kayıp', 'Terminator içeri alınmayınca bunu söyleyip çıkar.', function (c) { return c.group === 'inat' && c.fails < 5; }),
  q('lose', 'Show me the money!', 'Jerry Maguire', '6+ top satın alıp kaybedince', 'Sporcu, menajerine bu sözü coşkuyla bağırtır.', function (c) { return c.group === 'para' && c.bought >= 6; }),
  q('lose', 'Reddedemeyeceği teklifti, reddetmedin.', 'Baba uyarlaması', 'Az top satın alıp kaybedince', 'Don Corleone reddedilemeyecek bir teklif yapacağını söyler.', function (c) { return c.group === 'para' && c.bought < 6; }),
  q('lose', 'Yarın yeni bir gün.', 'Rüzgâr Gibi Geçti', 'Hedeflerin en çok dörtte biri kalınca', 'Scarlett zor bir anın ardından umudunu yarına bırakır.', function (c) { return c.group === 'az'; }),
  q('lose', 'Olacak o kadar!', 'Olacak O Kadar', 'Hedeflerin %25–60’ı kalınca', 'Levent Kırca’nın skeç programının adı.', function (c) { return c.group === 'orta'; }),
  q('lose', 'Hiçbir şey bilmiyorsun, Jon Snow.', 'Game of Thrones', 'Hedeflerin %60–85’i kalınca', 'Ygritte, Jon’a sık sık böyle takılır.', function (c) { return c.group === 'kotu'; }),
  q('lose', 'Why so serious?', 'Kara Şövalye', 'Hiçbir hedef kıramayınca', 'Joker’in ürpertici sorusu.', function (c) { return c.group === 'felaket' && c.left === c.total; }),
  q('lose', 'Houston, bir sorunumuz var.', 'Apollo 13', 'Felaket ve 3+ boş atış', 'Astronotlar arıza çıkınca yer ekibine haber verir.', function (c) { return c.group === 'felaket' && c.misses >= 3; }),
  q('lose', 'Oha falan oldum yani!', 'Popüler kalıp', 'Hedeflerin %85’ten fazlası kalınca', 'Belirli bir sahnesi yok; şaşkınlık kalıbı.', function (c) { return c.group === 'felaket'; })
];
export var WAITING = [
  ['I am the one who knocks.', 'Breaking Bad', 'boss’a ilk darbede'], ['Better call Saul!', 'Better Call Saul', 'zor duruma özel bir an gelince'],
  ['What’s in the box?!', 'Se7en', 'sandık ödülleri gelince'], ['Koş Forrest, koş!', 'Forrest Gump', 'hareketli hedefler gelince'],
  ['Güç seninle olsun!', 'Star Wars', 'bölüm öncesi uğurlama gelince'], ['There is no spoon.', 'The Matrix', 'görünmez hedef gelirse'],
  ['It’s alive!', 'Frankenstein', 'yeniden canlanan hedef gelirse'], ['Gotham’ın yeni kralı', 'Gotham', 'boss zafer ekranı yenilenince']
];
// uyan repliklerin hepsi havuza girer; en son çıkan, başka seçenek varken tekrar gelmez
export function pickQuote(side, c) { // aynı replik, o taraftaki son 5 sonuç içinde bir daha çıkmaz
  var key = 'sapan-quote-' + side + '-son', past = [];
  try { past = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
  var pool = QUOTES.filter(function (x) { return x.side === side && past.indexOf(x.line) < 0 && x.test(c); }).map(function (x) { return x.line; });
  var line = pool.length && Math.random() < 0.5 ? pool[Math.floor(Math.random() * pool.length)] : null;
  try { localStorage.setItem(key, JSON.stringify(past.concat(line).slice(-5))); } catch (e) {}
  return line;
}
