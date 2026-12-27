// blue TV (Swisscom): Programm für die späteren Tage. Die Schnittstelle ist nicht dokumentiert und kann jederzeit ausfallen.
import { kurz } from './sender.mjs';
import { entziffern } from './xmltv.mjs';
import { istPlatzhalter } from './sport.mjs';
import { norm } from '../app/js/text.js';

const BASIS = 'https://services.sg101.prd.sctv.ch';
const HEIMATEN = { de: ['DE', 'AT', 'CH'], fr: ['FR', 'CH'], it: ['IT', 'CH'], en: ['GB'] };
const ENDUNG = { D: ['DE', 'CH', 'AT'], F: ['FR', 'CH'], I: ['IT', 'CH'], IT: ['IT'], E: ['GB'], UK: ['GB'] };

/** Ordnet blue-Sender unseren Schlüsseln zu: Map schlüssel -> blue-Nummer. */
export function zuordnen(liste, vorhanden) {
  const aus = new Map();
  for (const c of liste) {
    if (c.Visibility !== 'Visible') continue;
    const titel = String(c.Title), e = / (D|F|IT|I|E|UK)$/.exec(titel);
    const versuche = [[titel, HEIMATEN[(c.Languages || [])[0]] || []]];
    if (e) versuche.push([titel.slice(0, e.index), ENDUNG[e[1]]]);
    for (const [name, homes] of versuche) {
      const k = homes.map((h) => `${h}:${kurz(name)}`).find((x) => vorhanden.has(x));
      if (k && !aus.has(k)) { aus.set(k, String(c.Identifier)); break; }
    }
  }
  return aus;
}
const zeit = (d) => new Date(d).toISOString().replace(/\D/g, '').slice(0, 12);

/** Wandelt eine Antwort in Sendungen je blue-Nummer um. Platzhalter fallen weg. */
export function lesen(json) {
  const aus = {};
  for (const n of json?.Nodes?.Items || []) {
    const l = [];
    for (const i of n?.Content?.Nodes?.Items || []) {
      if (i.Kind !== 'Broadcast') continue;
      const d = i.Content?.Description || {}, a = i.Availabilities?.[0] || {};
      const start = Math.round(Date.parse(a.AvailabilityStart) / 60000), ende = Math.round(Date.parse(a.AvailabilityEnd) / 60000);
      const titel = entziffern(String(d.Title || ''));
      if (!(ende > start) || istPlatzhalter(titel)) continue;
      l.push({ start, ende, titel, unter: entziffern(String(d.Subtitle || '')), text: entziffern(String(d.Summary || '')), kat: [], alt: false });
    }
    aus[n.Identifier] = l;
  }
  return aus;
}
export async function abrufen(hole, vorhanden, jetztMs, tage = 13, log = console.log) {
  const liste = JSON.parse(await hole(`${BASIS}/portfolio/tv/channels`));
  if (!Array.isArray(liste) || liste.length < 200) throw new Error('blue: Senderliste unvollständig');
  const zu = zuordnen(liste, vorhanden), nr = [...zu.values()], erg = {};
  log(`blue: ${nr.length} Sender zugeordnet`);
  const auftraege = [];
  // Start morgen: Die Überschneidung mit epgshare01 dient zur Prüfung der Zuordnung.
  for (let t = 1; t <= tage; t += 2) for (let i = 0; i < nr.length; i += 30) auftraege.push([nr.slice(i, i + 30), jetztMs + t * 864e5, jetztMs + Math.min(t + 2, tage + 1) * 864e5]);
  let fehler = 0;
  const arbeiter = async () => {
    for (let a; (a = auftraege.shift());) {
      try {
        const j = lesen(JSON.parse(await hole(`${BASIS}/catalog/tv/channels/list/(ids=${a[0].join(',')};start=${zeit(a[1])};end=${zeit(a[2])};level=normal)`)));
        for (const [id, l] of Object.entries(j)) (erg[id] ||= []).push(...l);
      } catch (e) { if (++fehler > 5) throw new Error('blue: zu viele Fehler, zuletzt ' + e.message); }
    }
  };
  await Promise.all([1, 2, 3, 4].map(arbeiter));
  const aus = {};
  for (const [k, id] of zu) {
    const l = [...new Map((erg[id] || []).map((s) => [s.start, s])).values()].sort((x, y) => x.start - y.start);
    if (l.length) aus[k] = l;
  }
  if (Object.keys(aus).length < 50) throw new Error('blue: zu wenige Sender mit Daten');
  return aus;
}
/** Anteil gleicher Sendungen im gemeinsamen Zeitraum. null = kein gemeinsamer Zeitraum. */
export function gleichheit(a, b) {
  if (!a.length || !b.length) return null;
  const von = Math.max(a[0].start, b[0].start), bis = Math.min(a.at(-1).ende, b.at(-1).ende);
  const x = a.filter((s) => s.start >= von && s.ende <= bis);
  if (x.length < 4) return null;
  const w = (s) => new Set(norm(`${s.titel} ${s.unter}`).split(' ').filter((t) => t.length > 2));
  let ok = 0;
  for (const s of x) { const ws = w(s); if (b.some((t) => Math.abs(t.start - s.start) <= 10 && [...w(t)].some((z) => ws.has(z)))) ok++; }
  return ok / x.length;
}
/** Hängt die späteren Sendungen an. Vorhandene Sendungen bleiben unverändert. */
export function anhaengen(a, b) {
  const ende = a.length ? a.at(-1).ende : -Infinity;
  return [...a, ...b.filter((s) => s.start >= ende - 10).map((s) => (s.start < ende ? { ...s, start: ende } : s)).filter((s) => s.ende > s.start)];
}
