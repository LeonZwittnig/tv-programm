import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { xmlZeit, entziffern, sendungen, sender } from '../job/xmltv.mjs';
import { lade, werteAus, fuehreZusammen, lauf } from '../job/abruf.mjs';
import { inListe, senderAus, kurz, zoneFalsch, PFLICHT } from '../job/sender.mjs';
import { ordne } from '../job/ausgabe.mjs';
import * as blue from '../job/blue.mjs';
import { zeitpunkt, uhrzeit } from '../app/js/zeit.js';

const JETZT = zeitpunkt('2026-12-27', '12:00');
const x = (m) => new Date(m * 60000).toISOString().replace(/\D/g, '').slice(0, 14) + ' +0000';
const prog = (ch, start, dauer, titel, mehr = '') => `<programme channel="${ch}" start="${x(start)}" stop="${x(start + dauer)}"><title lang="de">${titel}</title>${mehr}</programme>`;
const AT = ['ORF.1.at|ORF 1', 'ORF.2.at|ORF 2', 'ORF.3.at|ORF 3', 'ORF.SPORT.at|ORF SPORT', 'SERVUS.TV.at|SERVUS TV', 'ATV.at|ATV', 'PULS.4.at|PULS 4'];
const datei = (liste, titel = 'Sendung') => `<?xml version="1.0"?><tv>${liste.map((c) => { const [id, n] = c.split('|'); return `<channel id="${id}"><display-name lang="de">${n}</display-name></channel>`; }).join('')}${liste.map((c) => prog(c.split('|')[0], JETZT, 60, titel) + prog(c.split('|')[0], JETZT + 60, 60, titel + ' 2')).join('')}</tv>`;

