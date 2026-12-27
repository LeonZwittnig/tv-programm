import test from 'node:test';
import assert from 'node:assert/strict';
import { zeitpunkt, uhrzeit, tagVon, tagPlus, tagName, standText } from '../app/js/zeit.js';

test('Winterzeit und Sommerzeit', () => {
  assert.equal(zeitpunkt('2026-12-27', '20:15'), Date.UTC(2026, 11, 27, 19, 15) / 60000);
  assert.equal(zeitpunkt('2027-07-01', '20:15'), Date.UTC(2027, 6, 1, 18, 15) / 60000);
});
test('Umstellung auf Sommerzeit (28.3.2027): der Tag hat 23 Stunden, 02:30 gibt es nicht', () => {
  const a = zeitpunkt('2027-03-28'), b = zeitpunkt('2027-03-29');
  assert.equal(b - a, 23 * 60);
  assert.equal(uhrzeit(a + 119), '01:59'); assert.equal(uhrzeit(a + 120), '03:00');
  assert.equal(uhrzeit(zeitpunkt('2027-03-28', '02:30')), '03:30');
  assert.equal(uhrzeit(zeitpunkt('2027-03-28', '20:15')), '20:15');
  assert.equal(uhrzeit(zeitpunkt('2027-03-28', '03:00')), '03:00');
});
test('Umstellung auf Winterzeit (31.10.2027): der Tag hat 25 Stunden', () => {
  const a = zeitpunkt('2027-10-31'), b = zeitpunkt('2027-11-01');
  assert.equal(b - a, 25 * 60);
  assert.equal(uhrzeit(a + 150), '02:30'); assert.equal(uhrzeit(a + 210), '02:30'); assert.equal(uhrzeit(a + 240), '03:00');
  for (const z of ['00:00', '01:30', '02:00', '06:00', '20:15', '22:00']) assert.equal(uhrzeit(zeitpunkt('2027-10-31', z)), z);
});
test('Alle Hauptzeiten stimmen an jedem Tag eines Jahres', () => {
  for (let t = '2027-01-01'; t < '2028-01-01'; t = tagPlus(t, 1)) for (const z of ['00:00', '06:00', '12:00', '18:00', '20:15', '22:00']) {
    const m = zeitpunkt(t, z); assert.equal(uhrzeit(m), z, t); assert.equal(tagVon(m), t);
  }
});
test('Mitternacht gehört zum neuen Tag', () => {
  assert.equal(tagVon(zeitpunkt('2026-12-31', '23:59')), '2026-12-31');
  assert.equal(tagVon(zeitpunkt('2026-12-31', '23:59') + 1), '2027-01-01');
  assert.equal(tagPlus('2026-12-31', 1), '2027-01-01'); assert.equal(tagPlus('2028-02-28', 1), '2028-02-29');
});
test('Tagesnamen und Stand', () => {
  assert.equal(tagName('2026-12-27', '2026-12-27'), 'Heute, 27. Dezember');
  assert.equal(tagName('2026-12-28', '2026-12-27'), 'Morgen, 28. Dezember');
  assert.equal(tagName('2026-12-30', '2026-12-27'), 'Mi, 30. Dezember');
  assert.equal(standText('2026-12-27T17:05:00Z'), '27.12.2026, 18:05 Uhr');
});
