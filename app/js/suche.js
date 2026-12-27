// Reiter Suche: immer alle Länder, laufende und kommende Ausstrahlungen nach Zeit.
import { zustand } from './daten.js';
import { hat } from './bezahl.js';
import { $, el, zeigeSendung, senderName, landName, heimat, ladeLivestream, streamWert } from './ui.js';
import { uhrzeit, tagVon, tagKnapp, jetzt, standText } from './zeit.js';

let werk = null, fuer = null, bereit = false, info = null, nr = 0, menge = 100, uhr, streams = {}, eingabe, ergebnis, status;
export function starte() {
  eingabe = el('input', { type: 'search', id: 'suchfeld', placeholder: 'Sendung suchen, z. B. Formel 1', 'aria-label': 'Sendung suchen', autocomplete: 'off', enterKeyHint: 'search', spellcheck: false, oninput: () => { menge = 100; clearTimeout(uhr); uhr = setTimeout(frage, 160); } });
  eingabe.setAttribute('autocorrect', 'off');
  ergebnis = el('div.ergebnis'); status = el('p.leise.status', { role: 'status' });
  $('#suche .suchkopf').append(el('form', { onsubmit: (e) => { e.preventDefault(); clearTimeout(uhr); eingabe.blur(); frage(); } }, eingabe));
  $('#suche .rolle').append(status, ergebnis);
}
export async function zeichne() {
  if (!zustand.index) { status.textContent = 'Keine Daten.'; return; }
  if (fuer === zustand.index) { if (bereit) frage(); return; }
  fuer = zustand.index; bereit = false; status.textContent = 'Lädt alle Länder …';
  streams = await ladeLivestream();
  if (!werk) {
    werk = new Worker(new URL('./suchwerk.js', import.meta.url), { type: 'module' });
    werk.onerror = () => { status.textContent = 'Die Suche startet auf diesem Gerät nicht.'; };
    werk.onmessage = ({ data }) => {
      if (data.art === 'fortschritt') { if (!bereit) status.textContent = `Lädt ${data.n} von ${data.von} Ländern …`; }
      else if (data.art === 'bereit') { bereit = true; info = data; frage(); } else if (data.nr === nr) male(data);
    };
  }
  werk.postMessage({ art: 'daten', index: zustand.index });
}
/** Nach dem Wechsel der Daten nur neu laden, wenn die Suche schon benutzt wurde. */
export const benutzt = () => !!werk;
const lage = () => {
  const s = info?.stand || Object.values(zustand.index.laender).map((l) => l.stand).sort()[0], f = info?.fehlt || [];
  return `${f.length ? `Nicht durchsucht (keine Daten geladen): ${f.map(landName).join(', ')}. ` : ''}Stand ${standText(s)}.`;
};
function frage() {
  if (!bereit) return;
  const q = eingabe.value.trim();
  if (q.length < 2) { nr++; ergebnis.replaceChildren(el('p.leer', { textContent: 'Gib einen Titel ein. Die Suche zeigt dir, in welchem Land die Sendung läuft.' })); status.textContent = lage(); return; }
  werk.postMessage({ frage: q, nr: ++nr, menge, ohne: Object.keys(zustand.index.sender).filter((k) => !hat(k)) });
}
function male(d) {
  const nun = jetzt(), heute = tagVon(nun);
  const zeile = ([a, dauer, k, t, u]) => el('button.treffer' + (a <= nun ? '.laeuft' : ''), { type: 'button', onclick: () => zeigeSendung(k, a, dauer, t, u) },
    el('span.titel', {}, el('b', { textContent: t }), u ? el('i', { textContent: u }) : null),
    el('span.land', { textContent: landName(heimat(k)) }), el('span.sendername', { textContent: senderName(k) }),
    el('span.wann', { textContent: `${tagVon(a) === heute ? 'Heute' : tagKnapp(tagVon(a))} ${uhrzeit(a)}${a <= nun ? ' · läuft' : ''}` }),
    el('span.neben', { textContent: `Sprache: unbekannt · Livestream: ${streamWert(streams, k)}` }));
  const teil = (l, zahl) => [el('div.liste', {}, l.map(zeile)), zahl > l.length ? el('button.knopf', { type: 'button', textContent: `Mehr zeigen (${zahl - l.length})`, onclick: () => { menge += 200; frage(); } }) : null];
  ergebnis.replaceChildren(...[
    d.versteckt ? el('p.leise.versteckt', { textContent: `${d.versteckt} ${d.versteckt === 1 ? 'Ausstrahlung' : 'Ausstrahlungen'} auf Bezahlsendern ausgeblendet. In den Einstellungen wählst du, welche du hast.` }) : null,
    d.genauZahl ? teil(d.genau, d.genauZahl) : el('p.leer', { textContent: d.versteckt ? 'Kein Treffer auf deinen Sendern.' : d.aehnlichZahl ? 'Kein genauer Treffer.' : 'Keine laufende oder kommende Ausstrahlung gefunden.' }),
    d.aehnlichZahl ? [el('h3', { textContent: 'Ähnliche Titel' }), ...teil(d.aehnlich, d.aehnlichZahl)] : null,
  ].flat().filter(Boolean));
  status.textContent = `${d.genauZahl} ${d.genauZahl === 1 ? 'Ausstrahlung' : 'Ausstrahlungen'} in allen Ländern. ${lage()}`;
}
