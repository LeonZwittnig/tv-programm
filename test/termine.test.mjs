import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ortszeit, spielplan, footballTxt, rennen, usSpiele, holeTermine, QUELLEN } from '../job/termine.mjs';
import { tabellen, rein, datum, kaesten } from '../job/wikitext.mjs';
import { lies, SEITEN, titel, grossName, dartsWm } from '../job/termine-wiki.mjs';
import { saeubern, vereine, lesen, schluessel } from '../job/doble.mjs';
import { uhrzeit, tagVon } from '../app/js/zeit.js';
const seite = (n) => SEITEN.find((s) => s.seite.includes(n)), wien = (m) => `${tagVon(m)} ${uhrzeit(m)}`;

test('Ortszeiten anderer Länder ergeben die österreichische Zeit, auch rund um die Zeitumstellung', () => {
  assert.equal(wien(ortszeit('2027-01-02', '12:30', 'Europe/London')), '2027-01-02 13:30');
  assert.equal(wien(ortszeit('2027-03-28', '14:00', 'Europe/London')), '2027-03-28 15:00');
  assert.equal(wien(ortszeit('2027-03-20', '20:00', 'America/New_York')), '2027-03-21 01:00'); // USA schon Sommerzeit
  assert.equal(wien(ortszeit('2027-08-01', '9:05', 'Europe/Vienna')), '2027-08-01 09:05');
});
test('Fußball-Spielplan: mit und ohne Uhrzeit, gespielte Spiele fallen weg', () => {
  const l = spielplan({ matches: [{ round: 'Matchday 15', date: '2027-01-08', time: '20:30', team1: 'VfB Stuttgart', team2: 'FC Augsburg' }, { round: 'Matchday 34', date: '2027-05-22', team1: 'A', team2: 'B' }, { date: '2026-12-01', team1: 'A', team2: 'B', score: { ft: [1, 0] } }, { date: 'kaputt', team1: 'A', team2: 'B' }] }, 'Bundesliga', 'Europe/Berlin');
  assert.equal(l.length, 2); assert.equal(wien(l[0].min), '2027-01-08 20:30'); assert.equal(l[0].titel, 'VfB Stuttgart – FC Augsburg'); assert.equal(l[0].unter, 'Bundesliga, 15. Spieltag'); assert.equal(l[1].min, null); assert.equal(l[1].tag, '2027-05-22');
  const a = footballTxt('▪ Regular Season - 17\n  Sat Dec 19 2026\n    17:00  SK Rapid   v   LASK Linz\n  Sat Jan 23\n          Grazer AK   v   SV Ried\n', 'Bundesliga', 'Europe/Vienna');
  assert.deepEqual(a.map((e) => [e.tag, e.titel, e.unter]), [['2026-12-19', 'SK Rapid – LASK Linz', 'Bundesliga, 17. Runde'], ['2027-01-23', 'Grazer AK – SV Ried', 'Bundesliga, 17. Runde']]);
  assert.equal(uhrzeit(a[0].min), '17:00'); assert.equal(a[1].min, null);
});
test('Rennen: deutsche Namen der Einheiten, abgesagte Rennen fehlen', () => {
  const l = rennen({ races: [{ name: 'Austrian', location: 'Spielberg', sessions: { fp1: '2027-07-09T11:30:00Z', gp: '2027-07-11T13:00:00Z', unbekannt: 'x' } }, { name: 'Weg', canceled: true, sessions: { gp: '2027-07-18T13:00:00Z' } }] }, 'Formel 1', 'Formel 1');
  assert.deepEqual(l.map((e) => [e.titel, wien(e.min), e.unter]), [['Formel 1: 1. Training', '2027-07-09 13:30', 'Spielberg, Austrian Grand Prix'], ['Formel 1: Rennen', '2027-07-11 15:00', 'Spielberg, Austrian Grand Prix']]);
});
test('US-Spiele: Heimteam zuerst, Füller fallen weg, Mitternacht in New York heißt Uhrzeit offen', () => {
  const p = (ch, s, t) => `<programme start="${s} +0000" stop="${s.slice(0, 8)}235900 +0000" channel="${ch}"><title>${t}</title></programme>`;
  const l = usSpiele(`<tv>${p('NBA-Lakers', '20270102033000', 'Utah Jazz at Los Angeles Lakers')}${p('NBA-Jazz', '20270102033000', 'Utah Jazz at Los Angeles Lakers')}${p('NBA-Jazz', '20270102060000', 'Next Game: Utah Jazz at Denver')}${p('MLB-Mets', '20270220050000', 'Boston Red Sox at New York Mets')}${p('MILB-X', '20270220050000', 'A at B')}</tv>`);
  assert.deepEqual(l.map((e) => [e.titel, e.unter, e.min && wien(e.min), e.tag]), [['Los Angeles Lakers – Utah Jazz', 'NBA', '2027-01-02 04:30', '2027-01-02'], ['New York Mets – Boston Red Sox', 'MLB', null, '2027-02-20']]);
});
test('Datumsangaben aus Wikipedia', () => {
  const j = (m) => (m < 7 ? 2027 : 2026), d = (s, mo) => datum(s, j, mo);
  assert.deepEqual(d('2–3 January'), ['2027-01-02', '2027-01-03']); assert.deepEqual(d('30 January – 2 February'), ['2027-01-30', '2027-02-02']);
  assert.deepEqual(d('Dec 24'), ['2026-12-24', '2026-12-24']); assert.deepEqual(d('18 Jan 25 Jan'), ['2027-01-18', '2027-01-25']); assert.deepEqual(d('Saturday, 9 January 2027'), ['2027-01-09', '2027-01-09']);
  assert.deepEqual(datum('1–10', () => 2027, 1), ['2027-01-01', '2027-01-10']); assert.deepEqual(datum('31–4 February', () => 2027, 1), ['2027-01-31', '2027-02-04']); assert.deepEqual(datum('1–13 November', () => 2027, 10), ['2027-10-01', '2027-11-13']);
  assert.equal(d('TBA'), null); assert.equal(d('31 February'), null);
});
const SKI = `== Men ==
=== Calendar ===
{| class="wikitable"
! No. !! Date !! Venue (slope %) !! Type !! Winner
|-
| 1 || 2 January 2027 || rowspan="2" | {{flagicon|SLO}} [[Kranjska Gora Ski Resort|Kranjska Gora]]<br />([[Podkoren 3]] 59%) || GS <sub>481</sub> ||
|-
| 2 || nowrap|3 January 2027 || SL <sub>567</sub> ||
|-
| 3 || <s>4 January 2027</s> || Abgesagt || SL ||
|-
| colspan="5" | 61st FIS World Cup Overall (25 October 2026 – 21 March 2027)
|}`;
test('Tabellen: verbundene Zellen, Vorlagen und Verweise, abgesagte Rennen', () => {
  assert.deepEqual(lies(seite('Alpine'), SKI, [2026, 2027]).map((e) => [e.tag, e.art, e.titel, e.unter]), [['2027-01-02', 'Ski Alpin', 'Ski-Weltcup Herren: Riesenslalom', 'Kranjska Gora'], ['2027-01-03', 'Ski Alpin', 'Ski-Weltcup Herren: Slalom', 'Kranjska Gora']]);
  assert.equal(rein("'''[[Wien|Vienna]]'''<ref name=\"a\">x</ref> {{nowrap|[[A (b)|A]]}} &amp; 9{{nbsp}}Jan {{Start date|2027|1|19|df=y}}"), 'Vienna A & 9 Jan 19 jan 2027');
  assert.equal(rein('<img src=x onerror=alert(1)>Text'), 'Text'); assert.equal(tabellen('{| \n! kaputt').length, 0);
});
test('Spielkästen: Zeiten mit Zone, gespielte und noch offene Spiele', () => {
  const t = `===Quarter-finals===\n{{football box\n|date={{Start date|2027|2|9|df=y}}\n|time=20:45\n|team1=[[Holstein Kiel]]\n|score=\n|team2=[[VfB Stuttgart]]\n}}\n{{football box\n|date=1 December 2026\n|time=20:45\n|team1=A B\n|score=2–1\n|team2=C D\n}}\n===Final===\n{{football box\n|date=29 May 2027\n|time=\n|team1=Winner SF1\n|score=\n|team2=Winner SF2\n}}`;
  assert.equal(kaesten(t).length, 3);
  assert.deepEqual(lies(seite('DFB'), t, [2026, 2027]).map((e) => [e.tag, e.min && uhrzeit(e.min), e.titel, e.unter]), [['2027-02-09', '20:45', 'Holstein Kiel – VfB Stuttgart', 'DFB-Pokal, Viertelfinale'], ['2027-05-29', null, 'DFB-Pokal: Finale', 'Teilnehmer noch offen']]);
  const r = `==Fixtures==\n{{rugbybox\n|date=13 March 2027\n|time=20:10 [[Greenwich Mean Time|GMT]]\n|team1={{ru-rt|IRE}}\n|score=\n|team2={{ru|FRA}}\n}}`;
  assert.deepEqual(lies(seite('Six'), r, [2027]).map((e) => [wien(e.min), e.titel]), [['2027-03-13 21:10', 'Irland – Frankreich']]);
  assert.deepEqual(dartsWm('|title=Friday, 1 January 2027\n|+ Afternoon session (12:30 [[GMT]])').map((e) => [wien(e.min), e.titel]), [['2027-01-01 13:30', 'Darts-WM']]);
});
test('Große Bewerbe tragen deutsche Namen, Unbekanntes bleibt wie in der Quelle', () => {
  assert.equal(grossName("World Men's Curling Championship"), 'Weltmeisterschaft: Curling (Herren)'); assert.equal(grossName('Acrobatic Gymnastics European Championships'), 'Europameisterschaft: Akrobatikturnen'); assert.equal(grossName('FIS Alpine World Ski Championships'), 'Alpine Ski-Weltmeisterschaft'); assert.equal(grossName('Boston Marathon'), 'Boston Marathon');
  assert.ok(titel('2026-12-27').has('2027 UCI World Tour')); assert.ok(titel('2026-12-27').has('2026–27 Biathlon World Cup')); assert.ok(titel('2027-02-10').has('2026–27 Biathlon World Cup')); assert.ok(titel('2027-06-01').has('2027–28 Biathlon World Cup'));
});
test('Fällt eine Terminquelle aus oder bricht sie ein, gilt ihr letzter Stand', async () => {
  const lager = {}, jetztMs = Date.parse('2026-12-27T12:00:00Z'), alt = { ...QUELLEN }, viele = Array.from({ length: 10 }, (_, i) => ({ tag: `2027-01-1${i}`, min: null, art: 'Darts', titel: 'T' + i, unter: '' }));
  const los = async (l, stunden) => { const fehler = []; for (const k of Object.keys(QUELLEN)) delete QUELLEN[k]; QUELLEN.x = { name: 'X', url: 'https://x.test', lizenz: '', alter: 5, hole: async () => { if (!l) throw new Error('weg'); return l; } }; const r = await holeTermine({ hole: null, liesStand: (n) => lager[n], schreibStand: (n, o) => { lager[n] = o; }, jetztMs: jetztMs + stunden * 36e5, log() {}, fehler }); return { r, fehler }; };
  try {
    let e = await los([...viele, { tag: '2026-12-01', min: null, titel: 'vorbei' }, { tag: '2029-01-01', min: null, titel: 'zu weit' }], 0); assert.equal(e.r.plan.length, 10); assert.equal(e.r.plan[0].q, 0);
    e = await los([], 1); assert.equal(e.r.plan.length, 10); assert.equal(e.fehler.length, 0); // noch frisch: keine Abfrage
    e = await los(viele.slice(0, 2), 6); assert.equal(e.r.plan.length, 10); assert.match(e.fehler[0], /nur noch 2/);
    e = await los(null, 12); assert.equal(e.r.plan.length, 10); assert.equal(e.r.quellen[0].stand, '2026-12-27T12:00:00.000Z'); assert.equal(e.fehler.length, 1);
  } finally { delete QUELLEN.x; Object.assign(QUELLEN, alt); }
});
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
