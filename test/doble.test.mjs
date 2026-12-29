import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saeubern, vereine, lesen, schluessel } from '../job/doble.mjs';

const folge = (n, ab, name = (i) => String.fromCharCode(97 + i % 26).repeat(4 + i % 5)) => Array.from({ length: n }, (_, i) => ({ start: ab + i * 60, ende: ab + i * 60 + 60, titel: name(i), unter: '', text: '', kat: [], alt: false }));
test('dobleM: verlängert passende Sender, berichtigt einen Tag Versatz, lehnt Fremdes ab', () => {
  const b = folge(160, 0), a = b.slice(0, 50);
  let v = vereine(a, b); assert.equal(v.art, 'gleich'); assert.equal(v.plan.length, 160);
  v = vereine(a.map((p) => ({ ...p, start: p.start + 1440, ende: p.ende + 1440 })), b); assert.equal(v.art, 'tag'); assert.equal(v.plan[0].start, 0); assert.equal(v.plan[30].titel, b[30].titel);
  assert.equal(vereine(a, folge(160, 0, (i) => 'Fremd ' + i)), null);
  assert.equal(vereine(a.map((p) => ({ ...p, start: p.start + 1440, ende: p.ende + 1440 })), b, false), null); // andere Länder
});
test('dobleM: Angaben und Text getrennt, DIRECTO ist live, Sendername zugeordnet', () => {
  const s = saeubern({ start: 0, ende: 60, titel: 'DIRECTO Jornada 16: Dallas - Jacksonville T26/27 · NFL', unter: '', text: 'Deportes,F\\u00fatbol americano | 2026 | TP · Partido en directo. · País: EE. UU.', kat: [], alt: false });
  assert.deepEqual([s.titel, s.unter, s.text, s.kat], ['Jornada 16: Dallas - Jacksonville', 'NFL', 'Partido en directo.', ['Deportes', 'Fútbol americano', 'Directo']]);
  const f = saeubern({ start: 0, ende: 60, titel: 'Salon VIP', unter: 'Magazine sportif,Multisports', text: '', kat: [], alt: false }); assert.deepEqual([f.unter, f.kat], ['', ['Magazine sportif', 'Multisports']]);
  assert.deepEqual(saeubern({ titel: 'LPGA Tour', unter: 'Deportes,Golf | 2026 | TP | ★6.0/10', text: 'Resumen.', kat: [] }).kat, ['Deportes', 'Golf']);
  const da = new Set(['GB:skysportsf1', 'ES:la1']); assert.equal(schluessel('UK | Sky Sports F1', da), 'GB:skysportsf1'); assert.equal(schluessel('La 1 HD', da), 'ES:la1'); assert.equal(schluessel('PL | TVP', da), null);
  assert.throws(() => lesen('<tv></tv>', da), /nur 0 Sender/);
});
test('dobleM: ergänzt fehlende Kategorie und Beschreibung derselben Sendung', () => {
  const b = folge(80, 0).map((p) => ({ ...p, kat: ['Cine'], text: 'T' })), a = folge(40, 3), v = vereine(a, b);
  assert.equal(v.art, 'gleich'); assert.deepEqual(v.plan[0].kat, ['Cine']); assert.equal(v.plan[0].text, 'T'); assert.equal(v.plan[0].start, 3);
});
