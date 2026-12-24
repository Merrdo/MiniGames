// Geliştirici modu: tüm oyunlar için ortak anahtar.
// Açıkken para birimleri sınırsızdır ve kayıtlı bakiyeye dokunulmaz (kapatınca geri gelir).
// Yeni oyun: bakiye okurken devOn() ? Infinity : kayıt, yazarken devOn() ise atla, gösterirken ∞.
var KEY = 'dd-dev';
export function devOn() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
export function setDev(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} }
