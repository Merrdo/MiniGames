// Dükkan kataloğu. Yeni top paketi: ITEMS'e satır. Yeni kaplama: SKINS'e satır + skins.js'e çizim.
// Yeni yetenek: ABILITIES'e satır, etkisi sapan.js'te yazılır.
export var CATEGORIES = [
  { id: 'balls', name: 'Toplar' },
  { id: 'powers', name: 'Yetenekler' },
  { id: 'skins', name: 'Kaplamalar' }
];

// Eldeki şeyler. cap: taşıma sınırı (have = bölümdeki miktar, bölüm dışında null)
export var INVENTORY = {
  ball: { key: 'sapan-stock', cap: function (have) { return have === null ? 5 : 8; } },
  iron: { key: 'sapan-iron', cap: function () { return 5; } }, // balyoz top: atıldıkça harcanır, bölümler arası kalır
  resin: { key: 'sapan-resin', cap: function () { return 5; } } // reçine top: aynı kural
};

export var ITEMS = [
  { id: 'ball1', gives: 'ball', qty: 1, price: 300, name: '1 top', tone: '#FFC93C', box: 100, r: 28, spots: [[50, 50]] },
  { id: 'ball3', gives: 'ball', qty: 3, price: 900, name: '3 top', tone: '#5CE1C6', box: 100, r: 20, spots: [[29, 68], [71, 68], [50, 31]] },
  { id: 'ball5', gives: 'ball', qty: 5, price: 1500, name: '5 top', tone: '#FF6B57', box: 100, r: 15, spots: [[21, 66], [50, 66], [79, 66], [35, 34], [65, 34]] },
  { id: 'iron1', gives: 'iron', qty: 1, price: 600, name: 'Balyoz top', tone: '#8D93AD', box: 100, r: 31, spots: [[50, 50]] },
  { id: 'resin1', gives: 'resin', qty: 1, price: 500, name: 'Reçine top', tone: '#F08512', box: 100, r: 31, spots: [[50, 50]] }
];

// Bir kez alınır, kalıcı olarak açık kalır
export var ABILITIES = [
  { id: 'catcher', price: 2000, name: 'Top tutucu', text: 'Tutucuya düşen top sana geri döner.' }
];

export var SKINS = [
  { id: 'klasik', name: 'Klasik', price: 0, tone: '#1780D0' },
  { id: 'karpuz', name: 'Karpuz', price: 600, tone: '#2FA45A' },
  { id: 'misket', name: 'Misket', price: 900, tone: '#7A3FB5' },
  { id: 'kurabiye', name: 'Kurabiye', price: 900, tone: '#C7432F' },
  { id: 'goz', name: 'Göz', price: 1200, tone: '#1E2A4A' },
  { id: 'gezegen', name: 'Gezegen', price: 1500, tone: '#3B2C78' }
];
