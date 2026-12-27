// Reiter Einstellungen.
import { zustand } from './daten.js';
import { E, sichere, folge, sportSort } from './speicher.js';
import { hat, paketeIn, schaltePaket, schalteSender } from './bezahl.js';
import { $, el, zeichen, senderName, landName } from './ui.js';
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
const offenePakete = new Set(); let andereOffen = false;
/** Abschnitt: Welche Bezahlsender hat der Nutzer? */
function kontoTeil(geaendert) {
  const wand = el('div.pakete'), i = zustand.index;
  const zeile = (p) => {
    const an = p.sender.filter(hat).length, alle = an === p.sender.length, auf = offenePakete.has(p.id), name = `${p.name}, ${landName(p.land)}`;
    const tu = (f) => () => { f(); geaendert(); fuelle(); };
    const c = el('input', { type: 'checkbox', checked: alle, indeterminate: an > 0 && !alle, 'aria-label': `${name}: alle Sender`, onchange: tu(() => schaltePaket(p, c.checked)) });
    return el('div.paket', { 'data-paket': p.id }, el('div.schalter', {}, el('button.paketname', { type: 'button', 'aria-label': `${name}: Sender zeigen`, 'aria-expanded': String(auf), onclick: () => { if (!offenePakete.delete(p.id)) offenePakete.add(p.id); fuelle(); } }, zeichen('unten'), el('span', {}, p.name, el('i.leise', { textContent: an && !alle ? `${an} von ${p.sender.length} Sendern` : `${p.sender.length} Sender` }))), c),
      auf ? el('div.paketsender', {}, p.sender.map((k) => { const s = el('input', { type: 'checkbox', checked: hat(k), 'aria-label': `${senderName(k)}, ${name}`, onchange: tu(() => schalteSender(p, k, s.checked)) }); return el('label.schalter', {}, el('span', { textContent: senderName(k) }), s); })) : null);
  };
  const fuelle = () => {
    const merk = wand.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
    if (!i) { wand.replaceChildren(el('p', { textContent: 'Keine Daten.' })); return; }
    const alle = paketeIn(Object.keys(i.sender)), da = new Set(i.laender[E.land]?.sender), // Aus fremden Ländern nur Pakete, die hier wirklich verbreitet sind, nicht wegen eines einzelnen Senders.
      hier = alle.filter((p) => p.land === E.land || p.sender.filter((k) => da.has(k)).length >= p.sender.length * 0.2).sort((a, b) => (b.land === E.land) - (a.land === E.land)), fern = alle.filter((p) => !hier.includes(p));
    const d = el('details', { id: 'fernpakete', open: andereOffen, ontoggle: () => { andereOffen = d.open; } }, el('summary', { textContent: `Andere Länder (${fern.length} Pakete)` }), [...new Set(fern.map((p) => p.land))].map((l) => [el('h3', { textContent: landName(l) }), fern.filter((p) => p.land === l).map(zeile)]));
    wand.replaceChildren(...hier.map(zeile), ...(fern.length ? [d] : []));
    if (merk) [...wand.querySelectorAll('[aria-label]')].find((x) => x.getAttribute('aria-label') === merk)?.focus({ preventScroll: true });
  };
  fuelle();
  return el('section', { id: 'konto' }, el('h2', { textContent: 'Meine Bezahlsender' }), el('p.leise', { textContent: 'Diese Sender kosten extra. Schalte ein, was du hast. Alle anderen Bezahlsender fehlen dann in Programm, Sport und Suche.' }), wand);
}
function senderTeil(nachAenderung) {
  const i = zustand.index;
  const alle = i?.laender[E.land] ? folge(i.laender[E.land].sender.filter(hat), E.ordnung[E.land], E.favoriten) : [], aus = new Set(E.aus[E.land] || []);
  const zahl = el('p.leise'), zaehle = () => { zahl.textContent = `${alle.length - alle.filter((k) => aus.has(k)).length} von ${alle.length} Sendern sichtbar. Die Auswahl gilt nur für ${landName(E.land)}.`; };
  const sichereAus = () => { sichere({ aus: { ...E.aus, [E.land]: [...aus] } }); zaehle(); nachAenderung(false); };
  const schalter = alle.map((k) => { const c = el('input', { type: 'checkbox', checked: !aus.has(k), onchange: () => { if (c.checked) aus.delete(k); else aus.add(k); sichereAus(); } }); return el('label.schalter', {}, el('span', { textContent: senderName(k) }), c); });
  const siebe = () => { const f = filter.toLowerCase(); schalter.forEach((s, n) => { s.hidden = !!f && !senderName(alle[n]).toLowerCase().includes(f); }); };
  const suche = el('input', { type: 'search', placeholder: 'Sender finden', 'aria-label': 'Sender finden', value: filter, oninput: () => { filter = suche.value.trim(); siebe(); } });
  const alleAuf = (an) => () => { schalter.forEach((s, n) => { if (s.hidden) return; s.lastChild.checked = an; if (an) aus.delete(alle[n]); else aus.add(alle[n]); }); sichereAus(); };
  zaehle(); siebe();
  return el('section', { id: 'sendersicht' }, el('h2', { textContent: 'Sender ein- und ausblenden' }), zahl, el('div.werkzeug', {}, suche, el('button.knopf', { type: 'button', textContent: 'Alle ein', onclick: alleAuf(true) }), el('button.knopf', { type: 'button', textContent: 'Alle aus', onclick: alleAuf(false) })), el('div.schalterliste', {}, schalter));
}
const LIZENZ = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.de', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/deed.de' };
const extern = (text, url) => el('a', { href: /^https:\/\//.test(url) ? url : '#', target: '_blank', rel: 'noopener noreferrer', textContent: text });
export function zeichne(nachAenderung) {
  const w = $('#einstellungen .rolle'), i = zustand.index, rolle = w.scrollTop;
  const darstellung = (a) => { sichere(a); TV.setze(E.modus, E.farbe); zeichne(nachAenderung); };
  const wahl = (name, werte, ist, tun) => el('div.segmente', { role: 'radiogroup', 'aria-label': name }, werte.map(([v, n]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(v === ist), textContent: n, onclick: () => tun(v) })));
  const land = el('select', { id: 'land', onchange: () => { sichere({ land: land.value }); filter = ''; nachAenderung(true); zeichne(nachAenderung); } }, Object.entries(i?.laender || { AT: { name: 'Österreich' } }).map(([k, l]) => el('option', { value: k, textContent: l.name, selected: k === E.land })));
  w.replaceChildren(
    el('section', {}, el('h2', { textContent: 'Darstellung' }), wahl('Hell oder Dunkel', [['hell', 'Hell'], ['dunkel', 'Dunkel'], ['system', 'System']], E.modus, (modus) => darstellung({ modus }))),
    el('section', {}, el('h2', { textContent: 'Farbschema' }), el('div.farben', { role: 'radiogroup', 'aria-label': 'Farbschema' }, Object.entries(TV.FARBEN).map(([k, f]) => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(k === E.farbe), onclick: () => darstellung({ farbe: k }) }, el('i'), el('span', { textContent: f[0] })); b.style.setProperty('--f', f[document.documentElement.dataset.modus === 'dunkel' ? 2 : 1]); return b; }))),
    el('section', {}, el('label.wahl', {}, el('span', { textContent: 'Land für den Reiter Programm' }), land)),
    kontoTeil(() => { nachAenderung(false); $('#sendersicht').replaceWith(senderTeil(nachAenderung)); }), sportTeil(), senderTeil(nachAenderung),
    el('section.info', {}, el('h2', { textContent: 'Daten' }), i ? el('dl.angaben', {}, Object.values(i.laender).map((l) => [el('dt', { textContent: l.name }), el('dd', { textContent: standText(l.stand) })]), i.blue ? [el('dt', { textContent: 'Spätere Tage' }), el('dd', { textContent: standText(i.blue) })] : null, i.termine?.length ? [el('dt', { textContent: 'Sporttermine' }), el('dd', { textContent: standText(i.termine.map((q) => q[3]).sort()[0]) })] : null) : el('p', { textContent: 'Keine Daten.' }),
      el('p.leise', { textContent: `Fernsehprogramm: epgshare01.online${i?.doble ? ', dazu EPG dobleM für spätere Tage einiger Sport- und spanischer Sender' : ''}${i?.blue ? ', für die späteren Tage blue TV' : ''}. Alle Zeiten sind österreichische Zeit. Favoriten und Einstellungen bleiben auf diesem Handy.` }),
      i?.termine?.length ? el('p.leise.quellen', {}, 'Sporttermine, gekürzt und übersetzt: ', i.termine.map(([name, url, lizenz], n) => [n ? ', ' : '', extern(name, url), lizenz ? [' (', LIZENZ[lizenz] ? extern(lizenz, LIZENZ[lizenz]) : lizenz, ')'] : '']), '.') : null));
  w.scrollTop = rolle;
}
