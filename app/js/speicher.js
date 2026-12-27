// Einstellungen und Favoriten. Alles bleibt auf diesem Handy (localStorage).
const NAME = 'tv.einstellungen';
const VORGABE = { land: 'AT', modus: 'system', farbe: 'blau', favoriten: [], ordnung: {}, aus: {}, sportwahl: ['Fußball'], sportfav: [], sportaus: [] };
const liste = (x) => (Array.isArray(x) ? [...new Set(x.filter((k) => typeof k === 'string'))] : []);
const listen = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [k, liste(v)]));

export function lies() {
  let e = {};
  try { e = JSON.parse(localStorage.getItem(NAME)) || {}; } catch { /* leer oder gesperrt */ }
  // Früher gab es nur eine Sportart (sportart). Sie wird zur ersten Auswahl.
  const { sportart, ...rest } = e, wahl = Array.isArray(e.sportwahl) ? liste(e.sportwahl) : [typeof sportart === 'string' ? sportart : 'Fußball'];
  return { ...VORGABE, ...rest, sportwahl: wahl, sportfav: liste(e.sportfav), sportaus: liste(e.sportaus), favoriten: liste(e.favoriten), ordnung: listen(e.ordnung), aus: listen(e.aus) };
}
export const E = lies();
export function sichere(aenderung = {}) {
  Object.assign(E, aenderung);
  try { localStorage.setItem(NAME, JSON.stringify(E)); return true; } catch { return false; }
}

/** Senderfolge: Favoriten zuerst, dann der Rest. Eigene Ordnung geht vor, neue Sender stehen an ihrem üblichen Platz. */
export function folge(sender, ordnung = [], favoriten = []) {
  const da = new Set(sender), fav = new Set(favoriten), eigen = ordnung.filter((k) => da.has(k)), drin = new Set(eigen);
  const aus = [...eigen];
  sender.forEach((k, i) => {
    if (drin.has(k)) return;
    // Neuer Sender: hinter seinen Vorgänger in der üblichen Reihenfolge.
    const p = i ? aus.indexOf(sender[i - 1]) + 1 : 0;
    aus.splice(p, 0, k);
  });
  return [...aus.filter((k) => fav.has(k)), ...aus.filter((k) => !fav.has(k))];
}
export function favorit(k, an = !E.favoriten.includes(k)) {
  sichere({ favoriten: an ? [...new Set([...E.favoriten, k])] : E.favoriten.filter((x) => x !== k) });
  return an;
}
const REST = 'Weiterer Sport';
export const sportSort = (l) => [...l].sort((a, b) => (a === REST) - (b === REST) || a.localeCompare(b, 'de'));
/** Sportarten für den Reiter Sport: Favoriten und Rest. Favoriten und Gewähltes bleiben auch ohne Sendung stehen. Ausgeblendetes fehlt ganz. */
export function sportListe(vorhanden, { sportwahl, sportfav, sportaus }) {
  const aus = new Set(sportaus), alle = sportSort(new Set([...vorhanden, ...sportfav, ...sportwahl])).filter((n) => !aus.has(n));
  return { fav: alle.filter((n) => sportfav.includes(n)), rest: alle.filter((n) => !sportfav.includes(n)), wahl: alle.filter((n) => sportwahl.includes(n)) };
}
export const sportWaehle = (namen, an) => sichere({ sportwahl: an ? [...new Set([...E.sportwahl, ...namen])] : E.sportwahl.filter((n) => !namen.includes(n)) });
/** Ein neuer Favorit ist gleich mit ausgewählt. */
export function sportFavorit(n, an) {
  sichere({ sportfav: an ? [...new Set([...E.sportfav, n])] : E.sportfav.filter((x) => x !== n) });
  if (an) sportWaehle([n], true);
}
export const sichtbar = (sender, land) => { const a = new Set(E.aus[land] || []); return folge(sender, E.ordnung[land], E.favoriten).filter((k) => !a.has(k)); };
