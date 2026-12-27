// Baut die App nach dist/: kopiert app/, fügt die Livestream-Dateien zusammen und trägt die Fassung in sw.js ein.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const WERTE = ['gratis', 'konto', 'bezahlt', 'unbekannt'];
/** Liest config/livestream/<LAND>/<sender>.json. Ohne Quelle und Prüfdatum gilt „unbekannt“. */
export function livestreams(ordner) {
  const aus = {};
  if (!fs.existsSync(ordner)) return aus;
  for (const land of fs.readdirSync(ordner).sort()) for (const f of fs.readdirSync(path.join(ordner, land)).sort()) {
    const e = JSON.parse(fs.readFileSync(path.join(ordner, land, f), 'utf8')), k = `${land}:${f.replace(/\.json$/, '')}`;
    if (!WERTE.includes(e.wert)) throw new Error(`${k}: unbekannter Wert ${e.wert}`);
    const geprueft = /^https:\/\//.test(e.quelle || '') && /^\d{4}-\d\d-\d\d$/.test(e.geprueft || '');
    aus[k] = { wert: geprueft ? e.wert : 'unbekannt', ...(geprueft && e.hinweis ? { hinweis: e.hinweis } : {}) };
  }
  return aus;
}
/** Liest config/bezahlsender/<LAND>.json. Jedes Paket braucht Quelle und Prüfdatum. */
export function bezahlsender(ordner) {
  const aus = {};
  for (const f of fs.readdirSync(ordner).sort()) {
    const land = f.replace(/\.json$/, ''), l = JSON.parse(fs.readFileSync(path.join(ordner, f), 'utf8'));
    for (const p of l) if (!/^[a-z0-9]+$/.test(p.id) || !p.name || !p.sender?.length || !p.sender.every((m) => /^[a-z0-9*]+$/.test(m) && /[a-z0-9]{2}/.test(m)) || !/^https:\/\//.test(p.quelle || '') || !/^\d{4}-\d\d-\d\d$/.test(p.geprueft || '')) throw new Error(`Bezahlsender ${land}/${p.id}: Angaben fehlen oder sind falsch`);
    if (new Set(l.map((p) => p.id)).size !== l.length) throw new Error(`Bezahlsender ${land}: Paket doppelt`);
    aus[land] = l.map((p) => [p.id, p.name, p.sender]);
  }
  return aus;
}
export function baue(wurzel) {
  const von = path.join(wurzel, 'app'), nach = path.join(wurzel, 'dist');
  fs.mkdirSync(nach, { recursive: true });
  for (const n of fs.readdirSync(nach)) if (n !== 'daten') fs.rmSync(path.join(nach, n), { recursive: true });
  fs.cpSync(von, nach, { recursive: true });
  fs.writeFileSync(path.join(nach, 'livestream.json'), JSON.stringify(livestreams(path.join(wurzel, 'config', 'livestream'))));
  fs.writeFileSync(path.join(nach, 'bezahlsender.json'), JSON.stringify(bezahlsender(path.join(wurzel, 'config', 'bezahlsender'))));
  fs.writeFileSync(path.join(nach, '.nojekyll'), '');
  const dateien = fs.readdirSync(nach, { recursive: true }).map((f) => f.split(path.sep).join('/')).filter((f) => !f.startsWith('daten') && f !== 'sw.js' && f !== '.nojekyll' && fs.statSync(path.join(nach, f)).isFile()).sort();
  const h = crypto.createHash('sha1');
  for (const f of [...dateien, 'sw.js']) h.update(f).update(fs.readFileSync(path.join(nach, f)));
  const sw = path.join(nach, 'sw.js'), fassung = h.digest('hex').slice(0, 10);
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__FASSUNG__', fassung).replace('__DATEIEN__', JSON.stringify(['./', ...dateien.filter((f) => f !== 'index.html')])));
  return { fassung, dateien };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const r = baue(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); console.log(`Gebaut: Fassung ${r.fassung}, ${r.dateien.length} Dateien`); }
