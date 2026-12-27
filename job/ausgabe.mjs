// Schreibt die kleinen Dateien für die App. Jede Datei ist für sich lesbar (Sender stehen mit Schlüssel darin).
//   index.json                 Länder, Tage, Sender, Stand, Prüfsumme jeder Datei
//   prog/AT/2026-12-27.json    { "AT:orf1": [[Start, Dauer, Titel, Untertitel, live], …] }
//   text/AT/2026-12-27.json    { "AT:orf1": [[Start, Beschreibung], …] }
//   suche/AT.json              Titel und Ausstrahlungen der Sender mit Heimatland AT
//   sport.json                 Sportsendungen aller Länder
//   termine.json               Sporttermine der nächsten Monate, ohne Sender
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { tagVon, tagPlus } from '../app/js/zeit.js';
import { LAENDER, sortiere } from './sender.mjs';
import { sportart, istLive, SPORTARTEN } from './sport.mjs';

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
  const alleTage = new Set();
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
      schreib(`prog/${land}/${t}.json`, prog); schreib(`text/${land}/${t}.json`, text); gut.push(t); alleTage.add(t);
    }
    index.laender[land] = { name: LAENDER[land].name, stand: daten.stand[land], tage: gut, sender: liste.map((s) => s.k) };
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
  // Sport: alle Sender aller Länder.
  const arten = [...SPORTARTEN.map(([n]) => n), 'Weiterer Sport'], sport = [], sender = [], abdeckung = {};
  for (const s of alle) {
    for (const t of tagInhalt.get(s.k).keys()) abdeckung[t] = (abdeckung[t] || 0) + 1;
    let n = -1;
    for (const p of daten.plan.get(s.k)) {
      if (tagVon(p.start) < alt) continue;
      const a = sportart(p, s.name, s.home);
      if (!a) continue;
      if (n < 0) n = sender.push(s.k) - 1;
      sport.push([p.start, p.ende - p.start, n, arten.indexOf(a), istLive(p, s.home) ? 1 : 0, kuerze(p.titel, 140), kuerze(p.unter || p.text || '', 120)]);
    }
  }
  sport.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  schreib('sport.json', { arten, sender, tage: [...alleTage].sort(), abdeckung, plan: sport });
  // Termine: [Beginn oder null, Tag, letzter Tag oder 0, Sportart, Titel, Zusatz, Nummer der Quelle in index.termine]
  const t = daten.termine || { quellen: [], plan: [] }, tArten = [], nr = (a) => (tArten.includes(a) ? tArten.indexOf(a) : tArten.push(a) - 1);
  const plan = t.plan.map((e) => [e.min ?? null, e.tag, e.bis || 0, nr(e.art), kuerze(e.titel, 140), kuerze(e.unter || '', 120), e.q]);
  plan.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (a[0] ?? Infinity) - (b[0] ?? Infinity) || 0));
  schreib('termine.json', { arten: tArten, plan });
  index.termine = t.quellen.map((q) => [q.name, q.url, q.lizenz, q.stand]);
  index.dateien = summen;
  fs.writeFileSync(path.join(ziel, 'index.json'), JSON.stringify(index));
  return { index, termine: plan.length, sport: sport.length, live: sport.filter((s) => s[4]).length };
}
