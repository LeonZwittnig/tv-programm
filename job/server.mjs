// Lokaler Server für dist/:  node job/server.mjs [Port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png' };
/** aendere(pfad, text) kann Antworten für Prüfungen verändern. */
export function server(wurzel, aendere) {
  return http.createServer((q, a) => {
    let p = path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(wurzel, p);
    if (!f.startsWith(wurzel) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); return a.end('Nicht gefunden'); }
    a.writeHead(200, { 'content-type': TYP[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', 'content-encoding': 'gzip' });
    const neu = aendere?.(p, f);
    if (neu) return a.end(zlib.gzipSync(neu));
    fs.createReadStream(f).pipe(zlib.createGzip({ level: 1 })).pipe(a);
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +process.argv[2] || 8080;
  server(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')).listen(port, () => console.log(`http://localhost:${port}/`));
}
