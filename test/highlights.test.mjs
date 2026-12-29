import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artAus, macheHighlights, titelArten, fernsehtag, GROSS, FILM, SERIE, SHOW, SPORT } from '../job/highlights.mjs';
import { kurz, REIHE } from '../job/sender.mjs';
import { zeitpunkt } from '../app/js/zeit.js';

const p = (tag, z, d, titel, kat = [], x = {}) => { const start = zeitpunkt(tag, z); return { start, ende: start + d, titel, unter: '', text: '', alt: false, ...x, kat }; };
const T = '2026-12-29', art = (titel, kat, d = 95, x = {}) => artAus(p(T, '20:15', d, titel, kat, x))?.join?.(' ') ?? artAus(p(T, '20:15', d, titel, kat, x));
const sender = (home, ...n) => n.map((name) => ({ k: `${home}:${kurz(name)}`, name, home }));
const mache = (land, liste, je, bekannt) => macheHighlights(land, liste, new Map(liste.map((s, i) => [s.k, je[i] || []])), bekannt);

test('Art aus Kategorien in fünf Sprachen', () => {
  assert.equal(art('Konklave', ['Spielfilm']), `${FILM} Film`); assert.equal(art('Zorn der Titanen', ['Antikfantasy']), `${FILM} Film`); assert.equal(art('Cruella', ['Krimikomödie'], 140), `${FILM} Film`); assert.equal(art('Codice', ['Drammatico'], 160), `${FILM} Film`);
  assert.equal(art('Tatort', ['Krimireihe']), `${SERIE} Krimi`); assert.equal(art('Vera', ['Entertainment', 'Detective'], 120), `${SERIE} Krimi`); assert.equal(art('Harter Brocken', ['Fernsehfilm'], 90, { text: 'Der elfte Krimi der Reihe' }), `${SERIE} Krimi`); assert.equal(art('Dr. House', ['Serie', 'Drama'], 50), `${SERIE} Serie`);
  assert.equal(art('Die Reise', ['Tierdoku'], 45), `${SHOW} Doku`); assert.equal(art('Nature', ['Documentary']), `${SHOW} Doku`); assert.equal(art('Le Nez', ['Jeu'], 110), `${SHOW} Show`);
  assert.equal(art('ZIB 2', ['Information']), false); assert.equal(art('Teleshopping', ['Werbesendung']), false); assert.equal(art('Unbekannt', []), null); assert.equal(art('Unbekannt', ['Sonstiges']), null);
});
test('Hauptabend: Nachrichten, Dauerserien und Nachmittag fehlen, Folgen stehen zusammen', () => {
  const l = sender('AT', 'ORF 1', 'ORF 2', 'ATV', 'PULS 4'), folge = (z) => p(T, z, 50, 'Immer', ['Serie']);
  const h = mache('AT', l, [[p(T, '14:00', 100, 'Nachmittag', ['Spielfilm']), p(T, '20:00', 15, 'ZIB', ['Nachrichten']), p(T, '20:15', 100, 'Abendfilm', ['Spielfilm'], { text: 'Oscar für die beste Regie' })],
    [p(T, '20:15', 45, 'Krimiserie', ['Krimiserie']), p(T, '21:00', 45, 'Krimiserie', ['Krimiserie'])], [folge('12:00'), folge('13:00'), folge('20:15')], [p(T, '20:15', 100, 'Zweiter', ['Spielfilm']), p(T, '20:15', 5, 'Kein Programm')]]).get(T);
  assert.deepEqual(h.gross, [4, 4]); assert.deepEqual(h.plan.map((e) => [e[3], e[4], e[2]]).sort(), [['Abendfilm', '', 100], ['Krimiserie', '2 Folgen', 90], ['Zweiter', '', 100]]); assert.equal(h.plan[0][3], 'Abendfilm');
});
test('Live-Sport: großer Bewerb auch ohne Live-Angabe, aber keine Analyse, Zusammenfassung oder Wiederholung auf Sportsendern', () => {
  const l = sender('AT', 'ORF 1', 'ORF SPORT +', 'ServusTV', 'ATV');
  const h = mache('AT', l, [[p(T, '09:30', 45, 'FIS Ski Weltcup Slalom', [], { unter: 'Der Countdown' }), p(T, '10:15', 75, 'FIS Ski Weltcup Slalom', [], { unter: 'Der 1. Durchgang' }), p(T, '23:20', 45, 'FIS Ski Weltcup Slalom', [], { unter: 'Highlights' })],
    [p(T, '09:00', 120, 'Eishockey WM: Österreich - Japan, Highlights aus Esbjerg'), p(T, '13:00', 120, 'FIS Ski Weltcup Abfahrt'), p(T, '18:00', 110, 'LIVE Biathlon Weltcup')], [p(T, '20:15', 90, 'Film A', ['Spielfilm'])], [p(T, '20:15', 90, 'Film B', ['Spielfilm'])]]).get(T).plan.filter((e) => e[5] === SPORT);
  assert.deepEqual(h.map((e) => [e[3], e[4], e[7], e[9]]).sort(), [['FIS Ski Weltcup Slalom', 'Der 1. Durchgang', 'Ski Alpin', 0], ['LIVE Biathlon Weltcup', '', 'Biathlon', 1]]);
});
test('Fernsehtag: Nach Mitternacht zählt bis 5 Uhr der Vortag, in den USA ist das der Hauptabend', () => {
  assert.equal(fernsehtag(zeitpunkt('2026-12-30', '02:00')), T); assert.equal(fernsehtag(zeitpunkt('2026-12-30', '05:00')), '2026-12-30'); assert.equal(fernsehtag(zeitpunkt('2027-03-28', '01:30')), '2027-03-27');
  const l = sender('US', 'ABC', 'CBS', 'NBC'), h = mache('US', l, l.map((s, i) => [p('2026-12-29', '20:15', 100, 'Tagsüber ' + i, ['Movie']), p('2026-12-30', '02:00', 100, 'Abend ' + i, ['Movie'])]));
  assert.deepEqual([...h.keys()], [T]); assert.deepEqual(h.get(T).plan.map((e) => e[3]), ['Abend 0', 'Abend 1', 'Abend 2']);
});
test('Ohne Kategorien helfen gleiche Titel anderer Länder. Ein Tag mit zu wenigen Sendungen fehlt', () => {
  const de = sender('DE', 'RTL'), ch = sender('CH', '3+', '4+', 'TV24'), plan = new Map([[de[0].k, [p(T, '20:15', 130, 'Man lernt nie aus', ['Spielfilm'])]]]), b = titelArten(de, plan), je = [[p(T, '20:15', 130, 'Man lernt nie aus')], [p(T, '20:15', 100, 'Alltag im Spital', [], { unter: 'Teil', text: 'Eine Reportage aus Bern' })], [p(T, '20:15', 60, 'Rätsel')]];
  assert.equal(mache('CH', ch, je, b).size, 0); je[2] = [p(T, '20:15', 90, 'Die Quiz Show')];
  assert.deepEqual(mache('CH', ch, je, b).get(T).plan.map((e) => [e[3], e[5]]).sort(), [['Alltag im Spital', SHOW], ['Die Quiz Show', SHOW], ['Man lernt nie aus', FILM]]);
});
test('Alle großen Sender stehen auch in der üblichen Reihenfolge des Landes', () => { for (const [l, n] of Object.entries(GROSS)) for (const x of n) assert.ok(REIHE[l].some((r) => kurz(r) === kurz(x)), `${l} ${x}`); });
