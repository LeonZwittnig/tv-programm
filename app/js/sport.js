// Reiter Sport: Sportarten, Monatskalender, Liste des Tages.
import { zustand, lade } from './daten.js';
import { hat, sichtbar } from './bezahl.js';
import { E, sichere, sportListe, sportWaehle, sportFavorit } from './speicher.js';
import { $, el, zeichen, zeigeSendung, blatt, senderName, landName, heimat } from './ui.js';
import { tagVon, tagPlus, tagName, uhrzeit, jetzt, MONATE, standText } from './zeit.js';

const offen = new Set(); // aufgeklappte Teile der Tagesliste: ohne, fern, fernohne
let daten = null, fuer = null, tag = '', monat = '', altStand = null, fehler = '';
const gezeigt = new Set(); // Einmal gezeigte Knöpfe bleiben bis zum Neustart stehen. So kann man sie gleich wieder einschalten.
/** Teilt die Sendungen eines Tages für die gewählten Sportarten (Set mit Nummern): live und ohne Live-Angabe, je mit meinen Sendern zuerst. */
export function teile(plan, sender, arten, tag, meine) {
  const live = [], ohne = [];
  for (const p of plan) if (arten.has(p[3]) && tagVon(p[0]) === tag) (p[4] ? live : ohne).push(p);
  const mein = (p) => (meine.has(sender[p[2]]) ? 0 : 1), sort = (a, b) => mein(a) - mein(b) || a[0] - b[0];
  return { live: live.sort(sort), ohne: ohne.sort(sort) };
}
/** Wohin gehört ein Sender? heim: im gewählten Land sichtbar, fern: andere Länder, bezahlt: nicht im Konto, aus: ausgeblendet. */
export const klasse = (k, heim, imLand, hat) => (heim.has(k) ? 'heim' : !hat(k) ? 'bezahlt' : imLand.has(k) ? 'aus' : 'fern');
/** Zustand eines Tages im Kalender: 'live' (im gewählten Land), 'fern' (live nur in anderen Ländern), 'ruhig' (Daten, aber nichts live), 'leer' (keine Daten). */
export const tagArt = (t, tage, liveTage, fernTage = new Set()) => (!tage.has(t) ? 'leer' : liveTage.has(t) ? 'live' : fernTage.has(t) ? 'fern' : 'ruhig');

async function hole() {
  if (fuer === zustand.index) return;
  const i = zustand.index;
  try { const r = await lade('sport.json'); daten = r.inhalt; altStand = r.stand; fuer = i; fehler = ''; } catch (e) { fehler = e.message; }
}
/** Namen aller Sportarten, die die App kennt. null: nicht geladen. */
export const alleArten = async () => { if (zustand.index) await hole(); return daten?.arten || null; };

