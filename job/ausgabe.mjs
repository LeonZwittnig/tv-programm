// Schreibt die kleinen Dateien für die App. Jede Datei ist für sich lesbar (Sender stehen mit Schlüssel darin).
//   index.json                 Länder, Tage, Sender, Stand, Prüfsumme jeder Datei
//   prog/AT/2026-12-27.json    { "AT:orf1": [[Start, Dauer, Titel, Untertitel, live], …] }
//   text/AT/2026-12-27.json    { "AT:orf1": [[Start, Beschreibung], …] }
//   suche/AT.json              Titel und Ausstrahlungen der Sender mit Heimatland AT
//   highlights/AT/2026-12-27.json  mögliche Highlights des Tages, Aufbau in highlights.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { tagVon, tagPlus } from '../app/js/zeit.js';
import { LAENDER, sortiere } from './sender.mjs';
import { sportart, istLive } from './sport.mjs';
import { macheHighlights, titelArten } from './highlights.mjs';

const kuerze = (s, n) => (s.length > n ? s.slice(0, s.lastIndexOf(' ', n - 1) > n / 2 ? s.lastIndexOf(' ', n - 1) : n - 1) + '…' : s);

/** Bereinigt die Liste eines Senders: sortiert, ohne Doppelte, ohne Überschneidungen. */
export function ordne(liste) {
  const l = [...liste].sort((a, b) => a.start - b.start || b.ende - a.ende), aus = [];
  for (const s of l) {
    const v = aus.at(-1);
    if (v && s.start === v.start) continue;
    if (v && s.start < v.ende) v.ende = s.start;
    aus.push({ ...s });
  }
  return aus.filter((s) => s.ende > s.start);
}

/** daten: { sender: Map k->{k,name,home}, listen: {AT:[k]}, plan: Map k->Sendungen, stand: {AT: iso}, blue: iso|null } */
export function schreibe(ziel, daten, jetztMin) {
  fs.rmSync(ziel, { recursive: true, force: true });
  const summen = {};
  const schreib = (datei, obj) => {
    const p = path.join(ziel, datei), t = JSON.stringify(obj);
    fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t);
    summen[datei] = crypto.createHash('sha1').update(t).digest('hex').slice(0, 8);
  };
  const alt = tagPlus(tagVon(jetztMin), -1);
  const index = { version: 1, erstellt: new Date(jetztMin * 60000).toISOString(), blue: daten.blue || null, doble: daten.doble || null, laender: {}, sender: {} };
  const da = new Set(), alle = [...daten.sender.values()].filter((s) => daten.plan.get(s.k)?.length);
  for (const s of alle) { da.add(s.k); index.sender[s.k] = [s.name, s.home]; }

  const tagInhalt = new Map(); // k -> Map tag -> Sendungen
  for (const s of alle) {
    const m = new Map();
    for (const p of daten.plan.get(s.k)) { const t = tagVon(p.start); if (t < alt) continue; if (!m.has(t)) m.set(t, []); m.get(t).push(p); }
    tagInhalt.set(s.k, m);
  }
  const bekannt = titelArten(alle, daten.plan); let highlights = 0;
  for (const land of Object.keys(LAENDER)) {
    const liste = sortiere(land, (daten.listen[land] || []).filter((k) => da.has(k)).map((k) => daten.sender.get(k)));
    if (!liste.length) continue;
    const tage = [...new Set(liste.flatMap((s) => [...tagInhalt.get(s.k).keys()]))].sort();
    const gut = [];
    for (const t of tage) {
      const prog = {}, text = {};
      for (const s of liste) {
        const l = tagInhalt.get(s.k).get(t);
        if (!l) continue;
        const live = (p) => (sportart(p, s.name, s.home) && istLive(p, s.home) ? 1 : 0);
        prog[s.k] = l.map((p) => { const z = [p.start, p.ende - p.start, kuerze(p.titel, 140)], u = kuerze(p.unter || '', 140), lv = live(p); if (u || lv) z.push(u); if (lv) z.push(1); return z; });
        const tx = l.filter((p) => p.text).map((p) => [p.start, kuerze(p.text, 600)]);
        if (tx.length) text[s.k] = tx;
      }
      schreib(`prog/${land}/${t}.json`, prog); schreib(`text/${land}/${t}.json`, text); gut.push(t);
    }
    index.laender[land] = { name: LAENDER[land].name, stand: daten.stand[land], tage: gut, sender: liste.map((s) => s.k) };
    for (const [t, h] of macheHighlights(land, liste, daten.plan, bekannt)) if (gut.includes(t)) { schreib(`highlights/${land}/${t}.json`, h); highlights += h.plan.length; }
  }
  // Suche: jeder Sender genau einmal, unter seinem Heimatland.
  for (const land of Object.keys(LAENDER)) {
    const titel = [], tn = new Map(), unter = [''], un = new Map([['', 0]]), aus = [];
    for (const s of alle) {
      if (s.home !== land) continue;
      const flach = []; let vor = 0;
      for (const p of daten.plan.get(s.k)) {
        if (p.ende <= jetztMin - 60) continue;
        const t = kuerze(p.titel, 140), u = kuerze(p.unter || '', 100);
        if (!tn.has(t)) { tn.set(t, titel.length); titel.push(t); }
        if (!un.has(u)) { un.set(u, unter.length); unter.push(u); }
        flach.push(p.start - vor, p.ende - p.start, tn.get(t), un.get(u)); vor = p.start;
      }
      if (flach.length) aus.push([s.k, flach]);
    }
    schreib(`suche/${land}.json`, { titel, unter, plan: aus });
  }
  index.dateien = summen;
  fs.writeFileSync(path.join(ziel, 'index.json'), JSON.stringify(index));
  return { index, highlights };
}
