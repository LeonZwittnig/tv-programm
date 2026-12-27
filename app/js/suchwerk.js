// Arbeitet im Hintergrund (Worker): lädt die Suchdaten aller Länder und sucht darin.
import { zustand, lade } from './daten.js';
import { Suchindex } from './text.js';
let index = null, paare = [], fehlt = [], dauer = 0, stand = null;

async function baue(neu) {
  zustand.index = neu; index = null; paare = []; fehlt = []; stand = null; const texte = [], nr = new Map(), id = ++dauer;
  const laender = Object.keys(neu.laender); let n = 0;
  await Promise.all(laender.map(async (l) => {
    try {
      const { inhalt: d, stand: s } = await lade(`suche/${l}.json`);
      if (id !== dauer) return;
      if (s && (!stand || s < stand)) stand = s;
      for (const [k, p] of d.plan) {
        let start = 0;
        for (let i = 0; i < p.length; i += 4) {
          start += p[i]; const t = d.titel[p[i + 2]], u = d.unter[p[i + 3]], z = `${t}\n${u}`;
          let x = nr.get(z); if (x === undefined) { x = texte.push(z) - 1; nr.set(z, x); paare.push([]); }
          paare[x].push([start, p[i + 1], k]);
        }
      }
    } catch { fehlt.push(l); }
    if (id === dauer) postMessage({ art: 'fortschritt', n: ++n, von: laender.length });
  }));
  if (id !== dauer) return;
  index = new Suchindex(texte); index.texte = texte;
  postMessage({ art: 'bereit', fehlt, stand, leer: !texte.length });
}
function suche({ frage, nr, ab, menge, ohne = [] }) {
  const r = index.suche(frage), jetzt = Date.now() / 60000, weg = new Set(ohne); let versteckt = 0;
  const sammle = (s) => { const aus = []; for (const x of s) { const [t, u] = index.texte[x].split('\n'); for (const [a, d, k] of paare[x]) if (a + d > jetzt) { if (weg.has(k)) versteckt++; else aus.push([a, d, k, t, u]); } } return aus.sort((p, q) => p[0] - q[0] || (p[2] < q[2] ? -1 : 1)); };
  const g = sammle(r.genau), zahl = versteckt, v = sammle(r.aehnlich);
  postMessage({ art: 'treffer', nr, genau: g.slice(0, menge), genauZahl: g.length, aehnlich: v.slice(0, menge), aehnlichZahl: v.length, versteckt: zahl, ab });
}
onmessage = ({ data }) => { if (data.art === 'daten') baue(data.index); else if (index) suche(data); };
