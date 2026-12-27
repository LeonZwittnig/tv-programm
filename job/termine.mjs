// Sporttermine für die Zeit nach dem Fernsehprogramm. Hier steht, wann ein Wettkampf stattfindet, nicht auf welchem Sender er läuft.
// Quellen: openfootball (CC0), sportstimes (MIT), US-Spielpläne von epgshare01, Wikipedia (CC BY-SA 4.0). Jede Quelle hat einen eigenen Stand in zustand/.
import * as X from './xmltv.mjs';
import { tagVon, tagPlus } from '../app/js/zeit.js';
import { wikipedia } from './termine-wiki.mjs';

const ROH = 'https://raw.githubusercontent.com/';
export const TAGE = 370;
const versatzIn = new Map();
/** Minuten seit 1970 für eine Ortszeit in einer beliebigen Zone. */
export function ortszeit(tag, hhmm, zone) {
  if (!versatzIn.has(zone)) versatzIn.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
  const roh = Date.parse(`${tag}T${hhmm.padStart(5, '0')}:00Z`) / 6e4, v = (m) => { const p = {}; for (const t of versatzIn.get(zone).formatToParts(new Date(m * 6e4))) p[t.type] = +t.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 6e4 - m; };
  const a = roh - v(roh), b = roh - v(a);
  return b + v(b) === roh ? b : a;
}
const saison = (tag) => { const j = +tag.slice(0, 4) - (tag.slice(5, 7) < '07' ? 1 : 0); return `${j}-${String(j + 1).slice(2)}`; };

