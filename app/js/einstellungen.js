// Reiter Einstellungen.
import { zustand } from './daten.js';
import { E, sichere, folge, sportSort } from './speicher.js';
import { $, el, senderName, landName } from './ui.js';
import { alleArten } from './sport.js';
import { standText } from './zeit.js';

let filter = '', sportOffen = false;
/** Abschnitt: Welche Sportarten gibt es im Reiter Sport? */
function sportTeil() {
  const kopf = el('summary', { textContent: 'Lädt …' }), liste = el('div.schalterliste');
  const klappe = el('details', { id: 'sportsicht', open: sportOffen, ontoggle: () => { sportOffen = klappe.open; } }, kopf, liste);
  alleArten().then((arten) => {
    if (!arten) { kopf.textContent = 'Keine Daten.'; return; }
    const namen = sportSort(arten), aus = new Set(E.sportaus), zaehle = () => { kopf.textContent = `${namen.filter((n) => !aus.has(n)).length} von ${namen.length} Sportarten sichtbar`; };
    const merke = () => { sichere({ sportaus: [...aus] }); zaehle(); };
    const schalter = namen.map((n) => { const c = el('input', { type: 'checkbox', checked: !aus.has(n), onchange: () => { if (c.checked) aus.delete(n); else aus.add(n); merke(); } }); return el('label.schalter', {}, el('span', { textContent: n }), c); });
    const alleAuf = (an) => () => { namen.forEach((n, i) => { if (an) aus.delete(n); else aus.add(n); schalter[i].lastChild.checked = an; }); merke(); };
    zaehle(); liste.append(el('div.werkzeug', {}, el('button.knopf', { type: 'button', textContent: 'Alle ein', onclick: alleAuf(true) }), el('button.knopf', { type: 'button', textContent: 'Alle aus', onclick: alleAuf(false) })), ...schalter);
  });
  return el('section', {}, el('h2', { textContent: 'Sportarten im Reiter Sport' }), el('p.leise', { textContent: 'Ausgeschaltete Sportarten erscheinen im Reiter Sport nicht mehr.' }), klappe);
}
export function zeichne(nachAenderung) {
  const w = $('#einstellungen .rolle'), i = zustand.index, rolle = w.scrollTop;
  const darstellung = (a) => { sichere(a); TV.setze(E.modus, E.farbe); zeichne(nachAenderung); };
  const wahl = (name, werte, ist, tun) => el('div.segmente', { role: 'radiogroup', 'aria-label': name }, werte.map(([v, n]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(v === ist), textContent: n, onclick: () => tun(v) })));
  const land = el('select', { id: 'land', onchange: () => { sichere({ land: land.value }); filter = ''; nachAenderung(true); zeichne(nachAenderung); } }, Object.entries(i?.laender || { AT: { name: 'Österreich' } }).map(([k, l]) => el('option', { value: k, textContent: l.name, selected: k === E.land })));
  const alle = i?.laender[E.land] ? folge(i.laender[E.land].sender, E.ordnung[E.land], E.favoriten) : [], aus = new Set(E.aus[E.land] || []);
  const zahl = el('p.leise'), zaehle = () => { zahl.textContent = `${alle.length - alle.filter((k) => aus.has(k)).length} von ${alle.length} Sendern sichtbar. Die Auswahl gilt nur für ${landName(E.land)}.`; };
  const sichereAus = () => { sichere({ aus: { ...E.aus, [E.land]: [...aus] } }); zaehle(); nachAenderung(false); };
  const schalter = alle.map((k) => { const c = el('input', { type: 'checkbox', checked: !aus.has(k), onchange: () => { if (c.checked) aus.delete(k); else aus.add(k); sichereAus(); } }); return el('label.schalter', {}, el('span', { textContent: senderName(k) }), c); });
  const siebe = () => { const f = filter.toLowerCase(); schalter.forEach((s, n) => { s.hidden = !!f && !senderName(alle[n]).toLowerCase().includes(f); }); };
  const suche = el('input', { type: 'search', placeholder: 'Sender finden', 'aria-label': 'Sender finden', value: filter, oninput: () => { filter = suche.value.trim(); siebe(); } });
  const alleAuf = (an) => () => { schalter.forEach((s, n) => { if (s.hidden) return; s.lastChild.checked = an; if (an) aus.delete(alle[n]); else aus.add(alle[n]); }); sichereAus(); };
  zaehle(); siebe();
  w.replaceChildren(
    el('section', {}, el('h2', { textContent: 'Darstellung' }), wahl('Hell oder Dunkel', [['hell', 'Hell'], ['dunkel', 'Dunkel'], ['system', 'System']], E.modus, (modus) => darstellung({ modus }))),
    el('section', {}, el('h2', { textContent: 'Farbschema' }), el('div.farben', { role: 'radiogroup', 'aria-label': 'Farbschema' }, Object.entries(TV.FARBEN).map(([k, f]) => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(k === E.farbe), onclick: () => darstellung({ farbe: k }) }, el('i'), el('span', { textContent: f[0] })); b.style.setProperty('--f', f[document.documentElement.dataset.modus === 'dunkel' ? 2 : 1]); return b; }))),
    el('section', {}, el('label.wahl', {}, el('span', { textContent: 'Land für den Reiter Programm' }), land)),
    sportTeil(),
    el('section', {}, el('h2', { textContent: 'Sender ein- und ausblenden' }), zahl, el('div.werkzeug', {}, suche, el('button.knopf', { type: 'button', textContent: 'Alle ein', onclick: alleAuf(true) }), el('button.knopf', { type: 'button', textContent: 'Alle aus', onclick: alleAuf(false) })), el('div.schalterliste', {}, schalter)),
    el('section.info', {}, el('h2', { textContent: 'Daten' }), i ? el('dl.angaben', {}, Object.values(i.laender).map((l) => [el('dt', { textContent: l.name }), el('dd', { textContent: standText(l.stand) })]), i.blue ? [el('dt', { textContent: 'Spätere Tage' }), el('dd', { textContent: standText(i.blue) })] : null) : el('p', { textContent: 'Keine Daten.' }),
      el('p.leise', { textContent: `Quellen: epgshare01.online${i?.blue ? ', für die späteren Tage blue TV' : ''}. Alle Zeiten sind österreichische Zeit. Favoriten und Einstellungen bleiben auf diesem Handy.` })));
  w.scrollTop = rolle;
}
