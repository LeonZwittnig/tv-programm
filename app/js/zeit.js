// Zeitrechnung in österreichischer Zeit. Intern ist jede Zeit eine Zahl: Minuten seit 1970 (UTC).
export const ZONE = 'Europe/Vienna';
export const MIN = 60000;

const teile = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE, hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const cache = new Map();

/** Verschiebung Wien–UTC in Minuten zum Zeitpunkt m. */
export function versatz(m) {
  const stunde = Math.floor(m / 60);
  let v = cache.get(stunde);
  if (v === undefined) {
    const p = {};
    for (const t of teile.formatToParts(new Date(stunde * 60 * MIN))) p[t.type] = +t.value;
    v = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / MIN - stunde * 60;
    if (cache.size > 5000) cache.clear();
    cache.set(stunde, v);
  }
  return v;
}

const zwei = (n) => String(n).padStart(2, '0');
const lokal = (m) => new Date((m + versatz(m)) * MIN);

/** Kalendertag in Wien, z. B. "2026-12-27". */
export const tagVon = (m) => lokal(m).toISOString().slice(0, 10);
/** Uhrzeit in Wien, z. B. "20:15". */
export const uhrzeit = (m) => { const d = lokal(m); return zwei(d.getUTCHours()) + ':' + zwei(d.getUTCMinutes()); };

/** Zeitpunkt zu Kalendertag und Uhrzeit in Wien. In der Lücke der Sommerzeit gilt die Zeit danach. */
export function zeitpunkt(tag, hhmm = '00:00') {
  const roh = Date.parse(`${tag}T${hhmm}:00Z`) / MIN;
  const a = roh - versatz(roh - 120); // Versatz vor einem möglichen Wechsel
  const b = roh - versatz(a);
  if (a + versatz(a) === roh) return a;
  if (b + versatz(b) === roh) return b;
  return a;
}

export const tagPlus = (tag, n) => new Date(Date.parse(tag + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const jetzt = () => Math.floor(Date.now() / MIN);

const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const MONATE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const wt = (tag) => TAGE[new Date(tag + 'T12:00:00Z').getUTCDay()];

/** "So, 27. Dezember" */
export const tagKurz = (tag) => `${wt(tag).slice(0, 2)}, ${+tag.slice(8)}. ${MONATE[+tag.slice(5, 7) - 1]}`;
/** "So, 27.12." */
export const tagKnapp = (tag) => `${wt(tag).slice(0, 2)}, ${+tag.slice(8)}.${+tag.slice(5, 7)}.`;
/** "Heute", "Morgen" oder Datum */
export function tagName(tag, heute = tagVon(jetzt())) {
  if (tag === heute) return 'Heute, ' + tagKurz(tag).slice(4);
  if (tag === tagPlus(heute, 1)) return 'Morgen, ' + tagKurz(tag).slice(4);
  if (tag === tagPlus(heute, -1)) return 'Gestern, ' + tagKurz(tag).slice(4);
  return tagKurz(tag);
}
export const standText = (iso) => { const m = Math.floor(Date.parse(iso) / MIN); const t = tagVon(m); return `${+t.slice(8)}.${+t.slice(5, 7)}.${t.slice(0, 4)}, ${uhrzeit(m)} Uhr`; };
