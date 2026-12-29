// Reiter Highlights: die wichtigsten Sendungen des gewählten Landes, heute und an den kommenden Tagen.
// Die Vorauswahl mit Punkten macht job/highlights.mjs. Hier zählt, was der Nutzer sehen kann und will.
import { zustand, lade } from './daten.js';
import { E } from './speicher.js';
import { sichtbar, hat, paketVon } from './bezahl.js';
import { $, el, zeichen, zeigeSendung, senderName, landName } from './ui.js';
import { uhrzeit, tagVon, tagName, tagKnapp, jetzt, standText } from './zeit.js';
import { norm } from './text.js';

const GRUPPEN = ['Filme', 'Krimis und Serien', 'Shows und Dokus', 'Live-Sport'], SPORT = 3, MENGE = 5, FAVORIT = 6;
// Gleiche Zeit, gleiche Sportart: Das ist hier derselbe Bewerb auf einem anderen Sender. Er erscheint nur einmal.
const EIN_RENNEN = new Set(['Ski Alpin', 'Skispringen', 'Nordische Kombination', 'Biathlon', 'Langlauf', 'Bob & Rodeln', 'Formel 1', 'Motorrad', 'Radsport', 'Snowboard & Freestyle']);
const alsObjekt = ([k, start, dauer, titel, unter, art, punkte, name, text, live, gross]) => ({ k, start, dauer, titel, unter, art, punkte, name, text, live, gross, ende: start + dauer });

/** Wählt aus: das Top-Highlight und je Art die ersten fünf (nach Zeit) und den Rest. Vorbei ist nur dabei, wenn Platz bleibt. */
export function waehle(plan, { sicht, favoriten = [], gekauft = () => false, m = 0 }) {
  const fav = new Set(favoriten), da = [], titel = new Set();
  const l = plan.map(alsObjekt).filter((e) => sicht.has(e.k) && (e.gross || fav.has(e.k) || (e.art === SPORT && gekauft(e.k))));
  for (const e of l) if (fav.has(e.k)) e.punkte += FAVORIT;
  l.sort((a, b) => b.punkte - a.punkte || a.start - b.start);
  for (const e of l) {
    const t = e.art === SPORT ? `${norm(e.titel)}|${norm(e.unter)}|${e.start}` : norm(e.titel);
    if (titel.has(t) || (e.art === SPORT && da.some((x) => x.name === e.name && (EIN_RENNEN.has(e.name) || (x.gross && e.gross)) && Math.min(x.ende, e.ende) - Math.max(x.start, e.start) > 30))) continue;
    titel.add(t); da.push(e);
  }
  const top = da.find((e) => e.ende > m && e.text) || da.find((e) => e.ende > m) || da[0] || null, zeit = (a, b) => a.start - b.start || b.punkte - a.punkte;
  const gruppen = GRUPPEN.map((name, art) => {
    const g = da.filter((e) => e.art === art && e !== top).sort((a, b) => (a.ende <= m) - (b.ende <= m) || b.punkte - a.punkte), je = new Map(), erste = [], rest = [];
    // Höchstens zwei Einträge je Sender, damit die Auswahl bunt bleibt.
    for (const e of g) { const n = je.get(e.k) || 0; if (erste.length < MENGE && n < 2) { erste.push(e); je.set(e.k, n + 1); } else rest.push(e); }
    return { name, erste: erste.sort(zeit), rest: rest.sort(zeit) };
  }).filter((g) => g.erste.length);
  return { top, gruppen };
}

let tag = null, offen = new Set(), lauf = 0;
/** Der Fernsehtag geht von 5 Uhr bis 5 Uhr, wie in job/highlights.mjs. */
const heute = () => tagVon(jetzt() - 300);
export const aufHeute = () => { tag = null; offen = new Set(); };
const tageVon = (l) => l.tage.filter((t) => t >= heute() && zustand.index.dateien[`highlights/${E.land}/${t}.json`]);
const kurzTag = (t) => (t === heute() ? 'Heute' : tagKnapp(t).replace(',', '').replace(/\d+\.$/, ''));

function phase(e, m) { e.classList.toggle('laeuft', e.von <= m && m < e.bis); e.classList.toggle('vorbei', e.bis <= m); return e; }
export function takt() { const m = jetzt(); for (const e of document.querySelectorAll('#highlights .eintrag')) phase(e, m); }

