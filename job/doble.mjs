// EPG dobleM (github.com/davidmuma/EPG_dobleM): etwa sieben Tage für Spanien und für Sportsender aus Deutschland, Großbritannien und Frankreich.
// Die Daten verlängern nur Sender, die epgshare01 schon liefert. Außerdem decken sie einen Fehler auf:
// epgshare01 zeigt viele spanische Sender genau einen Tag zu spät (geprüft am 27.12.2026).
import * as X from './xmltv.mjs';
import { kurz } from './sender.mjs';
import { ordne } from './ausgabe.mjs';
import { istPlatzhalter } from './sport.mjs';
import { gleichheit, anhaengen } from './blue.mjs';
import { norm } from '../app/js/text.js';

export const ADRESSE = 'https://raw.githubusercontent.com/davidmuma/EPG_dobleM/master/guiatv.xml.gz';
const VORSATZ = { UK: 'GB', DE: 'DE', FR: 'FR' }, TAG = 1440;

/** Schlüssel eines dobleM-Senders oder null. "UK | Sky Sports F1" -> GB:skysportsf1, "La 1 HD" -> ES:la1 */
export function schluessel(name, vorhanden) {
  const m = /^([A-Z]{2})\s*[|·]\s*(.+)$/.exec(name), land = m ? VORSATZ[m[1]] : 'ES';
  if (!land) return null;
  const k = `${land}:${kurz(m ? m[2] : name)}`;
  return vorhanden.has(k) ? k : null;
}
const ANGABEN = /^[^,·|]+,[^ ,][^·|]*$/; // "Magazine sportif,Multisports" ohne Text
/** Trennt die Angaben am Anfang der Beschreibung ("Deportes,Boxeo | 2026 | TP · Text · País: …") vom Text. */
export function saeubern(p) {
  const e = (s) => String(s || '').replace(/\\u([0-9a-f]{4})/gi, (_, h) => X.entziffern(`&#x${h};`));
  let titel = e(p.titel), unter = e(p.unter); const teile = e(p.text).split(/(?:^|\s)·\s+/); let kopf = teile.length > 1 || /\|/.test(teile[0]) ? teile.shift() : '';
  if (!kopf && ANGABEN.test(teile[0]) && teile[0].length < 60) kopf = teile.shift();
  if ((ANGABEN.test(unter) && unter.length < 60) || /\|\s*(\d{4}\b|TP\b|\+\d|★)/.test(unter)) { kopf ||= unter; unter = ''; }
  const kat = [...(p.kat || []), ...kopf.split('|')[0].split(',')].map((x) => x.trim()).filter(Boolean);
  if (/^DIRECTO\b/.test(titel)) { titel = titel.replace(/^DIRECTO\b[\s·:]*/, ''); kat.push('Directo'); }
  const i = titel.indexOf(' · '); if (i > 0) { unter ||= titel.slice(i + 3).trim(); titel = titel.slice(0, i).trim(); }
  const f = /^(.{2,}?)\s+(T\d+(?:\/\d+)?(?:\s+E\d+)?|E\d+)$/.exec(titel); if (f) { titel = f[1]; unter ||= f[2]; }
  return { start: p.start, ende: p.ende, titel, unter: unter === titel ? '' : unter, text: teile.filter((t) => !/^País:/.test(t)).join(' ').trim(), kat, alt: p.alt };
}
const LEER = /^(disfruta de |programa por determinar|programaci[oó]n por determinar|sin emisi[oó]n)/i;

