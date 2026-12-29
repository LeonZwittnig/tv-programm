// Start der App: Reiter, Datenabgleich, Hinweise.
import { zustand, indexAusCache, indexNeu, lade, aeltesterStand } from './daten.js';
import { E } from './speicher.js';
import { $ } from './ui.js';
import { jetzt, tagVon, tagPlus, standText } from './zeit.js';
import { ladePakete } from './bezahl.js';
import * as programm from './programm.js';
import * as highlights from './highlights.js';
import * as einstellungen from './einstellungen.js';
import * as suche from './suche.js';

const REITER = ['programm', 'highlights', 'einstellungen', 'suche'];
let aktiv = 'programm', programmAlt = false, verborgenSeit = 0;
const malen = { programm: () => (programmAlt ? (programmAlt = false, programm.zeichne()) : programm.render()), highlights: highlights.zeichne, einstellungen: () => einstellungen.zeichne(geaendert), suche: suche.zeichne };
function geaendert(land) { programmAlt = true; if (land) hinweis(); }

function zeige(name) {
  aktiv = name;
  for (const r of REITER) { $('#' + r).hidden = r !== name; $(`[data-reiter=${r}]`).setAttribute('aria-current', r === name ? 'page' : 'false'); }
  malen[name](); hinweis();
}
/** Hinweis über dem Inhalt: ohne Internet oder Daten älter als 24 Stunden. */
function hinweis() {
  const h = $('#hinweis'), s = aktiv === 'programm' ? programm.standJetzt() : aeltesterStand(), alt = s && Date.now() - Date.parse(s) > 864e5;
  const text = !s ? '' : alt ? `${zustand.offline ? 'Kein Internet. ' : ''}Die Daten sind älter als 24 Stunden. Stand: ${standText(s)}` : zustand.offline ? `Kein Internet. Du siehst die zuletzt geladenen Daten. Stand: ${standText(s)}` : '';
  h.textContent = text; h.hidden = !text; h.classList.toggle('warnung', !!alt);
}
/** Lädt vorab, was die App ohne Internet braucht. */
async function sorgeVor() {
  const l = zustand.index?.laender[E.land], h = tagVon(jetzt()); if (!l || zustand.offline) return;
  const pfade = [0, 1, 2, -1].map((n) => `prog/${E.land}/${tagPlus(h, n)}.json`).concat(l.tage.map((t) => `highlights/${E.land}/${t}.json`), `text/${E.land}/${h}.json`).filter((p) => zustand.index.dateien[p]);
  for (const p of pfade) await lade(p).catch(() => {});
}
async function gleicheAb() {
  const neu = await indexNeu();
  if (neu) {
    // Erst die Tage laden, die gerade sichtbar sind. So bleibt der Bildschirm nicht leer.
    const t = tagVon(programm.bezug() || jetzt());
    await Promise.all([-1, 0, 1].map((n) => `prog/${E.land}/${tagPlus(t, n)}.json`).filter((p) => zustand.index.dateien[p]).map((p) => lade(p).catch(() => {})));
    programmAlt = true; malen[aktiv]();
    if (aktiv !== 'suche' && suche.benutzt()) suche.zeichne();
  } else if (!zustand.index) malen[aktiv]();
  hinweis(); sorgeVor();
}

programm.starte(); suche.starte();
for (const b of document.querySelectorAll('[data-reiter]')) b.addEventListener('click', () => zeige(b.dataset.reiter));
$('nav').addEventListener('dblclick', (e) => e.preventDefault());
await Promise.all([ladePakete(), indexAusCache()]);
if (zustand.index) programm.zeichne({ sprung: jetzt() });
$('#start')?.remove();
hinweis();
const erstes = !zustand.index;
await gleicheAb();
if (erstes) programm.zeichne({ sprung: jetzt() });

setInterval(() => { programm.takt(); highlights.takt(); if (aktiv === 'programm') hinweis(); }, 30000);
TV.dunkelWunsch.addEventListener?.('change', () => TV.setze(E.modus, E.farbe));
addEventListener('online', gleicheAb);
addEventListener('offline', () => { zustand.offline = true; hinweis(); });
let neueFassung = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { verborgenSeit = Date.now(); if (neueFassung) location.reload(); return; }
  programm.takt(); highlights.takt();
  // Nach längerer Pause beginnt die App wieder bei „jetzt“.
  if (Date.now() - verborgenSeit > 20 * 60000) { programm.springe(jetzt()); highlights.aufHeute(); if (aktiv === 'highlights') highlights.zeichne(); }
  if (Date.now() - zustand.geprueft > 10 * 60000) gleicheAb(); else hinweis();
});
if ('serviceWorker' in navigator) {
  const hatte = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { neueFassung = hatte; });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
