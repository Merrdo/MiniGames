// Engel ve top kuralları: oyun, tanıtım kartları ve wiki aynı yerden okur.
// Burada bir değeri değiştirmek üçünü birden günceller.
export var RULES = {
  bomb: { radius: 82, fuse: 0.09, damage: 99 },  // damage: patlamanın vuruş gücü (99 = her şeyi kırar)
  split: { angles: [-0.7, 0.7], max: 7 },        // angles: eklenen kopyaların açıları; havada max top varsa kopya çıkmaz
  hard: { hp: 2 },                               // sert engelin kaç vuruşta kırıldığı
  iron: { damage: 99 },                          // balyozun sert engele vuruş gücü
  // reçine: holds = her tutuşun süresi (0 = atana kadar bırakmaz), dizinin boyu = en çok kaç kez yapışır
  resin: { holds: [0, 2.5], power: [1, 0.85] },  // power: yapışık yerden atışın hız çarpanı
  strike: { perSide: 3 }                         // şimşek dolunca her harften patlayan top
};
// güçlü vuruş: son darbeden önceki canları düşer (son darbeyi damage() vurur)
export function weaken(p, power) { p.hp = Math.max(1, p.hp - (power - 1)); }
// patlamanın değdiği parçalar; bombalar zincirlenir. wave: kaçıncı patlamada vurulduğu
export function blastPlan(pegs, x, y, skip) {
  var out = [], done = [skip], queue = [{ x: x, y: y, wave: 0 }];
  while (queue.length) {
    var f = queue.shift();
    pegs.forEach(function (p) {
      if (p.dead || done.indexOf(p) >= 0 || Math.hypot(p.x - f.x, p.y - f.y) >= RULES.bomb.radius) return;
      done.push(p);
      var breaks = p.hp <= RULES.bomb.damage;
      out.push({ p: p, wave: f.wave, breaks: breaks });
      if (p.type === 'b' && breaks) queue.push({ x: p.x, y: p.y, wave: f.wave + 1 });
    });
  }
  return out;
}