/** Ergibt { schlüssel: Sendungen } für alle Sender, die es schon gibt. planES dient der Zuordnung über den Inhalt. */
export function lesen(xml, vorhanden, planES = {}) {
  const zu = new Map(), je = {}, aus = {}, listen = new Map();
  for (const [kopf, b] of X.bloecke(xml, 'channel')) {
    const id = X.entziffern(/\bid="([^"]*)"/.exec(kopf)?.[1] || '');
    const k = [id, ...[...b.matchAll(/<display-name[^>]*>([^<]*)</g)].map((m) => X.entziffern(m[1]))].map((n) => schluessel(n, vorhanden)).find(Boolean);
    if (k) zu.set(id, k);
  }
  const fremd = /^[A-Z]{2}\s*[|·]/;
  for (const p of X.sendungen(xml, (c) => zu.has(c) || !fremd.test(c))) { const s = saeubern(p); if (!istPlatzhalter(s.titel) && !LEER.test(s.titel) && kurz(s.titel) !== kurz(p.ch)) (je[p.ch] ||= []).push(s); }
  for (const [id, l] of Object.entries(je)) { const o = ordne(l), k = zu.get(id); if (!o.length) continue; if (!k) listen.set(id, o); else if (!aus[k] || o.length > aus[k].length) aus[k] = o; }
  // Übrige spanische Sender heißen hier anders ("Canal Historia" / "Historia"). Der Inhalt zeigt, welcher Sender es ist.
  const kandidaten = [...listen.values()].map((l) => [l, new Map(l.map((p) => [p.start, norm(p.titel)]))]);
  for (const [k, a] of Object.entries(planES)) {
    if (aus[k] || !k.startsWith('ES:')) continue;
    let gut = 0, wahl = null;
    for (const [l, m] of kandidaten) for (const v of [0, -TAG]) { const q = anteil(a, m, l[0].start, l.at(-1).start, v); if (q > gut) { gut = q; wahl = l; } }
    if (gut >= 0.7) aus[k] = wahl;
  }
  if (Object.keys(aus).length < 40) throw new Error(`dobleM: nur ${Object.keys(aus).length} Sender zugeordnet`);
  return aus;
}
function anteil(a, m, von, bis, v) {
  let n = 0, ok = 0; const titel = new Set();
  for (const p of a) {
    const s = p.start + v; if (s < von || s > bis) continue; n++;
    const t = norm(p.titel), w = t.split(' ').filter((x) => x.length > 3);
    for (let i = -10; i <= 10; i++) { const y = m.get(s + i); if (y && (y === t || w.some((x) => y.includes(x)))) { ok++; titel.add(t); break; } }
  }
  return n >= 20 && titel.size >= 5 ? ok / n : 0;
}
/** Fehlen Kategorie oder Beschreibung, gelten die Angaben derselben Sendung aus b. */
function ergaenze(a, b) {
  const m = new Map(b.map((p) => [p.start, p]));
  return a.map((p) => {
    if (p.kat?.length && p.text) return p;
    for (let i = 0; i <= 10; i++) for (const v of [i, -i]) { const q = m.get(p.start + v); if (q && norm(q.titel) === norm(p.titel)) return { ...p, kat: p.kat?.length ? p.kat : q.kat, text: p.text || q.text }; }
    return p;
  });
}
/**
 * Führt einen Sender zusammen. Ergibt { plan, art }:
 * 'gleich' – verlängert; 'tag' – epgshare01 lag einen Tag daneben, das Programm ist berichtigt; null – passt nicht.
 * mitTag: Nur Spanien hat diesen Fehler. Dauerfüller mit immer gleichem Titel beweisen nichts.
 */
export function vereine(a, b, mitTag = true) {
  const g0 = gleichheit(a, b) ?? 0, frueher = a.map((p) => ({ ...p, start: p.start - TAG, ende: p.ende - TAG })), g1 = gleichheit(frueher, b) ?? 0;
  if (mitTag && new Set(a.map((p) => p.titel)).size >= 5 && g1 >= 0.4 && g1 >= g0 + 0.2) return { plan: anhaengen(anhaengen(frueher.filter((p) => p.ende <= b[0].start), b), frueher), art: 'tag' };
  return g0 >= 0.4 ? { plan: anhaengen(ergaenze(a, b), b), art: 'gleich' } : null;
}
