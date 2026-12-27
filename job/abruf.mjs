// Holt die Programmdaten, prüft sie und schreibt sie nach dist/daten.
// Jede Quelle hat einen eigenen gespeicherten Stand in zustand/. Schlägt ein Abruf fehl, gilt der letzte gute Stand weiter.
//   node job/abruf.mjs [--lokal ORDNER]   liest epg-Dateien aus ORDNER statt aus dem Netz
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { LAENDER, PFLICHT, senderAus, inListe, zoneFalsch } from './sender.mjs';
import * as X from './xmltv.mjs';
import * as blue from './blue.mjs';
import * as doble from './doble.mjs';
import { holeTermine } from './termine.mjs';
import { ordne, schreibe } from './ausgabe.mjs';

// blueAktiv: Der Nutzer hat blue TV am 27.12.2026 wegen der AGB für die öffentliche Seite abgeschaltet.
export const EINSTELLUNG = { blueAktiv: false, blueTage: 13, maxMB: 60 };
const EPG = 'https://epgshare01.online/epgshare01/epg_ripper_';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Lädt eine Adresse mit mehreren Versuchen. Bittet der Server um Geduld (HTTP 429), wartet der Abruf so lange, höchstens zwei Minuten. */
export async function lade(url, { versuche = 3, roh = false, fetchFn = fetch, pause = 3000 } = {}) {
  let letzter, geduld = 0;
  for (let i = 0; i < versuche; i++) {
    if (i) await warte(Math.max(pause * i, geduld)); geduld = 0;
    try {
      const r = await fetchFn(url, { signal: AbortSignal.timeout(90000), headers: { 'user-agent': 'Mozilla/5.0 (kompatibel; privater Programm-Abruf)' } });
      if (r.status === 404) { versuche = 0; throw new Error('HTTP 404'); }
      if (r.status === 429 || r.status === 503) geduld = Math.min(120, +r.headers.get('retry-after') || 0) * 1000;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (!roh) return await r.text();
      return { daten: Buffer.from(await r.arrayBuffer()), datum: r.headers.get('last-modified') };
    } catch (e) { letzter = e; }
  }
  throw new Error(`${new URL(url).host}: ${letzter.message}`);
}

/** Wertet eine Länderdatei aus. Wirft einen Fehler, wenn sie unvollständig aussieht. */
export function werteAus(land, xml, jetztMin) {
  const ids = new Map(), sender = {}, plan = {};
  let anzahl = 0;
  for (const c of X.sender(xml)) { anzahl++; const s = senderAus(land, c.id, c.name); if (s) ids.set(c.id, s); }
  const je = {};
  for (const p of X.sendungen(xml, (c) => ids.has(c), (c, zone) => zoneFalsch(land, c, zone))) (je[p.ch] ||= []).push({ start: p.start, ende: p.ende, titel: p.titel, unter: p.unter === p.titel ? '' : p.unter, text: p.text, kat: p.kat, alt: p.alt });
  const guete = (l) => l.filter((s) => s.ende > jetztMin).length * 2 + l.filter((s) => s.text).length;
  for (const [id, s] of ids) {
    if (!je[id]) continue;
    const l = ordne(je[id]);
    if (!l.some((p) => p.ende > jetztMin)) continue;
    if (!plan[s.k] || guete(l) > guete(plan[s.k])) { plan[s.k] = l; sender[s.k] = s; }
  }
  const mit = Object.keys(plan).length;
  if (mit < Math.max(5, Math.min(anzahl * 0.1, 40))) throw new Error(`${land}: nur ${mit} Sender mit aktuellen Daten`);
  if (land === 'AT') { const f = PFLICHT.filter((k) => !plan[k]); if (f.length) throw new Error(`AT: Pflichtsender fehlen: ${f.join(', ')}`); }
  return { sender, plan };
}

export const dateiname = (u) => (u.length > 200 ? 'wikipedia' + (u.includes('continue') ? '2' : '') : u.replace(/^https:\/\//, '').replace(/[^\w.-]+/g, '_'));
const lies = (f) => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); } catch { return null; } };
const schreib = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.neu', zlib.gzipSync(JSON.stringify(o))); fs.renameSync(f + '.neu', f); };

/** Führt alle gespeicherten Stände zusammen. */
export function fuehreZusammen(staende, blauStand, jetztMin, log = () => {}, dobleStand = null) {
  const sender = new Map(), plan = new Map(), listen = {}, stand = {};
  // Zuerst das Heimatland: Dessen Daten und Name gelten für den Sender. Österreich gewinnt gegen Deutschland.
  const reihe = Object.keys(LAENDER).filter((l) => staende[l]);
  for (const durchgang of ['heimat', 'gast']) for (const land of reihe) {
    stand[land] = staende[land].stand; listen[land] ||= [];
    for (const [k, s] of Object.entries(staende[land].sender)) {
      if ((s.home === land) !== (durchgang === 'heimat')) continue;
      const l = staende[land].plan[k];
      if (!l.some((p) => p.ende > jetztMin)) continue;
      const da = plan.get(k);
      if (!da) { plan.set(k, l); sender.set(k, s); }
    }
  }
  for (const land of reihe) for (const quelle of reihe) for (const [k, s] of Object.entries(staende[quelle].sender)) {
    if (inListe(land, quelle, s.home, k) && plan.has(k) && !listen[land].includes(k)) listen[land].push(k);
  }
  let ok = 0, schlecht = [];
  for (const [k, l] of Object.entries(blauStand?.plan || {})) {
    const a = plan.get(k); if (!a) continue;
    const g = blue.gleichheit(a, l);
    if (g !== null && g < 0.4) { schlecht.push(`${k} ${Math.round(g * 100)}%`); continue; }
    if (g === null && l[0].start > a.at(-1).ende + 180) continue; // zu großes Loch, nicht prüfbar
    const n = blue.anhaengen(a, l); if (n.length > a.length) { plan.set(k, n); ok++; }
  }
  if (blauStand) log(`blue: ${ok} Sender verlängert, ${schlecht.length} abgelehnt${schlecht.length ? ': ' + schlecht.join(', ') : ''}`);
  const zahl = { gleich: 0, tag: 0, fremd: 0 };
  for (const [k, l] of Object.entries(dobleStand?.plan || {})) {
    const a = plan.get(k), v = a && l.length ? doble.vereine(a, l, k.startsWith('ES:')) : null;
    if (v) plan.set(k, v.plan); zahl[v?.art || 'fremd']++;
  }
  if (dobleStand) log(`dobleM: ${zahl.gleich} Sender verlängert, ${zahl.tag} um einen Tag berichtigt, ${zahl.fremd} passen nicht`);
  return { sender, plan, listen, stand, doble: dobleStand?.stand || null, blue: ok ? blauStand.stand : null };
}