// --- Fußball -----------------------------------------------------------------------------------
const LIGEN = [
  ['de.1', 'Bundesliga (Deutschland)', 'Europe/Berlin'], ['en.1', 'Premier League (England)', 'Europe/London'], ['en.2', 'Championship (England)', 'Europe/London'], ['es.1', 'LaLiga (Spanien)', 'Europe/Madrid'],
  ['it.1', 'Serie A (Italien)', 'Europe/Rome'], ['fr.1', 'Ligue 1 (Frankreich)', 'Europe/Paris'], ['nl.1', 'Eredivisie (Niederlande)', 'Europe/Amsterdam'], ['pt.1', 'Primeira Liga (Portugal)', 'Europe/Lisbon'],
];
const verein = (n) => String(n).replace(/\s+(FC|AFC|CF|SAD|BC|Calcio)$/, '').replace(/^(FC|AFC|RC|RCD|SC|SSC|AS|US|AC|ACF|SS|UD|CD|CA|Club) (?=(Barcelona|Internazionale|Lazio|Roma|Napoli|Monza|Fiorentina|Osasuna|Porto|Arouca)\b)/, '').trim();
export function spielplan(json, liga, zone) {
  return (json.matches || []).filter((m) => /^\d{4}-\d\d-\d\d$/.test(m.date) && m.team1 && m.team2 && !m.score).map((m) => {
    const n = /(\d+)$/.exec(m.round || '')?.[1], t = /^\d{1,2}:\d\d$/.test(m.time || '') ? ortszeit(m.date, m.time, zone) : null;
    return { tag: t ? tagVon(t) : m.date, min: t, art: 'Fußball', titel: `${verein(m.team1)} – ${verein(m.team2)}`, unter: `${liga}${n ? `, ${n}. Spieltag` : ''}` };
  });
}
/** Football.TXT der österreichischen Bundesliga. */
export function footballTxt(text, liga, zone) {
  const aus = []; let jahr = +(/# Dates\s+\w+ \w+ \d+ (\d{4})/.exec(text)?.[1] || 0), tag = '', runde = '', zeit = '', vormonat = 0;
  for (const z of text.split('\n')) {
    let m;
    if ((m = /^▪\s*(.+?)(?:\s*-\s*(\d+))?\s*$/.exec(z))) { runde = m[2] ? `${/Regular/.test(m[1]) ? '' : m[1] + ', '}${m[2]}. Runde` : m[1]; continue; }
    if ((m = /^\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*\s+([A-Z][a-z]{2})[a-z]*\s+(\d{1,2})(?:\s+(\d{4}))?\s*$/.exec(z))) {
      const mon = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[1]) / 3 + 1;
      if (m[3]) jahr = +m[3]; else if (mon < vormonat - 6) jahr++;
      vormonat = mon; tag = `${jahr}-${String(mon).padStart(2, '0')}-${m[2].padStart(2, '0')}`; zeit = ''; continue;
    }
    if (!tag || !(m = /^\s+(?:(\d{1,2}[:.]\d\d)\s+)?(\S.*?)\s{2,}v\s{2,}(\S.*?)\s*$/.exec(z))) { if ((m = /^\s+(\d{1,2}[:.]\d\d)\s/.exec(z))) zeit = m[1]; continue; }
    if (m[1]) zeit = m[1];
    const t = zeit ? ortszeit(tag, zeit.replace('.', ':'), zone) : null;
    aus.push({ tag, min: t, art: 'Fußball', titel: `${m[2]} – ${m[3]}`, unter: `${liga}${runde ? `, ${runde}` : ''}` });
  }
  return aus;
}
async function fussball(hole, heute) {
  const s = saison(heute), aus = []; let ok = 0;
  try { aus.push(...footballTxt(await hole(`${ROH}openfootball/austria/master/${s}/1-bundesliga.txt`), 'Bundesliga (Österreich)', 'Europe/Vienna')); ok++; } catch { /* fehlt */ }
  for (const [d, name, zone] of LIGEN) try { const l = spielplan(JSON.parse(await hole(`${ROH}openfootball/football.json/master/${s}/${d}.json`)), name, zone); aus.push(...l); ok++; } catch { /* Liga fehlt noch */ }
  if (ok < 4) throw new Error(`nur ${ok} Ligen geladen`);
  return aus;
}
// --- Motorsport ---------------------------------------------------------------------------------
const SERIEN = [['f1', 'Formel 1', 'Formel 1'], ['motogp', 'MotoGP', 'Motorrad'], ['f2', 'Formel 2', 'Motorsport'], ['f3', 'Formel 3', 'Motorsport'], ['fe', 'Formel E', 'Motorsport'], ['f1-academy', 'F1 Academy', 'Motorsport'], ['indycar', 'IndyCar', 'Motorsport']];
const EINHEIT = { gp: 'Rennen', race: 'Rennen', sprint: 'Sprint', qualifying: 'Qualifying', sprintqualifying: 'Sprint-Qualifying', feature: 'Hauptrennen', practice: 'Training', fp: 'Training', warmup: 'Warm-up' };
export function rennen(json, serie, art) {
  const aus = [];
  for (const r of json.races || []) {
    if (r.canceled || r.cancelled) continue;
    for (const [k, w] of Object.entries(r.sessions || {})) {
      const t = Math.round(Date.parse(w) / 6e4), m = /^([a-z]+?)(\d*)$/i.exec(k), n = EINHEIT[m?.[1].toLowerCase()];
      if (!t || !n) continue;
      const ort = String(r.location || r.name), offen = r.tbc === true;
      aus.push({ tag: tagVon(t), min: offen ? null : t, art, titel: `${serie}: ${m[2] ? m[2] + '. ' : ''}${n}`, unter: ort === r.name ? ort : /^Formel \d$/.test(serie) ? `${ort}, ${r.name.replace(/ Grand Prix$/, '')} Grand Prix` : `${ort} (${r.name})` });
    }
  }
  return aus;
}
async function motorsport(hole, heute) {
  const aus = [], j = +heute.slice(0, 4); let ok = 0;
  for (const [d, name, art] of SERIEN) for (const y of [j, j + 1]) try { aus.push(...rennen(JSON.parse(await hole(`${ROH}sportstimes/f1/main/_db/${d}/${y}.json`)), name, art)); ok++; } catch { /* Kalender noch nicht da */ }
  if (ok < 3) throw new Error(`nur ${ok} Kalender geladen`);
  return aus;
}
// --- US-Ligen ------------------------------------------------------------------------------------
const US = { NFL: 'American Football', UFL: 'American Football', NBA: 'Basketball', WNBA: 'Basketball', NHL: 'Eishockey', MLB: 'Baseball & Softball', MLS: 'Fußball', MMA: 'Kampfsport' };
export function usSpiele(xml) {
  const aus = new Map();
  for (const p of X.sendungen(xml, (c) => US[c.split(/[-.]/)[0]])) {
    const l = p.ch.split(/[-.]/)[0], t = p.titel;
    if (l !== 'MMA' ? !/^\S.* at \S/.test(t) : !/^UFC /.test(t)) continue;
    if (/^next (game|match)|possible (overtime|extra|shoot)|future events|not found/i.test(t)) continue;
    const [gast, heim] = t.split(' at ');
    aus.set(p.start + t, { tag: tagVon(p.start), min: p.start, art: US[l], titel: l === 'MMA' ? t : `${heim} – ${gast}`, unter: l === 'MMA' ? 'UFC' : l });
  }
  // Mitternacht US-Ortszeit ist in dieser Quelle der Platzhalter für „Uhrzeit offen“.
  return [...aus.values()].map((e) => (new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(e.min * 6e4) === '00:00' ? { ...e, min: null, tag: tagVon(e.min + 720) } : e));
}
// ------------------------------------------------------------------------------------------------
export const QUELLEN = {
  fussball: { name: 'openfootball', url: 'https://github.com/openfootball', lizenz: 'CC0', alter: 5, hole: fussball },
  motorsport: { name: 'sportstimes', url: 'https://github.com/sportstimes/f1', lizenz: 'MIT', alter: 5, hole: motorsport },
  us: { name: 'epgshare01', url: 'https://epgshare01.online', lizenz: '', alter: 5, hole: async (hole) => usSpiele(X.entpacke((await hole('https://epgshare01.online/epgshare01/epg_ripper_US_SPORTS1.xml.gz', { roh: true })).daten)) },
  wikipedia: { name: 'Wikipedia', url: 'https://en.wikipedia.org', lizenz: 'CC BY-SA 4.0', alter: 20, hole: wikipedia },
};
/** Holt alle Terminquellen. Eine Quelle, die ausfällt, behält ihren letzten Stand. */
export async function holeTermine({ hole, liesStand, schreibStand, jetztMs, log, fehler }) {
  const heute = tagVon(Math.floor(jetztMs / 6e4)), quellen = [], plan = [];
  for (const [id, q] of Object.entries(QUELLEN)) {
    let s = liesStand('termine-' + id);
    if (!s || jetztMs - Date.parse(s.stand) > q.alter * 36e5) try {
      const l = (await q.hole(hole, heute, log)).filter((e) => (e.bis || e.tag) >= heute && e.tag <= tagPlus(heute, TAGE));
      // Bricht der Umfang plötzlich ein, stimmt etwas mit der Quelle nicht.
      if (s && l.length < s.plan.filter((e) => (e.bis || e.tag) >= heute).length * 0.4) throw new Error(`nur noch ${l.length} Termine`);
      s = { stand: new Date(jetztMs).toISOString(), plan: l }; schreibStand('termine-' + id, s);
      log(`Termine ${q.name}: ${l.length}`);
    } catch (e) { fehler.push(`Termine ${q.name}: ${e.message}`); log(`FEHLER Termine ${q.name}: ${e.message}. ${s ? 'Der letzte gute Stand bleibt.' : ''}`); }
    if (!s) continue;
    const n = quellen.push({ name: q.name, url: q.url, lizenz: q.lizenz, stand: s.stand }) - 1;
    for (const e of s.plan) if ((e.bis || e.tag) >= heute) plan.push({ ...e, q: n });
  }
  // Kennt sportstimes eine Rennserie in einem Jahr schon mit Uhrzeiten, fallen die Tagesangaben von Wikipedia weg.
  const genau = new Set(plan.filter((e) => e.min && / Rennen$|Hauptrennen$/.test(e.titel)).map((e) => e.titel.split(':')[0] + e.tag.slice(0, 4)));
  return { quellen, plan: plan.filter((e) => !(e.reihe && genau.has(e.reihe + e.tag.slice(0, 4)))) };
}
