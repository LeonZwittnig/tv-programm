import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { zeitpunkt, uhrzeit, tagPlus, tagVon } from '../app/js/zeit.js';

// Die Module brauchen beim Laden nur sehr wenig vom Browser.
globalThis.addEventListener ||= () => {};
const { baueReihe, wochen } = await import('../app/js/programm.js');
const { E, folge, lies, sportListe } = await import('../app/js/speicher.js');
const { setzePakete, paketVon, hat, paketeIn, schaltePaket, schalteSender, sichtbar } = await import('../app/js/bezahl.js');
const { teile, tagArt, klasse, termineAm, terminTage, monateVon } = await import('../app/js/sport.js');
const { livestreams, bezahlsender } = await import('../job/bauen.mjs');
const { schreibe } = await import('../job/ausgabe.mjs');

const tage = (von, n) => Array.from({ length: n }, (_, i) => { const t = tagPlus(von, i); return [t, zeitpunkt(t), zeitpunkt(tagPlus(t, 1))]; });
const kurz = (r) => r.map((b) => `${uhrzeit(b.s)}-${uhrzeit(b.e)} ${b.art === 'sendung' ? b.p[2] : b.art}`);

test('Eine Sendung über Mitternacht läuft ohne Bruch in den nächsten Tag', () => {
  const l = tage('2026-12-27', 2), a = zeitpunkt('2026-12-27', '22:00');
  const d = { '2026-12-27': { x: [[l[0][1], 22 * 60, 'Tag'], [a, 180, 'Film']] }, '2026-12-28': { x: [[a + 180, 23 * 60, 'Rest']] } };
  assert.deepEqual(kurz(baueReihe('x', l[0][1], l, (t) => d[t])), ['00:00-22:00 Tag', '22:00-01:00 Film', '01:00-00:00 Rest']);
});
test('Fehlende Daten: Lücken, leere Sender, nicht geladene Tage', () => {
  const l = tage('2026-12-27', 2), s = (z) => zeitpunkt('2026-12-27', z);
  const d = { '2026-12-27': { x: [[s('10:00'), 60, 'A'], [s('11:03'), 57, 'B'], [s('13:00'), 60, 'C']] }, '2026-12-28': {} };
  assert.deepEqual(kurz(baueReihe('x', l[0][1], l, (t) => d[t])), ['00:00-10:00 leer', '10:00-11:00 A', '11:00-12:00 B', '12:00-13:00 leer', '13:00-14:00 C', '14:00-00:00 leer']);
  assert.deepEqual(kurz(baueReihe('y', l[0][1], l, (t) => d[t])), ['00:00-00:00 leer']);
  assert.deepEqual(kurz(baueReihe('y', l[0][1], l, (t) => (t === '2026-12-28' ? 'fehlt' : d[t]))), ['00:00-00:00 leer', '00:00-00:00 fehlt']);
});
test('Zeitumstellung: Die Reihe hat 23 und 25 Stunden ohne Lücke', () => {
  for (const [t, std] of [['2027-03-28', 23], ['2027-10-31', 25]]) {
    const l = tage(t, 1), r = baueReihe('x', l[0][1], l, () => ({ x: Array.from({ length: std }, (_, i) => [l[0][1] + i * 60, 60, 'S' + i]) }));
    assert.equal(r.length, std); assert.equal((r.at(-1).e - r[0].s) / 60, std); assert.ok(r.every((b) => b.art === 'sendung'));
  }
});
test('Tagesauswahl zeigt ganze Wochen', () => { const w = wochen(['2026-12-26', '2026-12-27', '2027-01-09'], '2026-12-27'); assert.equal(w[0], '2026-12-21'); assert.equal(w.at(-1), '2027-01-10'); assert.equal(w.length % 7, 0); });
test('Senderfolge: Favoriten oben, eigene Ordnung, neue und verschwundene Sender', () => {
  assert.deepEqual(folge(['a', 'b', 'c', 'd'], [], ['c']), ['c', 'a', 'b', 'd']);
  assert.deepEqual(folge(['a', 'b', 'c', 'd'], ['d', 'weg', 'a', 'c'], []), ['d', 'a', 'b', 'c']);
  assert.deepEqual(folge(['neu', 'a'], ['a'], ['fremd']), ['neu', 'a']);
});
test('Sport: meine Sender zuerst, ohne Live-Angabe getrennt, Tag in österreichischer Zeit', () => {
  const s = (z) => zeitpunkt('2026-12-27', z), plan = [[s('20:00'), 60, 0, 1, 1, 'fremd'], [s('21:00'), 60, 1, 1, 1, 'mein'], [s('22:00'), 60, 1, 1, 0, 'ohne'], [s('23:59') + 1, 60, 1, 1, 1, 'morgen'], [s('20:00'), 60, 1, 2, 1, 'andere Art']];
  const r = teile(plan, ['DE:x', 'AT:y'], new Set([1]), '2026-12-27', new Set(['AT:y']));
  const zwei = teile(plan, ['DE:x', 'AT:y'], new Set([1, 2]), '2026-12-27', new Set(['AT:y'])); assert.deepEqual(zwei.live.map((p) => p[5]), ['andere Art', 'mein', 'fremd']);
  assert.deepEqual(teile(plan, ['DE:x', 'AT:y'], new Set(), '2026-12-27', new Set()), { live: [], ohne: [] });
  assert.deepEqual(r.live.map((p) => p[5]), ['mein', 'fremd']); assert.deepEqual(r.ohne.map((p) => p[5]), ['ohne']);
  assert.equal(tagArt('a', new Set(['a']), new Set(['a'])), 'live'); assert.equal(tagArt('a', new Set(['a']), new Set()), 'ruhig'); assert.equal(tagArt('a', new Set(), new Set()), 'leer');
  assert.equal(tagArt('a', new Set(['a']), new Set(), new Set(['a'])), 'fern'); assert.equal(tagArt('a', new Set(['a']), new Set(['a']), new Set(['a'])), 'live');
});
test('Sportarten: mehrere Auswahlen, Favoriten zuerst, Ausgeblendetes fehlt, alte Einstellung bleibt', () => {
  const da = ['Tennis', 'Weiterer Sport', 'Fußball', 'Darts'];
  assert.deepEqual(sportListe(da, { sportwahl: ['Fußball', 'Darts'], sportfav: ['Tennis', 'Biathlon'], sportaus: ['Darts'] }), { fav: ['Biathlon', 'Tennis'], rest: ['Fußball', 'Weiterer Sport'], wahl: ['Fußball'] });
  const alt = globalThis.localStorage, mit = (x) => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: () => x && JSON.stringify(x) } }); return lies(); };
  assert.deepEqual(mit(null).sportwahl, ['Fußball']); const m = mit({ sportart: 'Tennis', land: 'DE' }); assert.deepEqual(m.sportwahl, ['Tennis']); assert.equal(m.land, 'DE'); assert.equal('sportart' in m, false);
  assert.deepEqual(mit({ sportwahl: [] }).sportwahl, []); assert.deepEqual(mit({ sportwahl: ['a', 'a', 3], sportfav: 'x' }).sportwahl, ['a']);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: alt });
});
test('Bezahlsender: fehlen, bis der Nutzer sie einschaltet, ganze Pakete und einzelne Sender', () => {
  setzePakete({ DE: [['skysport', 'Sky Sport', ['skysport*']], ['dazn', 'DAZN', ['dazn1', 'dazn2']]] }); E.konto = []; E.aus = {}; E.ordnung = {}; E.favoriten = [];
  const alle = ['AT:orf1', 'DE:skysport1', 'DE:skysport2', 'DE:skysportnews', 'DE:dazn1', 'AT:skysportx'];
  assert.equal(paketVon('DE:skysport2'), 'DE/skysport'); assert.equal(paketVon('AT:skysportx'), null);
  assert.deepEqual(sichtbar(alle, 'AT'), ['AT:orf1', 'AT:skysportx']);
  const [sky, dazn] = paketeIn(alle); assert.deepEqual([sky.sender.length, dazn.sender.length], [3, 1]);
  schaltePaket(sky, true); assert.deepEqual(E.konto, ['DE/skysport']); assert.ok(hat('DE:skysport99')); assert.ok(!hat('DE:dazn1'));
  schalteSender(sky, 'DE:skysport2', false); assert.ok(hat('DE:skysport1') && !hat('DE:skysport2') && hat('DE:skysportnews'));
  schalteSender(sky, 'DE:skysport2', true); assert.deepEqual(E.konto, ['DE/skysport']);
  schaltePaket(dazn, true); schaltePaket(sky, false); assert.deepEqual(E.konto, ['DE/dazn']); schaltePaket(dazn, false); schalteSender(sky, 'DE:skysport1', true); assert.deepEqual(E.konto, ['DE:skysport1']);
  const imLand = new Set(['AT:orf1', 'AT:zu', 'DE:skysport1']), heim = new Set(['AT:orf1', 'DE:skysport1']);
  assert.deepEqual(['AT:orf1', 'DE:skysport1', 'AT:zu', 'GB:bbcone', 'DE:dazn1'].map((k) => klasse(k, heim, imLand, hat)), ['heim', 'heim', 'aus', 'fern', 'bezahlt']); E.konto = [];
});
test('Bezahlsender: Alle Dateien haben Quelle und Datum, freie Sender sind nicht dabei', () => {
  const tab = bezahlsender(new URL('../config/bezahlsender', import.meta.url).pathname); assert.deepEqual(Object.keys(tab).sort(), ['AT', 'CH', 'DE', 'ES', 'FR', 'GB', 'IT', 'US']); setzePakete(tab);
  for (const k of ['AT:orf1', 'AT:orf2', 'AT:orfiii', 'AT:orfsport', 'AT:servustv', 'AT:atv', 'AT:puls4', 'DE:daserste', 'DE:sport1', 'DE:eurosport1', 'CH:srfzwei', 'CH:bluezoomd', 'GB:bbcone', 'GB:skynews', 'GB:skyarts', 'IT:rai1', 'IT:tv8', 'IT:skytg24', 'FR:tf1', 'FR:cnews', 'ES:la1', 'US:abc', 'US:nbc']) assert.equal(paketVon(k), null, k);
  for (const k of ['AT:skysportaustria1', 'DE:skysport1', 'DE:skysportbundesliga1', 'DE:dazn1', 'GB:tntsports1', 'IT:skysportuno', 'FR:canalplus', 'FR:beinsports1', 'ES:movistardeportes1', 'US:hbo', 'US:espn', 'CH:mysportseins']) assert.ok(paketVon(k), k);
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'bz-')); fs.writeFileSync(o + '/AT.json', JSON.stringify([{ id: 'a', name: 'A', sender: ['abc'], geprueft: '2026-12-27' }])); assert.throws(() => bezahlsender(o)); fs.rmSync(o, { recursive: true }); setzePakete({});
});
test('Livestream: ohne Quelle oder Prüfdatum gilt „unbekannt“, alle echten Dateien sind gültig', () => {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-')); fs.mkdirSync(o + '/AT');
  const w = (n, x) => fs.writeFileSync(`${o}/AT/${n}.json`, JSON.stringify(x));
  w('a', { wert: 'gratis', quelle: 'https://x.at', geprueft: '2026-12-27' }); w('b', { wert: 'gratis', geprueft: '2026-12-27' }); w('c', { wert: 'gratis', quelle: 'https://x.at' });
  assert.deepEqual(livestreams(o), { 'AT:a': { wert: 'gratis' }, 'AT:b': { wert: 'unbekannt' }, 'AT:c': { wert: 'unbekannt' } });
  w('d', { wert: 'umsonst' }); assert.throws(() => livestreams(o)); fs.rmSync(o, { recursive: true });
  const echt = livestreams(new URL('../config/livestream', import.meta.url).pathname); assert.equal(echt['AT:orf1'].wert, 'gratis'); assert.ok(Object.values(echt).every((e) => e.wert !== 'unbekannt'));
});
test('Farben sind in Hell und Dunkel gut lesbar (Kontrast mindestens 4,5)', () => {
  const st = { setProperty() {} }, w = {}, ctx = { window: w, document: { documentElement: { dataset: {}, style: st }, querySelector: () => null }, localStorage: { getItem: () => null } };
  vm.runInNewContext(fs.readFileSync(new URL('../app/js/start.js', import.meta.url), 'utf8'), ctx);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hell = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const hsl = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }, misch = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
  assert.ok(Object.keys(w.TV.FARBEN).length >= 6);
  for (const [n, [, h, d, ton]] of Object.entries(w.TV.FARBEN)) {
    const fh = [255, 255, 255], fd = hsl(ton, .13, .13), lh = misch(rgb(h), fh, .15), ld = misch(rgb(d), fd, .24);
    for (const [was, a, b] of [['hell auf Fläche', rgb(h), fh], ['hell auf Grund', rgb(h), hsl(ton, .25, .97)], ['hell auf laufend', rgb(h), lh], ['Schrift auf Farbe hell', fh, rgb(h)], ['leise auf laufend hell', hsl(ton, .12, .36), lh],
      ['dunkel auf Fläche', rgb(d), fd], ['dunkel auf laufend', rgb(d), ld], ['Schrift auf Farbe dunkel', rgb('#111317'), rgb(d)], ['leise auf laufend dunkel', hsl(ton, .12, .75), ld]]) assert.ok(kontrast(a, b) >= 4.5, `${n}: ${was} ${kontrast(a, b).toFixed(2)}`);
  }
});
test('Ausgabe: Tage in österreichischer Zeit, Suche und Sport enthalten jeden Sender einmal', () => {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'aus-')), j = zeitpunkt('2026-12-27', '12:00'), p = (z, d, t) => ({ start: zeitpunkt('2026-12-27', z), ende: zeitpunkt('2026-12-27', z) + d, titel: t, unter: '', text: 'Text ' + t, kat: [], alt: false });
  const r = schreibe(o, { sender: new Map([['DE:zdf', { k: 'DE:zdf', name: 'ZDF', home: 'DE' }]]), plan: new Map([['DE:zdf', [p('23:30', 90, 'Fußball live'), p('23:30', 90, 'x')].slice(0, 1).concat({ ...p('23:59', 30, 'Danach'), start: zeitpunkt('2026-12-28', '01:00'), ende: zeitpunkt('2026-12-28', '02:00') })]]), listen: { AT: ['DE:zdf'], DE: ['DE:zdf'] }, stand: { AT: 'a', DE: 'b' } }, j);
  const l = (f) => JSON.parse(fs.readFileSync(path.join(o, f)));
  assert.deepEqual(r.index.laender.AT.tage, ['2026-12-27', '2026-12-28']); assert.equal(l('prog/AT/2026-12-27.json')['DE:zdf'][0][2], 'Fußball live'); assert.equal(l('prog/DE/2026-12-28.json')['DE:zdf'].length, 1);
  assert.equal(l('sport.json').plan.length, 1); assert.equal(l('sport.json').plan[0][4], 1); assert.equal(l('suche/DE.json').plan.length, 1); assert.equal(l('suche/AT.json').plan.length, 0);
  assert.equal(tagVon(l('sport.json').plan[0][0]), '2026-12-27'); fs.rmSync(o, { recursive: true });
});
test('Sport: Termine ohne Sender, auch über mehrere Tage und Monate', () => {
  const t = [[null, '2027-01-04', '2027-01-10', 1, 'Turnier'], [null, '2027-01-05', 0, 1, 'offen'], [500, '2027-01-05', 0, 1, 'spät'], [400, '2027-01-05', 0, 1, 'früh'], [300, '2027-01-05', 0, 2, 'andere Sportart']];
  assert.deepEqual(termineAm(t, new Set([1]), '2027-01-05').map((e) => e[4]), ['früh', 'spät', 'offen', 'Turnier']);
  assert.deepEqual(termineAm(t, new Set([1]), '2027-01-11'), []);
  assert.deepEqual([...terminTage(t, new Set([1]))].sort().length, 7); assert.equal(terminTage(t, new Set()).size, 0);
  assert.deepEqual(monateVon('2026-12-31', '2027-03-01'), ['2026-12', '2027-01', '2027-02', '2027-03']);
  const a = new Set(['a']), leer = new Set();
  assert.equal(tagArt('a', leer, leer, leer, a), 'termin'); assert.equal(tagArt('a', a, a, leer, a), 'live'); assert.equal(tagArt('a', a, leer, leer, a), 'termin'); assert.equal(tagArt('b', a, leer, leer, a), 'leer');
});
