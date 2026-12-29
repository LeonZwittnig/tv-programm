// Einstellungen und Favoriten. Alles bleibt auf diesem Handy (localStorage).
const NAME = 'tv.einstellungen';
const VORGABE = { land: 'AT', modus: 'system', farbe: 'blau', favoriten: [], ordnung: {}, aus: {}, konto: [] };
const liste = (x) => (Array.isArray(x) ? [...new Set(x.filter((k) => typeof k === 'string'))] : []);
const listen = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [k, liste(v)]));

export function lies() {
  let e = {};
  try { e = JSON.parse(localStorage.getItem(NAME)) || {}; } catch { /* leer oder gesperrt */ }
  const bekannt = Object.fromEntries(Object.keys(VORGABE).filter((k) => k in e).map((k) => [k, e[k]])); // Einträge früherer Fassungen fallen weg.
  return { ...VORGABE, ...bekannt, konto: liste(e.konto), favoriten: liste(e.favoriten), ordnung: listen(e.ordnung), aus: listen(e.aus) };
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