test('XMLTV-Zeiten mit Zone, ohne Zone und mit negativer Zone', () => {
  assert.equal(xmlZeit('20261227201500 +0100'), Date.UTC(2026, 11, 27, 19, 15) / 60000);
  assert.equal(xmlZeit('20261227201500'), Date.UTC(2026, 11, 27, 20, 15) / 60000);
  assert.equal(xmlZeit('20261227200000 -0500'), Date.UTC(2026, 11, 28, 1, 0) / 60000);
  assert.ok(Number.isNaN(xmlZeit('kaputt')));
});
test('Text wird nur als Text gelesen', () => {
  assert.equal(entziffern('Tom &amp; Jerry &#39;x&#x27;'), "Tom & Jerry 'x'");
  assert.equal(entziffern('<![CDATA[<b>fett</b> & so]]>'), '<b>fett</b> & so');
  assert.equal(entziffern('&amp;quot;Mehr&amp;quot;\\n\\nZeile'), '"Mehr" Zeile');
  assert.equal(entziffern('a\u202Eb\u0000c'), 'a b c');
});
test('Unvollständige Sendungen und abgeschnittene Dateien stören nicht', () => {
  const xml = '<tv>' + prog('a', JETZT, 30, 'Gut') + '<programme channel="a" start="x" stop="y"><title>Ohne Zeit</title></programme>' + prog('a', JETZT, 30, '') + '<programme channel="a" start="2026';
  assert.deepEqual([...sendungen(xml)].map((s) => s.titel), ['Gut']);
  assert.deepEqual([...sender('<channel id="q"/>')], [{ id: 'q', name: 'q' }]);
});
test('Senderregeln: Pflichtsender, falscher Name, Zeitversatz-Kanäle', () => {
  assert.deepEqual(AT.map((c) => senderAus('AT', ...c.split('|')).k).sort(), [...PFLICHT].sort());
  assert.equal(senderAus('AT', 'ORF.SPORT1+.at', 'ORF SPORT1+').name, 'SPORT1+');
  assert.equal(senderAus('AT', 'ZDF.at', 'ZDF').k, senderAus('DE', 'ZDF.de', 'ZDF').k);
  assert.equal(senderAus('GB', 'ITV1+1.uk', 'ITV1+1.uk'), null);
  assert.equal(senderAus('US', 'HBO.(Pacific).us2', ''), null);
  assert.equal(kurz('Rai 1 HD'), kurz('Rai1'));
});
test('Französische Einträge mit falscher Zone werden korrigiert', () => {
  assert.ok(zoneFalsch('FR', 'France.2..fr', '+0100')); assert.ok(!zoneFalsch('FR', 'M6.fr', '+0100')); assert.ok(!zoneFalsch('FR', 'T18...fr', '+0000'));
  const [s] = sendungen('<programme channel="France.2..fr" start="20261228190000 +0100" stop="20261228195500 +0100"><title>Journal</title></programme>', undefined, (c, z) => zoneFalsch('FR', c, z));
  assert.equal(uhrzeit(s.start), '20:00');
});
test('Doppelte und überlappende Sendungen werden bereinigt', () => {
  const l = ordne([{ start: 0, ende: 60, titel: 'A' }, { start: 0, ende: 30, titel: 'A2' }, { start: 50, ende: 90, titel: 'B' }]);
  assert.deepEqual(l.map((s) => [s.titel, s.start, s.ende]), [['A', 0, 50], ['B', 50, 90]]);
});
test('Fehlen Pflichtsender, gilt die Datei als fehlerhaft', () => {
  assert.throws(() => werteAus('AT', datei(AT.slice(1)), JETZT), /Pflichtsender fehlen: AT:orf1/);
  assert.throws(() => werteAus('AT', datei(AT), JETZT + 5000), /nur 0 Sender/);
  assert.equal(Object.keys(werteAus('AT', datei(AT), JETZT).plan).length, 7);
});
test('lade: drei Versuche, dann Fehler', async () => {
  let n = 0;
  assert.equal(await lade('https://a.test/', { pause: 0, fetchFn: async () => (++n < 3 ? { ok: false, status: 500 } : { ok: true, text: async () => 'da' }) }), 'da');
  await assert.rejects(lade('https://a.test/', { pause: 0, fetchFn: async () => ({ ok: false, status: 404 }) }), /a\.test: HTTP 404/);
});
test('Schlägt ein Abruf fehl, bleiben die letzten gültigen Daten und ihr Stand', async () => {
  const wurzel = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-'));
  const gut = async (u) => { if (!u.includes('_AT1')) throw new Error('weg'); return { daten: zlib.gzipSync(datei(AT, 'Erste Fassung')), datum: null }; };
  const eins = await lauf({ wurzel, hole: gut, jetztMs: JETZT * 60000, log() {}, blueAktiv: false });
  assert.equal(eins.fehler.length, 12); // 7 Länder, dobleM, 4 Terminquellen
  const zwei = await lauf({ wurzel, hole: async () => { throw new Error('Quelle weg'); }, jetztMs: (JETZT + 30) * 60000, log() {}, blueAktiv: false });
  assert.equal(zwei.index.laender.AT.stand, eins.index.laender.AT.stand);
  assert.match(fs.readFileSync(path.join(wurzel, 'dist/daten/prog/AT/2026-12-27.json'), 'utf8'), /Erste Fassung/);
  // Kaputte Antwort (kein gzip) zählt auch als Fehler.
  const drei = await lauf({ wurzel, hole: async () => ({ daten: Buffer.from('<html>Fehler</html>'), datum: null }), jetztMs: (JETZT + 40) * 60000, log() {}, blueAktiv: false });
  assert.equal(drei.index.laender.AT.stand, eins.index.laender.AT.stand);
  fs.rmSync(wurzel, { recursive: true });
});
test('Ist die Datei der Quelle veraltet, gilt deren Datum als Stand', async () => {
  const wurzel = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-'));
  const datum = new Date(JETZT * 60000 - 40 * 36e5).toUTCString();
  const e = await lauf({ wurzel, hole: async (u) => { if (!u.includes('_AT1')) throw new Error('weg'); return { daten: zlib.gzipSync(datei(AT)), datum }; }, jetztMs: JETZT * 60000, log() {}, blueAktiv: false });
  assert.equal(Date.parse(e.index.laender.AT.stand), Date.parse(datum));
  fs.rmSync(wurzel, { recursive: true });
});
test('Ohne jede Quelle und ohne alten Stand bricht der Lauf ab', async () => {
  const wurzel = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-'));
  await assert.rejects(lauf({ wurzel, hole: async () => { throw new Error('weg'); }, log() {}, blueAktiv: false }), /Keine Daten/);
  fs.rmSync(wurzel, { recursive: true });
});
test('blue TV: Platzhalter fallen weg, Zuordnung wird geprüft, Daten werden nur angehängt', () => {
  const b = (t, h) => ({ Kind: 'Broadcast', Content: { Description: { Title: t } }, Availabilities: [{ AvailabilityStart: `2027-01-04T${h}:00:00Z`, AvailabilityEnd: `2027-01-04T${h}:30:00Z` }] });
  const l = blue.lesen({ Nodes: { Items: [{ Identifier: '1', Content: { Nodes: { Items: [b('Programm wird noch angekündigt', '10'), b('Non annunciato', '11'), b('Zeit im Bild', '18')] } } }] } });
  assert.deepEqual(l['1'].map((s) => s.titel), ['Zeit im Bild']);
  const m = blue.zuordnen([{ Title: 'ORF 1', Identifier: 9, Visibility: 'Visible', Languages: ['de'] }, { Title: 'Eurosport 1 F', Identifier: 8, Visibility: 'Visible', Languages: ['fr'] }], new Set(['AT:orf1', 'FR:eurosport1', 'DE:eurosport1']));
  assert.deepEqual([...m], [['AT:orf1', '9'], ['FR:eurosport1', '8']]);
  const a = Array.from({ length: 6 }, (_, i) => ({ start: i * 60, ende: i * 60 + 60, titel: 'Folge ' + 'abcdef'[i].repeat(4), unter: '' }));
  assert.equal(blue.gleichheit(a, a), 1);
  assert.equal(blue.gleichheit(a, a.map((s) => ({ ...s, titel: 'Anderes' }))), 0);
  const n = blue.anhaengen(a, [{ start: 300, ende: 360, titel: 'alt' }, { start: 355, ende: 400, titel: 'neu' }]);
  assert.equal(n.length, 7); assert.deepEqual([n[6].titel, n[6].start], ['neu', 360]);
});
test('blue TV mit falschem Programm wird abgelehnt', () => {
  const s = werteAus('AT', datei(AT), JETZT); s.stand = 'x';
  const lang = Array.from({ length: 8 }, (_, i) => ({ start: JETZT + i * 60, ende: JETZT + i * 60 + 60, titel: 'Programm ' + i, unter: '', text: '' }));
  s.plan['AT:orf1'] = lang.slice(0, 5);
  const gut = fuehreZusammen({ AT: s }, { stand: 'b', plan: { 'AT:orf1': lang } }, JETZT);
  assert.equal(gut.plan.get('AT:orf1').length, 8);
  const schlecht = fuehreZusammen({ AT: s }, { stand: 'b', plan: { 'AT:orf1': lang.map((p) => ({ ...p, titel: 'Fremdes' })) } }, JETZT);
  assert.equal(schlecht.plan.get('AT:orf1').length, 5);
});
test('Österreichische Liste: enthält auch die deutschen Sender von Sky und DAZN', () => {
  assert.ok(inListe('AT', 'DE', 'DE', 'DE:skysportbundesliga1') && inListe('AT', 'DE', 'DE', 'DE:dazn1') && inListe('AT', 'AT', 'DE', 'DE:zdf') && inListe('DE', 'DE', 'DE', 'DE:wdr'));
  assert.ok(!inListe('AT', 'DE', 'DE', 'DE:hamburg1') && !inListe('AT', 'GB', 'GB', 'GB:skysportsf1') && !inListe('DE', 'AT', 'AT', 'AT:orf1') && !inListe('CH', 'DE', 'DE', 'DE:dazn1'));
});
test('Bittet der Server um Geduld, wartet der Abruf. Eine fehlende Datei fragt er nur einmal ab.', async () => {
  let n = 0; const start = Date.now();
  await lade('https://a.test/', { pause: 0, fetchFn: async () => (++n < 2 ? { ok: false, status: 429, headers: new Headers({ 'retry-after': '1' }) } : { ok: true, text: async () => 'da' }) });
  assert.ok(Date.now() - start >= 950);
  n = 0; await assert.rejects(lade('https://a.test/', { pause: 0, fetchFn: async () => { n++; return { ok: false, status: 404, headers: new Headers() }; } }), /404/); assert.equal(n, 1);
});
