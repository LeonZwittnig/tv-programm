import test from 'node:test';
import assert from 'node:assert/strict';
import { Suchindex, abstand, norm } from '../app/js/text.js';
const T = ['Formula 1: Abu Dhabi Grand Prix', 'Fórmula 1: Gran Premio de España', 'Formel 1 - Das Rennen', 'Tatort', 'Fußball: ÖFB-Cup', 'Élysée, dans les coulisses', 'Premier League Soccer', 'The Lord of the Rings', 'Bares für Rares', 'FIA Formula 1 World Championship', 'Die Simpsons', 'UEFA Champions League', 'Ligue des Champions : PSG', 'Zeit im Bild', 'Four Hills Tournament', '1000 Wege'];
const i = new Suchindex(T);
const alle = (q) => { const r = i.suche(q); return [...r.genau, ...r.aehnlich].map((n) => T[n]); };
const hat = (q, ...soll) => { const r = alle(q); for (const t of soll) assert.ok(r.includes(t), `"${q}" findet "${t}" nicht, nur: ${r.join(' | ')}`); };

test('Andere Sprachversionen', () => {
  hat('Formel 1', T[0], T[1], T[2], T[9]); hat('formula one', T[2]); hat('F1', T[0]); hat('Formel1', T[0]);
  hat('Champions League', T[11], T[12]); hat('Herr der Ringe', T[7]); hat('Vierschanzentournee', T[14]); hat('Fussball', T[4], T[6]);
});
test('Akzente und Umlaute fehlen', () => { hat('elysee', T[5]); hat('bares fur rares', T[8]); hat('formula 1 espana', T[1]); hat('fußball', T[4]); });
test('Tippfehler', () => { hat('Tatrot', 'Tatort'); hat('Tatotr', 'Tatort'); hat('Simsons', 'Die Simpsons'); hat('Formal 1', T[0], T[2]); hat('Premir Leage', T[6]); hat('Zeit im Blid', T[13]); hat('Champons League', T[11]); });
test('Genaue Treffer sind von ähnlichen getrennt', () => { const r = i.suche('Tatort'); assert.deepEqual([...r.genau], [3]); });
test('Formel 1 findet nicht alles mit einer 1', () => assert.ok(!alle('Formel 1').includes('1000 Wege') && !alle('Formel 1').includes('Tatort')));
test('Unsinn und zu kurze Eingaben ergeben nichts', () => { assert.deepEqual(alle('xqzwv'), []); assert.deepEqual(alle('a'), []); assert.deepEqual(alle('  '), []); });
test('Teilwörter', () => hat('bild', T[13]));
test('Abstand', () => { assert.equal(abstand('tatort', 'tatrot', 2), 1); assert.equal(abstand('abc', 'abcdef', 2), 3); assert.equal(norm('Größe & Œuvre'), 'grosse oeuvre'); });
