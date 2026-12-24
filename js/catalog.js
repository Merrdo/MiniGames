// Dükkan kataloğu. Yeni ürün: ITEMS'e satır ekle. Yeni tür (yetenek vb.): INVENTORY'ye de ekle
// ve oyunda etkisini sapan.js içinde yaz.
export var CATEGORIES = [
  { id: 'balls', name: 'Toplar' },
  { id: 'powers', name: 'Yetenekler' } // ürünü olmayan sekme kilitli görünür
];

function ball(x, y, r) { // oyundaki topla aynı çizim
  return '<circle cx="' + (x + 2) + '" cy="' + (y + 6) + '" r="' + r + '" fill="#000" opacity=".2"/>' +
    '<g class="b"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFF6E4" stroke="#14142B" stroke-width="3"/>' +
    '<circle cx="' + (x - r * 0.34) + '" cy="' + (y - r * 0.34) + '" r="' + r * 0.22 + '" fill="#fff"/></g>';
}
function art(w, spots, r) {
  return '<svg viewBox="0 0 ' + w + ' 100">' + spots.map(function (p) { return ball(p[0], p[1], r); }).join('') + '</svg>';
}

// Eldeki şeyler. cap: taşıma sınırı (have = bölümdeki miktar, bölüm dışında null)
export var INVENTORY = {
  ball: {
    key: 'sapan-stock',
    cap: function (have) { return have === null ? 5 : 8; },
    icon: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#FFF6E4" stroke="#14142B" stroke-width="3"/><circle cx="12" cy="12" r="2.800" fill="#fff"/></svg>'
  }
};

export var ITEMS = [
  { id: 'ball1', cat: 'balls', gives: 'ball', qty: 1, price: 300, name: '1 top', tone: '#FFC93C', art: art(100, [[50, 50]], 25) },
  { id: 'ball3', cat: 'balls', gives: 'ball', qty: 3, price: 900, name: '3 top', tone: '#5CE1C6', art: art(100, [[30, 66], [70, 66], [50, 32]], 19) },
  { id: 'ball5', cat: 'balls', gives: 'ball', qty: 5, price: 1500, name: '5 top', tone: '#FF6B57', wide: true, art: art(220, [[62, 68], [110, 68], [158, 68], [86, 30], [134, 30]], 22) }
];