export async function lauf({ wurzel, lokal, log = console.log, jetztMs = Date.now(), hole = lade, blueAktiv = EINSTELLUNG.blueAktiv }) {
  const jetztMin = Math.floor(jetztMs / 60000), z = (n) => path.join(wurzel, 'zustand', n + '.json.gz');
  const staende = {}, fehler = [];
  // Mit --lokal kommen auch die weiteren Quellen aus dem Ordner. Dateiname = Adresse ohne Sonderzeichen.
  const weitere = lokal ? async (u, o) => { const d = fs.readFileSync(path.join(lokal, 'weitere', dateiname(u))); return o?.roh ? { daten: d, datum: null } : d.toString('utf8'); } : hole;
  // Drei Downloads gleichzeitig. Die Auswertung läuft nacheinander, damit der Speicher reicht.
  const reihe = Object.entries(LAENDER), geladen = {};
  const laden = async (l) => (lokal ? { daten: fs.readFileSync(path.join(lokal, l.datei + '.xml.gz')) } : hole(`${EPG}${l.datei}.xml.gz`, { roh: true }));
  const warten = [...reihe];
  const lader = async () => { for (let e; (e = warten.shift());) geladen[e[0]] = await laden(e[1]).catch((f) => ({ f })); };
  await Promise.all([lader(), lader(), lader()]);
  for (const [land] of reihe) {
    try {
      const { daten, datum, f } = geladen[land]; delete geladen[land];
      if (f) throw f;
      if (daten.length > EINSTELLUNG.maxMB * 1e6) throw new Error(`${land}: Datei zu groß`);
      const xml = X.entpacke(daten);
      const e = werteAus(land, xml, jetztMin);
      // Stand = Zeit unseres Abrufs. Ist die Datei der Quelle selbst älter als 30 Stunden, gilt deren Datum.
      const quelle = datum ? Date.parse(datum) : jetztMs;
      staende[land] = { stand: new Date(jetztMs - quelle > 30 * 36e5 ? quelle : jetztMs).toISOString(), ...e };
      schreib(z(land), staende[land]);
      log(`${land}: ${Object.keys(e.plan).length} Sender, ${Object.values(e.plan).reduce((n, x) => n + x.length, 0)} Sendungen`);
    } catch (e) {
      fehler.push(`${land}: ${e.message}`); log(`FEHLER ${land}: ${e.message}. Der letzte gute Stand bleibt.`);
      const alt = lies(z(land)); if (alt) staende[land] = alt;
    }
  }
  if (!Object.keys(staende).length) throw new Error('Keine Daten: Abruf fehlgeschlagen und kein alter Stand vorhanden.');
  let blau = null;
  if (blueAktiv) {
    try {
      const vorhanden = new Set(Object.values(staende).flatMap((s) => Object.keys(s.plan)));
      blau = { stand: new Date(jetztMs).toISOString(), plan: await blue.abrufen((u) => hole(u), vorhanden, jetztMs, EINSTELLUNG.blueTage, log) };
      schreib(z('blue'), blau);
    } catch (e) { fehler.push(e.message); log(`FEHLER ${e.message}. Der letzte gute Stand bleibt.`); blau = lies(z('blue')); }
  }
  let dob = null;
  try {
    const { daten } = await weitere(doble.ADRESSE, { roh: true });
    const vorhanden = new Set(Object.values(staende).flatMap((s) => Object.keys(s.plan)));
    dob = { stand: new Date(jetztMs).toISOString(), plan: doble.lesen(X.entpacke(daten), vorhanden, staende.ES?.plan) };
    schreib(z('doble'), dob);
  } catch (e) { fehler.push(`dobleM: ${e.message}`); log(`FEHLER dobleM: ${e.message}. Der letzte gute Stand bleibt.`); dob = lies(z('doble')); }
  const termine = await holeTermine({ hole: weitere, liesStand: (n) => lies(z(n)), schreibStand: (n, o) => schreib(z(n), o), jetztMs, log, fehler });
  const erg = schreibe(path.join(wurzel, 'dist', 'daten'), { ...fuehreZusammen(staende, blau, jetztMin, log, dob), termine }, jetztMin);
  log(`Fertig: ${Object.keys(erg.index.sender).length} Sender, ${erg.sport} Sportsendungen, davon ${erg.live} live, ${erg.termine} Termine.`);
  return { ...erg, fehler };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--lokal');
  const { fehler } = await lauf({ wurzel: path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), lokal: i > 0 ? process.argv[i + 1] : null });
  // Teilausfälle melden, aber die Daten trotzdem veröffentlichen.
  for (const f of fehler) console.log(`::warning::${f}`);
}