export async function zeichne() {
  const w = $('#sport .rolle');
  if (!zustand.index) { w.replaceChildren(el('p.leer', { textContent: 'Keine Daten.' })); return; }
  if (!daten) w.replaceChildren(el('p.leer', { textContent: 'Lädt …' }));
  await hole();
  if (!daten) { w.replaceChildren(el('p.leer', { textContent: `Keine Daten. ${fehler}.` })); return; }
  male();
}
const vorhanden = () => [...new Set(daten.plan.map((p) => p[3]))].map((i) => daten.arten[i]);
/** Blatt mit allen Sportarten: Schalter wählt aus, Stern macht zum Favoriten. */
function oeffneWahl() {
  const da = new Set(vorhanden()), wand = el('div.sportwahl');
  const fuelle = () => {
    const { fav, rest, wahl } = sportListe(da, E), alle = [...fav, ...rest];
    const tu = (f) => () => { f(); fuelle(); };
    const zeile = (n) => {
      const an = fav.includes(n), c = el('input', { type: 'checkbox', checked: wahl.includes(n), onchange: () => { sportWaehle([n], c.checked); fuelle(); } });
      return el('div.sportzeile', {}, el('button.rund.sternknopf', { type: 'button', 'aria-label': `Favorit ${n}`, 'aria-pressed': String(an), onclick: tu(() => sportFavorit(n, !an)) }, zeichen('stern', an)),
        el('label.schalter', {}, el('span', {}, n, da.has(n) ? null : el('i.leise', { textContent: ' zurzeit keine Sendung' })), c));
    };
    const merk = document.activeElement?.getAttribute?.('aria-label');
    wand.replaceChildren(
      el('p.leise', { textContent: `${wahl.length} von ${alle.length} ausgewählt. Der Stern macht eine Sportart zum Favoriten.` }),
      el('div.werkzeug', {}, el('button.knopf', { type: 'button', textContent: 'Nur Favoriten', disabled: !fav.length, onclick: tu(() => sichere({ sportwahl: fav })) }), el('button.knopf', { type: 'button', textContent: 'Alle', onclick: tu(() => sportWaehle(alle, true)) }), el('button.knopf', { type: 'button', textContent: 'Keine', onclick: tu(() => sichere({ sportwahl: [] })) })),
      fav.length ? el('h3', { textContent: 'Favoriten' }) : null, ...fav.map(zeile), el('h3', { textContent: fav.length ? 'Weitere Sportarten' : 'Sportarten' }), ...rest.map(zeile));
    if (merk?.startsWith('Favorit ')) [...wand.querySelectorAll('.sternknopf')].find((b) => b.getAttribute('aria-label') === merk)?.focus({ preventScroll: true });
  };
  fuelle(); gezeigt.clear();
  blatt('Sportarten auswählen', wand, { voll: true, zu: () => { offen.clear(); male(); } });
}
function male() {
  const w = $('#sport .rolle'), heute = tagVon(jetzt()), { fav, rest, wahl } = sportListe(vorhanden(), E);
  const arten = new Set(wahl.map((n) => daten.arten.indexOf(n))), links = $('.chips', w)?.scrollLeft || 0;
  if (!tag || (!daten.tage.includes(tag) && tag < heute)) tag = heute;
  if (!monat) monat = tag.slice(0, 7);
  const tage = new Set(daten.tage), imLand = new Set(zustand.index.laender[E.land]?.sender), heim = new Set(sichtbar([...imLand], E.land));
  const klassen = daten.sender.map((k) => klasse(k, heim, imLand, hat)), von = (n) => daten.plan.filter((p) => klassen[p[2]] === n && arten.has(p[3]));
  const heimPlan = von('heim'), fernPlan = von('fern'), liveTage = new Set(heimPlan.filter((p) => p[4]).map((p) => tagVon(p[0]))), fernTage = new Set(fernPlan.filter((p) => p[4]).map((p) => tagVon(p[0])));
  wahl.forEach((n) => gezeigt.add(n));
  const chip = (n) => el('button.chip', { type: 'button', 'aria-pressed': String(wahl.includes(n)), onclick: () => { sportWaehle([n], !wahl.includes(n)); offen.clear(); male(); } }, fav.includes(n) ? zeichen('stern', true) : null, n);
  const chips = el('div.chips', { role: 'group', 'aria-label': 'Sportarten' }, [...fav, ...rest.filter((n) => gezeigt.has(n))].map(chip));

  const erster = monat + '-01', vor = (new Date(erster + 'T12:00:00Z').getUTCDay() + 6) % 7, felder = [];
  for (let i = 0; i < vor; i++) felder.push(el('span'));
  for (let t = erster; t.startsWith(monat); t = tagPlus(t, 1)) {
    const a = tagArt(t, tage, liveTage, fernTage);
    felder.push(el(`button.kaltag.${a}` + (t === tag ? '.gewaehlt' : '') + (t === heute ? '.heute' : ''), { type: 'button', disabled: a === 'leer', 'aria-label': `${tagName(t, heute)}${{ live: ', Live-Übertragungen', fern: ', live nur in anderen Ländern', ruhig: ', keine Live-Übertragung erkannt', leer: ', keine Daten' }[a]}`, 'aria-pressed': String(t === tag), onclick: () => { tag = t; offen.clear(); male(); } }, String(+t.slice(8))));
  }
  const monate = [...new Set([heute, ...daten.tage].map((t) => t.slice(0, 7)))].sort(), mi = monate.indexOf(monat);
  const pfeil = (n, name, z) => el('button.rund', { type: 'button', 'aria-label': name, disabled: !monate[mi + n], onclick: () => { monat = monate[mi + n]; male(); } }, zeichen(z));
  const meine = new Set(E.favoriten), nun = jetzt(), land = landName(E.land);
  const { live, ohne } = teile(heimPlan, daten.sender, arten, tag, meine), fern = teile(fernPlan, daten.sender, arten, tag, meine), bezahlt = teile(von('bezahlt'), daten.sender, arten, tag, meine).live.length;
  const zeile = (p) => {
    const k = daten.sender[p[2]];
    return el('button.event' + (p[0] + p[1] <= nun ? '.vorbei' : p[0] <= nun ? '.laeuft' : ''), { type: 'button', onclick: () => zeigeSendung(k, p[0], p[1], p[5], p[6], p[4]) },
      el('time', { textContent: uhrzeit(p[0]) }), el('span.was', {}, wahl.length > 1 ? el('i.art', { textContent: daten.arten[p[3]] }) : null, el('b', { textContent: p[5] }), p[6] ? el('i', { textContent: p[6] }) : null), el('span.wo', {}, el('b', { textContent: senderName(k) }), el('i', { textContent: landName(heimat(k)) })));
  };
  const laufend = (l) => l.filter((p) => p[0] + p[1] > nun), vorbei = (l) => l.filter((p) => p[0] + p[1] <= nun);
  // Beendete Sendungen von heute stehen zugeklappt am Ende.
  const gruppen = (l, name) => (tag === heute && vorbei(l).length ? [laufend(l).length ? ordne(laufend(l), name) : el('p.leer', { textContent: 'Heute kommt nichts mehr.' }), el('details', {}, el('summary', { textContent: `Schon vorbei (${vorbei(l).length})` }), ordne(vorbei(l), name))] : ordne(l, name));
  const ordne = (l, name) => {
    const a = l.filter((p) => meine.has(daten.sender[p[2]])), b = l.filter((p) => !meine.has(daten.sender[p[2]]));
    return [a.length ? el('h3', { textContent: `Favoriten (${name})` }) : null, stapel(a, zeile), b.length ? el('h3', { textContent: `${a.length ? 'Weitere Sender' : 'Sender'} (${name})` }) : null, stapel(b, zeile)];
  };
  const klappe = (id, text) => el(`button.knopf.${id}`, { type: 'button', 'aria-expanded': String(offen.has(id)), onclick: () => { if (!offen.delete(id)) offen.add(id); male(); } }, text, zeichen('unten'));
  const ohneText = (n) => `${n} ${n === 1 ? 'Sendung' : 'Sendungen'} ohne Live-Angabe`;
  const max = Math.max(...Object.values(daten.abdeckung)), teil = tage.has(tag) && (daten.abdeckung[tag] || 0) < max * 0.7;
  const s = altStand || Object.values(zustand.index.laender).map((l) => l.stand).sort()[0];
  w.replaceChildren(
    el('div.sportkopf', {}, el('h2', { textContent: 'Sportarten' }), el('button.knopf', { id: 'sportarten', type: 'button', onclick: oeffneWahl }, 'Auswählen')), chips,
    el('section.kalender', { 'aria-label': 'Kalender' }, el('div.monat', {}, pfeil(-1, 'Voriger Monat', 'links'), el('h2', { textContent: `${MONATE[+monat.slice(5) - 1]} ${monat.slice(0, 4)}` }), pfeil(1, 'Nächster Monat', 'rechts')),
      el('div.kal', {}, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => el('span.wt', { textContent: t })), felder),
      el('p.legende', {}, el('span.l1', { textContent: `Live (${land})` }), fernTage.size ? el('span.l3', { textContent: 'Nur andere Länder' }) : null, el('span.l2', { textContent: 'Keine Daten' }))),
    el('section.tagesliste', {}, el('h2', { textContent: tagName(tag, heute) }),
      !tage.has(tag) ? el('p.leer', { textContent: 'Keine Daten für diesen Tag.' }) : !wahl.length ? el('p.leer', { textContent: 'Keine Sportart ausgewählt. Tippe oben auf „Auswählen“.' }) : live.length ? gruppen(live, land) : el('p.leer', { textContent: `Keine Live-Übertragung auf deinen Sendern erkannt (${land}).` }),
      teil ? el('p.leise', { textContent: `Für diesen Tag haben erst ${daten.abdeckung[tag] || 0} von ${max} Sendern Daten.${zustand.index.blue ? ' Die späteren Daten enthalten keine Live-Angabe.' : ''}` }) : null,
      ohne.length ? klappe('ohne', ohneText(ohne.length)) : null,
      ohne.length && offen.has('ohne') ? el('div.ohneliste', {}, gruppen(ohne, land)) : null,
      fern.live.length || fern.ohne.length ? klappe('fern', `Andere Länder: ${fern.live.length} live`) : null,
      offen.has('fern') ? el('div.ohneliste', {}, fern.live.length ? gruppen(fern.live, 'andere Länder') : null, fern.ohne.length ? klappe('fernohne', ohneText(fern.ohne.length)) : null, offen.has('fernohne') ? gruppen(fern.ohne, 'andere Länder') : null) : null,
      bezahlt ? el('p.leise.versteckt', { textContent: `${bezahlt} live auf Bezahlsendern ausgeblendet. In den Einstellungen wählst du, welche du hast.` }) : null,
      el('p.leise.fuss', { textContent: `Stand ${standText(s)}` })));
  chips.scrollLeft = links;
}
/** Lange Listen in Stücken, damit das Handy flüssig bleibt. */
export function stapel(liste, zeile, n = 80) {
  const w = el('div.liste');
  const mehr = (ab) => { w.append(...liste.slice(ab, ab + n).map(zeile)); if (liste.length > ab + n) { const b = el('button.knopf', { type: 'button', textContent: `Mehr zeigen (${liste.length - ab - n})`, onclick: () => { b.remove(); mehr(ab + n); } }); w.append(b); } };
  mehr(0); return w;
}
