// Kleine Helfer für die Oberfläche. Texte aus den Daten kommen nur als Text in die Seite, nie als HTML.
import { zustand, lade } from './daten.js';
import { uhrzeit, tagVon, tagName, tagKurz, jetzt } from './zeit.js';

export const $ = (s, w = document) => w.querySelector(s);
export function el(art, eig = {}, ...kinder) {
  const [name, ...kl] = art.split('.'), e = document.createElement(name || 'div');
  if (kl.length) e.className = kl.join(' ');
  for (const [k, v] of Object.entries(eig)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'role' && !k.startsWith('aria')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
const PFADE = {
  stern: 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z', griff: 'M5 8h14M5 12h14M5 16h14', zu: 'M6 6l12 12M18 6L6 18',
  links: 'M15 5l-7 7 7 7', rechts: 'M9 5l7 7-7 7', unten: 'M6 9l6 6 6-6', ordnen: 'M8 5v14M8 5L5 8M8 5l3 3M16 19V5M16 19l-3-3M16 19l3-3',
};
export function zeichen(name, voll) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('zeichen'); if (voll) s.classList.add('voll');
  p.setAttribute('d', PFADE[name]); s.append(p); return s;
}
export const senderName = (k) => zustand.index?.sender[k]?.[0] || k.split(':')[1];
export const heimat = (k) => zustand.index?.sender[k]?.[1] || k.split(':')[0];
export const landName = (l) => zustand.index?.laender[l]?.name || l;

// Blätter (Dialoge). Die Zurück-Taste schließt das oberste Blatt.
const offen = [];
let finger = false; // Nach einem Tipp bleibt kein Fokusrahmen stehen. Bei Tastatur schon.
addEventListener('pointerdown', () => { finger = true; }, true);
addEventListener('keydown', () => { finger = false; }, true);
export function blatt(titel, inhalt, { voll = false, zu } = {}) {
  const d = el('dialog.blatt' + (voll ? '.voll' : ''), { 'aria-label': titel, tabIndex: -1 });
  const schliesse = (danach) => { if (offen.at(-1) !== d) return; if (typeof danach === 'function') d.danach = danach; history.back(); };
  d.append(el('div.blattkopf', {}, el('h2', { textContent: titel }), el('button.rund', { type: 'button', 'aria-label': 'Schließen', onclick: () => schliesse() }, zeichen('zu'))), el('div.blattinhalt', {}, inhalt));
  d.addEventListener('cancel', (e) => { e.preventDefault(); schliesse(); });
  d.addEventListener('click', (e) => { if (e.target === d) schliesse(); });
  d.fertig = () => { d.close(); d.remove(); if (finger) document.activeElement?.blur(); zu?.(); d.danach?.(); };
  document.body.append(d); d.showModal(); d.focus({ preventScroll: true }); offen.push(d); history.pushState({ blatt: offen.length }, '');
  return { d, schliesse };
}
addEventListener('popstate', () => offen.pop()?.fertig());

let livestream = null;
export const ladeLivestream = async () => (livestream ||= await fetch(new URL('../livestream.json', import.meta.url)).then((r) => r.json()).catch(() => null)) || {};
export const LIVESTREAM = { gratis: 'gratis', konto: 'gratis mit Konto', bezahlt: 'kostenpflichtig', unbekannt: 'unbekannt' };
export const streamWert = (tab, k) => LIVESTREAM[tab?.[k]?.wert] || LIVESTREAM.unbekannt;

/** Blatt mit den Angaben einer Sendung. */
export function zeigeSendung(k, start, dauer, titel, unter, live) {
  const tag = tagVon(start), ende = start + dauer, text = el('p.beschreibung.leise', { textContent: 'Beschreibung lädt …' });
  const stream = el('dd', { textContent: '…' });
  const zeile = (n, w) => [el('dt', { textContent: n }), typeof w === 'string' ? el('dd', { textContent: w }) : w];
  const std = Math.floor(dauer / 60), min = dauer % 60, bis = tagVon(ende) !== tag && uhrzeit(ende) !== '00:00' ? ` (${tagKurz(tagVon(ende)).slice(0, 2)})` : '';
  blatt(titel, [
    unter ? el('p.unter', { textContent: unter }) : null,
    live ? el('p', {}, el('span.livemarke', { textContent: 'Live' })) : null,
    text,
    el('dl.angaben', {}, zeile('Zeit', `${uhrzeit(start)}–${uhrzeit(ende)}${bis}, ${[std ? std + ' Std.' : '', min ? min + ' Min.' : ''].filter(Boolean).join(' ')}`),
      zeile('Tag', tagName(tag)), zeile('Sender', senderName(k)), zeile('Land', landName(heimat(k))), zeile('Sprache', 'unbekannt'), zeile('Livestream', stream)),
  ]);
  ladeLivestream().then((t) => { stream.textContent = streamWert(t, k) + (t[k]?.hinweis ? ` (${t[k].hinweis})` : ''); });
  lade(`text/${heimat(k)}/${tag}.json`).then(({ inhalt }) => {
    const t = (inhalt[k] || []).find((x) => x[0] === start)?.[1];
    text.textContent = t || 'Keine Daten zur Beschreibung.'; text.classList.toggle('leise', !t);
  }).catch((e) => { text.textContent = `Beschreibung nicht geladen: ${e.message}.`; });
}
export const laeuft = (start, dauer, m = jetzt()) => start <= m && m < start + dauer;

let toastUhr;
export function meldung(text) {
  const t = $('#meldung'); t.textContent = text; t.hidden = false;
  clearTimeout(toastUhr); toastUhr = setTimeout(() => { t.hidden = true; }, 3500);
}
