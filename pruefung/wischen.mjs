// Misst, ob das Verschieben des Programms flüssig bleibt:  node pruefung/wischen.mjs chromium|webkit
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from '../job/server.mjs';
import * as treiber from './treiber.mjs';
const s = server(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')); await new Promise((r) => s.listen(0, r));
const b = await treiber[process.argv[2] || 'chromium'](`http://localhost:${s.address().port}/`), warte = (ms) => new Promise((r) => setTimeout(r, ms));
await warte(4000);
for (const [name, dx, dy] of [['waagrecht', 35, 0], ['senkrecht', 0, 35], ['schräg', 25, 25]]) {
  await b.js((dx, dy) => { const g = document.querySelector('#gitter'); g.scrollTop = 0; window.m = []; let v = performance.now(), n = 0; const t = (z) => { m.push(z - v); v = z; g.scrollLeft += dx; g.scrollTop += dy; if (++n < 200) requestAnimationFrame(t); else window.fertig = true; }; window.fertig = false; requestAnimationFrame(t); }, dx, dy);
  while (!await b.js(() => window.fertig)) await warte(200);
  const f = (await b.js(() => m.slice(2))).sort((x, y) => x - y);
  console.log(b.name, name, `Median ${f[f.length >> 1].toFixed(1)} ms, 95 % ${f[Math.floor(f.length * .95)].toFixed(1)} ms, max ${f.at(-1).toFixed(1)} ms`, `Sender: ${await b.js(() => Math.round(document.querySelector('.inhalt').offsetHeight / 64))}`);
}
await b.ende(); s.close(); process.exit(0);