const oeffne = (e) => () => zeigeSendung(e.k, e.start, e.dauer, e.titel, e.unter, e.live);
const nachts = (e) => (tagVon(e.start) > tag ? `Nacht auf ${tagKnapp(tagVon(e.start)).slice(0, 2)}` : '');
function zeile(e) {
  const art = [e.live ? el('span.live', { textContent: 'Live' }) : null, [e.art === 0 ? `${e.dauer} Min.` : e.name, e.art === SPORT && !e.live ? 'ohne Live-Angabe' : '', nachts(e), e.unter].filter(Boolean).join(' · ')].filter(Boolean);
  const b = el('button.eintrag', { type: 'button', onclick: oeffne(e) }, el('time', { textContent: uhrzeit(e.start) }), el('span', {}, el('b', { textContent: e.titel }), el('i', {}, art.length > 1 ? [art[0], ' · ', art[1]] : art)), el('span.wo', { textContent: senderName(e.k) }));
  b.von = e.start; b.bis = e.ende; return phase(b, jetzt());
}
const topKarte = (e) => el('button.top', { type: 'button', onclick: oeffne(e) }, el('small', { textContent: 'Top des Tages' }), el('b', { textContent: e.titel }),
  el('span.wann', { textContent: [uhrzeit(e.start), nachts(e), senderName(e.k), e.live ? 'Live' : '', e.name, `${e.dauer} Min.`].filter(Boolean).join(' · ') }), e.text ? el('span.text', { textContent: e.text }) : null);
function gruppe({ name, erste, rest }) {
  const auf = offen.has(name), wand = el('section.gruppe', { 'aria-label': name }, el('h2', { textContent: name }), (auf ? [...erste, ...rest].sort((a, b) => a.start - b.start) : erste).map(zeile));
  if (rest.length) wand.append(el('button.knopf.mehr', { type: 'button', 'aria-expanded': String(auf), onclick: () => { if (!offen.delete(name)) offen.add(name); wand.replaceWith(gruppe({ name, erste, rest })); } }, auf ? 'Weniger' : `Mehr (${rest.length})`, zeichen('unten')));
  return wand;
}

export async function zeichne() {
  const w = $('#highlights .rolle'), l = zustand.index?.laender[E.land], nr = ++lauf, rolle = w.scrollTop;
  $('#highlights .kopf .leise').textContent = l ? landName(E.land) : '';
  const tage = l ? tageVon(l) : [];
  if (!tage.length) { w.replaceChildren(el('p.leer', { textContent: 'Keine Daten.' })); return; }
  const alt = tag; if (!tage.includes(tag)) tag = tage[0];
  const chips = el('div.chips', { role: 'group', 'aria-label': 'Tag wählen' }, tage.map((t) => el('button.chip', { type: 'button', textContent: kurzTag(t), 'aria-label': tagName(t), 'aria-pressed': String(t === tag), onclick: () => { tag = t; offen = new Set(); zeichne(); } })));
  const links = $('.chips', w)?.scrollLeft || 0, inhalt = el('div.tagesinhalt', {}, el('p.leer', { textContent: 'Lädt …' }));
  const fertig = (...x) => { if (nr !== lauf) return; inhalt.replaceChildren(...x.flat().filter(Boolean)); if (!w.contains(inhalt)) w.replaceChildren(chips, inhalt); chips.scrollLeft = links; w.scrollTop = alt === tag ? rolle : 0; };
  const warte = setTimeout(() => { if (nr === lauf) w.replaceChildren(chips, inhalt); }, 150);
  try {
    const { inhalt: d, stand } = await lade(`highlights/${E.land}/${tag}.json`);
    const { top, gruppen } = waehle(d.plan, { sicht: new Set(sichtbar(l.sender, E.land)), favoriten: E.favoriten, gekauft: (k) => !!paketVon(k) && hat(k), m: jetzt() });
    fertig(!top && el('p.leer', { textContent: 'Keine Highlights auf deinen sichtbaren Sendern.' }),
      d.gross[0] < d.gross[1] * 0.7 && el('p.leise.fussnote', { textContent: `Für diesen Tag haben erst ${d.gross[0]} von ${d.gross[1]} großen Sendern Daten.` }),
      top && topKarte(top), gruppen.map(gruppe),
      el('p.leise.fussnote', { textContent: `Die App wählt nach festen Regeln aus, zum Beispiel Sender, Uhrzeit, Länge und Premiere. Stand ${standText(stand || l.stand)}.` }));
  } catch { fertig(el('p.leer', { textContent: 'Nicht geladen. Keine Verbindung.' })); } finally { clearTimeout(warte); }
}
