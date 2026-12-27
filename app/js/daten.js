// Lädt die Programmdaten und hält sie für den Betrieb ohne Internet im Cache.
// Jede Datei hat eine Prüfsumme im Index. Unveränderte Dateien lädt die App nicht noch einmal.
const CACHE = 'tv-daten', BASIS = new URL('../daten/', import.meta.url).href;
const adresse = (pfad, h) => `${BASIS}${pfad}${h ? '?h=' + h : ''}`;
export const zustand = { index: null, offline: false, geprueft: 0 };
const laufend = new Map(), speicher = new Map();

const oeffne = async () => { try { return await caches.open(CACHE); } catch { return null; } };
async function netz(url, init) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
  try {
    const r = await fetch(url, { ...init, signal: c.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}
const gueltig = (i) => i && i.version === 1 && i.laender && i.sender && i.dateien;

export async function indexAusCache() {
  try {
    const r = await (await oeffne())?.match(adresse('index.json')), i = r && await r.json();
    if (gueltig(i)) zustand.index = i;
  } catch { /* kein Cache */ }
  return zustand.index;
}
/** Holt den Index neu. Ergibt true, wenn er sich geändert hat. Ohne Netz gilt der alte Index weiter. */
export async function indexNeu() {
  let i;
  try {
    i = JSON.parse(await netz(adresse('index.json'), { cache: 'no-store' }));
    if (!gueltig(i)) throw new Error('Index unlesbar');
    zustand.offline = false; zustand.geprueft = Date.now();
  } catch { zustand.offline = true; return false; }
  if (zustand.index && zustand.index.erstellt >= i.erstellt) return false;
  zustand.index = i;
  const c = await oeffne();
  try { await c?.put(adresse('index.json'), new Response(JSON.stringify(i))); } catch { /* Speicher voll */ }
  aufraeumen(c, i);
  return true;
}
async function aufraeumen(c, i) {
  try {
    for (const r of await c.keys()) { const p = new URL(r.url).href.slice(BASIS.length).split('?')[0]; if (p !== 'index.json' && !i.dateien[p]) await c.delete(r); }
  } catch { /* nächstes Mal */ }
}
/** Lädt eine Datei. Ergibt { inhalt, stand } oder wirft einen Fehler. stand steht nur bei einer älteren Fassung. */
export function lade(pfad) {
  const h = zustand.index?.dateien[pfad];
  if (!h) return Promise.reject(new Error('Keine Daten'));
  const id = pfad + h;
  if (speicher.has(pfad) && speicher.get(pfad).h === h) return Promise.resolve(speicher.get(pfad));
  if (!laufend.has(id)) laufend.set(id, hole(pfad, h).finally(() => laufend.delete(id)));
  return laufend.get(id);
}
async function hole(pfad, h) {
  const c = await oeffne(), url = adresse(pfad, h), merke = (inhalt, stand, hh = h) => {
    const e = { inhalt, stand, h: hh };
    if (!pfad.startsWith('suche/')) { speicher.set(pfad, e); if (speicher.size > 24) speicher.delete(speicher.keys().next().value); }
    return e;
  };
  try { const da = await c?.match(url); if (da) return merke(await da.json(), null); } catch { /* neu laden */ }
  let text;
  try { text = await netz(url); JSON.parse(text); zustand.offline = false; } catch (f) {
    if (!(f instanceof SyntaxError)) zustand.offline = true;
    // Ohne Netz: die zuletzt geladene Fassung dieser Datei mit ihrem eigenen Stand.
    try { const alt = await c?.match(adresse(pfad), { ignoreSearch: true }); if (alt) return merke(await alt.json(), alt.headers.get('x-stand'), 'alt'); } catch { /* nichts da */ }
    throw new Error(f instanceof SyntaxError ? 'Datei unlesbar' : 'Keine Verbindung');
  }
  try {
    const alt = await c.keys(adresse(pfad), { ignoreSearch: true });
    await c.put(url, new Response(text, { headers: { 'content-type': 'application/json', 'x-stand': standVon(pfad) } }));
    for (const r of alt) if (r.url !== url) await c.delete(r);
  } catch { /* Speicher voll: Die Daten gelten trotzdem für jetzt. */ }
  return merke(JSON.parse(text), null);
}
function standVon(pfad) {
  const i = zustand.index, l = pfad.split('/')[1]?.slice(0, 2);
  return i.laender[l]?.stand || Object.values(i.laender).map((x) => x.stand).sort()[0] || i.erstellt;
}
export const aeltesterStand = () => Object.values(zustand.index?.laender || {}).map((l) => l.stand).sort()[0];
