// Welche Wikipedia-Seiten Termine liefern und wie sie zu lesen sind.
import { tabellen, kaesten, rein, datum } from './wikitext.mjs';
import { tagVon, tagPlus } from '../app/js/zeit.js';
import { ortszeit } from './termine.mjs';

const LAND = { ALG: 'Algerien', ANG: 'Angola', ARG: 'Argentinien', AUS: 'Australien', AUT: 'Österreich', BEL: 'Belgien', BIH: 'Bosnien-Herzegowina', BHR: 'Bahrain', BLR: 'Belarus', BRA: 'Brasilien', CAN: 'Kanada', CHI: 'Chile', CHN: 'China', CPV: 'Kap Verde', CRO: 'Kroatien', CUB: 'Kuba', CZE: 'Tschechien', DEN: 'Dänemark', EGY: 'Ägypten', ENG: 'England', ESP: 'Spanien', EST: 'Estland', FAR: 'Färöer', FRO: 'Färöer', FIN: 'Finnland', FRA: 'Frankreich', GBR: 'Großbritannien', GEO: 'Georgien', GER: 'Deutschland', GRE: 'Griechenland', GUI: 'Guinea', HUN: 'Ungarn', IRE: 'Irland', IRL: 'Irland', ISL: 'Island', ISR: 'Israel', ITA: 'Italien', JPN: 'Japan', KAZ: 'Kasachstan', KOR: 'Südkorea', KSA: 'Saudi-Arabien', KUW: 'Kuwait', LAT: 'Lettland', LTU: 'Litauen', LUX: 'Luxemburg', MAR: 'Marokko', MKD: 'Nordmazedonien', MNE: 'Montenegro', NED: 'Niederlande', NOR: 'Norwegen', NZL: 'Neuseeland', POL: 'Polen', POR: 'Portugal', QAT: 'Katar', ROU: 'Rumänien', RSA: 'Südafrika', RUS: 'Russland', SCO: 'Schottland', SLO: 'Slowenien', SRB: 'Serbien', SUI: 'Schweiz', SVK: 'Slowakei', SWE: 'Schweden', TUN: 'Tunesien', TUR: 'Türkei', UKR: 'Ukraine', URU: 'Uruguay', URY: 'Uruguay', USA: 'USA', WAL: 'Wales' };
// Ländernamen auf Deutsch, aus den Listen von Node
const EN = new Map([['United States', 'USA'], ['US', 'USA'], ['UAE', 'Vereinigte Arabische Emirate'], ['England', 'England'], ['Scotland', 'Schottland'], ['Wales', 'Wales'], ['Northern Ireland', 'Nordirland'], ['Turkey', 'Türkei'], ['Czech Republic', 'Tschechien'], ['Hong Kong', 'Hongkong'], ['Georgia', 'Georgia']]);
{ const en = new Intl.DisplayNames(['en'], { type: 'region' }), de = new Intl.DisplayNames(['de'], { type: 'region' }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b), n = en.of(c); if (n !== c && !EN.has(n)) EN.set(n, de.of(c)); } }
/** "Melbourne, Australia" -> "Melbourne, Australien". Ein doppelter Name ("Hongkong, Hongkong") steht einmal. */
const ort = (s) => [...new Set(s.split(/,\s*/).map((x) => EN.get(x.trim()) || x.trim()))].filter(Boolean).join(', ');
const VEREIN = { 'Bayern Munich': 'Bayern München', 'Inter Milan': 'Inter Mailand', 'AC Milan': 'AC Mailand', Milan: 'AC Mailand', 'Red Star Belgrade': 'Roter Stern Belgrad', 'Sparta Prague': 'Sparta Prag', 'Slavia Prague': 'Slavia Prag', 'AEK Athens': 'AEK Athen', 'Club Brugge': 'Club Brügge', Copenhagen: 'Kopenhagen', 'Sporting CP': 'Sporting Lissabon', Roma: 'AS Rom', Napoli: 'SSC Neapel', Lazio: 'Lazio Rom' };
const land = (c) => LAND[c] || c, r = (c) => rein(c?.text ?? c ?? '', land);
const DE = [[/\bquarter-?finals?\b/i, 'Viertelfinale'], [/\bsemi-?finals?\b/i, 'Halbfinale'], [/\bround of 16\b/i, 'Achtelfinale'], [/\bround of 32\b/i, 'Sechzehntelfinale'], [/\b(third|bronze)[ -](place|medal)( game| match| play-?off)?\b/i, 'Spiel um Platz 3'], [/\bfinals?\b/i, 'Finale'], [/\bmatchday (\d+)/i, '$1. Spieltag'], [/\bround (\d+)/i, '$1. Runde'], [/^(\d+)(st|nd|rd|th) round/i, '$1. Runde'], [/\bfirst round\b/i, '1. Runde'], [/\bsecond round\b/i, '2. Runde'], [/\bgroup ([A-Z]+)\b/i, 'Gruppe $1']];
const deutsch = (s, l = DE) => l.reduce((t, [a, b]) => t.replace(a, b), s);
const kurzOrt = (s) => s.replace(/\s*[(\[].*$/s, '').replace(/^Garmisch-Pa\S*/, 'Garmisch-Partenkirchen').trim();
const DISZ = { individual: 'Einzel', sprint: 'Sprint', pursuit: 'Verfolgung', 'mass start': 'Massenstart', relay: 'Staffel', 'mixed relay': 'Mixed-Staffel', 'single mixed relay': 'Single-Mixed-Staffel', 'two-man': 'Zweierbob Herren', 'four-man': 'Viererbob', monobob: 'Monobob', 'two-woman': 'Zweierbob Damen', men: 'Herren', women: 'Damen', 'mixed team': 'Mixed-Team', 'team pursuit': 'Teamverfolgung', 'team sprint': 'Teamsprint' };

/** Liest Tabellen. wahl: {ueber, spalten: {name: regex}, zeile(z, t) => {titel, unter, von?, bis?} | null}; Spalte datum ist Pflicht. */
export function ausTabellen(text, { ueber, spalten, zeile, nurErste }, jahrVon) {
  const aus = [];
  for (const t of tabellen(text)) {
    const u = t.ueber.join(' / '); if (ueber && !ueber.test(u)) continue;
    const kopf = t.findIndex((z, i) => i < 3 && Object.values(spalten).every((re) => z.some((c) => c && re.test(r(c))))); if (kopf < 0) continue;
    const nr = Object.fromEntries(Object.entries(spalten).map(([n, re]) => [n, t[kopf].findIndex((c) => c && re.test(r(c)))])), namen = t[kopf].map(r);
    const monat = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].indexOf(t.ueber.at(-1)?.toLowerCase()) + 1;
    for (const z of t.slice(kopf + 1)) {
      if (z.every((c) => !c || c.kopf) && z.filter(Boolean).length > 1 && !z.some((c) => c && datum(r(c), jahrVon, 0))) continue;
      const roh = z.map((c) => c?.text || '').join(' ');
      if (/<s>|<del>|\bcancell?ed\b|\bpostponed\b/i.test(roh)) continue;
      if (z[nr.datum]?.c > 2 || /\bworld championships?\b/i.test(roh) && spalten.was) continue;
      const d = z[nr.datum] && datum(r(z[nr.datum]), (m) => jahrVon(m) - (monat === 1 && m === 12 ? 1 : 0), monat); if (!d) continue;
      const g = (n) => r(z[nr[n]]), e = zeile({ g, roh: (n) => z[nr[n]], punkte: () => namen.map((n, i) => (/^[●•✓]|^m|^w/.test(r(z[i])) ? DISZ[n.toLowerCase().replace(/ ?\/.*$/, '').trim()] || null : null)).filter(Boolean), d }, u);
      if (e) aus.push({ tag: e.von || d[0], bis: e.bis || (d[1] > (e.von || d[0]) ? d[1] : undefined), min: null, ...e, von: undefined });
    }
    if (nurErste) break;
  }
  return aus.map(({ von, ...e }) => e);
}
/** Liest Spielkästen. */
export function ausKaesten(text, { name, zone = 'Europe/Vienna' }, jahrVon) {
  const aus = [];
  for (const k of kaesten(text)) {
    const d = datum(rein(k.date, land), jahrVon), z = rein(k.time || '', land), m = /(\d{1,2})[:.](\d\d)\s*([ap]\.?m)?/i.exec(z);
    if (!d || /\d\s*[–:-]\s*\d/.test(rein(k.score || '')) || /postponed|cancell?ed/i.test(k.score || '')) continue;
    let min = null;
    if (m) {
      const h = m[3] ? (+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0) : +m[1], fest = /UTC\s*([+−-])\s*(\d+)/.exec(z);
      const v = fest ? (fest[1] === '+' ? 60 : -60) * fest[2] : /\b(GMT|WET)\b/.test(z) ? 0 : /\b(BST|IST|WEST|CET)\b/.test(z) ? 60 : /\b(CEST|EET)\b/.test(z) ? 120 : /\bEEST\b/.test(z) ? 180 : null;
      const zeit = `${String(h).padStart(2, '0')}:${m[2]}`;
      if (h < 24) min = v === null ? ortszeit(d[0], zeit, zone) : Date.parse(`${d[0]}T${zeit}:00Z`) / 6e4 - v;
    }
    const team = (x) => { const t = rein(x || '', land).replace(/\s*\(\d\)$/, ''); return VEREIN[t] || t; }, a = team(k.team1), b = team(k.team2), fertig = (t) => t.length > 1 && !/\b(winner|loser|runner|TBD|TBA|unbekannt)\b|^[WL]?(SF|QF|R\d+|M)?\d+$|^[A-Z]?\d[A-Z]?\d?$/i.test(t), runde = / vs\.? /.test(k.ueber) ? '' : deutsch(k.ueber || '');
    aus.push({ tag: min ? tagVon(min) : d[0], min, titel: fertig(a) && fertig(b) ? `${a} – ${b}` : `${name}: ${runde || 'Spiel'}`, unter: fertig(a) && fertig(b) ? `${name}${runde ? `, ${runde}` : ''}` : 'Teilnehmer noch offen' });
  }
  // Mehrere noch offene Spiele zur gleichen Zeit zählen einmal.
  return [...new Map(aus.map((e) => [[e.tag, e.min, e.titel].join(), e])).values()];
}
/** Sessions der Darts-WM. */
export function dartsWm(text) {
  const aus = []; let tag = null;
  for (const z of text.split('\n')) {
    let m;
    if (/title\s*=/.test(z) && (m = /(\d{1,2} [A-Z][a-z]+ \d{4})/.exec(z))) { tag = datum(m[1], () => 0)?.[0]; continue; }
    if (tag && (m = /^\|\+.*?(Morning|Afternoon|Evening) session \((\d{1,2}:\d\d)/.exec(z))) { const t = ortszeit(tag, m[2], 'Europe/London'); aus.push({ tag: tagVon(t), min: t, titel: 'Darts-WM', unter: `London, ${{ Morning: 'Vormittag', Afternoon: 'Nachmittag', Evening: 'Abend' }[m[1]]}` }); }
  }
  return aus;
}
const ALPIN = { DH: 'Abfahrt', SG: 'Super-G', GS: 'Riesenslalom', SL: 'Slalom', PGS: 'Parallel-Riesenslalom', PSL: 'Parallelslalom', TC: 'Teamkombination', AC: 'Kombination' };
const SPORTARTEN_ENG = [
  [/ski jumping/i, 'Skispringen'], [/nordic combined/i, 'Nordische Kombination'], [/biathlon/i, 'Biathlon'], [/cross-country|nordic skiing/i, 'Langlauf'], [/freestyle|snowboard/i, 'Snowboard & Freestyle'], [/alpine/i, 'Ski Alpin'], [/ski mountaineering/i, 'Skibergsteigen'], [/ice hockey/i, 'Eishockey'], [/figure skating|synchronized skating/i, 'Eiskunstlauf'], [/speed skating/i, 'Eisschnelllauf'], [/bobsleigh|luge|skeleton/i, 'Bob & Rodeln'], [/curling/i, 'Curling'],
  [/american football|canadian football/i, 'American Football'], [/beach volleyball/i, 'Beachvolleyball'], [/volleyball/i, 'Volleyball'], [/^basketball/i, 'Basketball'], [/beach soccer|futsal/i, 'Beachsoccer & Futsal'], [/handball/i, 'Handball'], [/auto racing/i, 'Motorsport'], [/cycl|bmx|mountain bike/i, 'Radsport'], [/table tennis/i, 'Tischtennis'], [/badminton|squash/i, 'Badminton & Squash'], [/^golf/i, 'Golf'], [/snooker/i, 'Snooker & Billard'], [/boxing/i, 'Boxen'], [/wrestling|judo|karate|taekwondo|fencing|martial/i, 'Kampfsport'], [/rugby/i, 'Rugby'], [/cricket/i, 'Cricket'], [/baseball|softball/i, 'Baseball & Softball'], [/^athletics|marathon/i, 'Leichtathletik'], [/triathlon/i, 'Triathlon'], [/aquatics|swimming|rowing|paddle|canoe|diving|water polo/i, 'Schwimmen & Wassersport'], [/sailing/i, 'Segeln'], [/gymnastics/i, 'Turnen'], [/horse|equestrian/i, 'Pferdesport'], [/hockey/i, 'Hockey'], [/climbing/i, 'Klettern'], [/association football/i, 'Fußball'], [/./, 'Weiterer Sport'],
];
const GROSS = [[/^FIS Alpine World Ski Championships.*/, 'Alpine Ski-Weltmeisterschaft'], [/^FIS Nordic World Ski Championships.*/, 'Nordische Ski-Weltmeisterschaft'], [/^Biathlon World Championships.*/, 'Biathlon-Weltmeisterschaft'], [/^IBSF World Championships.*/, 'Bob- und Skeleton-Weltmeisterschaft'], [/^IBSF European Championships.*/, 'Bob- und Skeleton-Europameisterschaft'], [/^FIL World Luge Championships/, 'Rodel-Weltmeisterschaft'], [/^FIL European Luge Championships/, 'Rodel-Europameisterschaft'], [/^FIS Freestyle Ski and Snowboarding World Championships.*/, 'Freestyle- und Snowboard-Weltmeisterschaft'], [/^UEFA (.*) final$/, 'UEFA $1: Finale'], [/^FIFA Women's World Cup/, 'Fußball-Weltmeisterschaft der Frauen'], [/^World Ice Hockey Championships?|^IIHF World Championship/, 'Eishockey-Weltmeisterschaft'], [/^World Junior Ice Hockey Championships/, 'Eishockey-Weltmeisterschaft der Junioren'], [/^World Athletics Championships/, 'Leichtathletik-Weltmeisterschaft'], [/^European Athletics Indoor Championships/, 'Leichtathletik-Hallen-Europameisterschaft'], [/^World Aquatics Championships/, 'Schwimm-Weltmeisterschaft'], [/^World Figure Skating Championships/, 'Eiskunstlauf-Weltmeisterschaft'], [/^European Figure Skating Championships/, 'Eiskunstlauf-Europameisterschaft'], [/^FIBA Basketball World Cup/, 'Basketball-Weltmeisterschaft'], [/^World Table Tennis Championships/, 'Tischtennis-Weltmeisterschaft'], [/^World Women's Handball Championship/, 'Handball-Weltmeisterschaft der Frauen'], [/^UCI Cyclo-cross World Championships/, 'Radcross-Weltmeisterschaft']];
const FACH = { 'Speed Skating': 'Eisschnelllauf', 'Single Distances Speed Skating': 'Eisschnelllauf', 'Short Track Speed Skating': 'Shorttrack', 'Figure Skating': 'Eiskunstlauf', 'Synchronized Skating': 'Synchron-Eiskunstlauf', 'Mixed Doubles Curling': 'Curling Mixed-Doppel', 'Wheelchair Curling': 'Rollstuhl-Curling', 'Beach Handball': 'Beachhandball', Rowing: 'Rudern', 'Rowing Indoor': 'Indoor-Rudern', Archery: 'Bogenschießen', 'Archery Indoor': 'Bogenschießen Halle', '10 m Events': 'Sportschießen', 'Track': 'Bahnradsport', Wrestling: 'Ringen', Sailing: 'Segeln', 'Table Tennis': 'Tischtennis', 'Acrobatic Gymnastics': 'Akrobatikturnen', 'Mixed Team Badminton': 'Badminton Mixed-Team', 'IBU Open': 'Biathlon (IBU-Cup)', 'Ski Mountaineering': 'Skibergsteigen', 'Alpine Skiing': 'Ski Alpin', 'Athletics Road Running': 'Straßenlauf', 'Rowing Under 19': 'Rudern U19', 'Sprint and Para Paddle': 'Kanu-Sprint', 'Slalom Paddle': 'Kanu-Slalom', 'Ice Climbing': 'Eisklettern', 'Road Running': 'Straßenlauf' };
/** Deutscher Name eines großen Bewerbs. Unbekannte Namen bleiben, wie sie in der Quelle stehen. */
export function grossName(n) {
  for (const [a, b] of GROSS) if (a.test(n)) return n.replace(a, b);
  const m = /^(?:(?:UCI|UEC|UIAA|FIL|FIBA) )?(?:(World|European) (.+?)|(.+?) (World|European)) Championships?$/.exec(n) || /^(World|European) Championships? of (.+)$/.exec(n); if (!m) return n;
  let fach = (m[2] || m[3]).trim(), wer = '';
  fach = fach.replace(/^(Junior )?(Men's|Women's) /, (_, j, g) => { wer = g === "Men's" ? 'Herren' : 'Damen'; return j || ''; }).replace(/^Junior /, () => { wer = [wer, 'Junioren'].filter(Boolean).join(', '); return ''; });
  return `${(m[1] || m[4]) === 'World' ? 'Weltmeisterschaft' : 'Europameisterschaft'}: ${FACH[fach] || fach}${wer ? ` (${wer})` : ''}`;
}
// Diese Ereignisse stehen schon genauer auf eigenen Seiten, oder es sind keine Wettkämpfe.
const DOPPELT = /\(F1\)|\b(draft|season)\b|darts|four hills|tour de ski|men's handball championship|tour de france|players championship|masters tournament|pga championship|^u\.s\. open$|^open championship|fedex|daytona 500/i;

const weltcup = (titel) => (z) => ({ titel, unter: [kurzOrt(z.g('ort')), z.punkte().join(', ')].filter(Boolean).join(': ') });
const woche = (art) => ({ g, roh, d }) => {
  const c = roh('name'); if (!c || c.geerbt) return null;
  const l = c.text.split(/\n|<br\s*\/?>/i).map(r).filter(Boolean); if (!l.length) return null;
  return { titel: `${art}: ${l[0]}`, unter: ort((l[1] || '').replace(/ (ATP|WTA|Hard|Clay|Grass|Grand Slam).*$/, '')), bis: tagPlus(d[1], 6) };
};
const herrenDamen = (u) => (/^Women/i.test(u) ? 'Damen' : /^Men/i.test(u) ? 'Herren' : 'Team');
/** {S}: Saison "2026–27", {J}: Kalenderjahr. */
export const SEITEN = [
  { seite: '{S} FIS Alpine Ski World Cup', art: 'Ski Alpin', tab: { ueber: /^(Men|Women) \/ Calendar/, spalten: { datum: /^date$/i, ort: /^venue/i, was: /^type$/i }, zeile: (z, u) => { const w = ALPIN[/^[A-Z]+/.exec(z.g('was'))?.[0]]; return w && { titel: `Ski-Weltcup ${herrenDamen(u)}: ${w}`, unter: kurzOrt(z.g('ort')) }; } } },
  { seite: '{S} FIS Ski Jumping World Cup', art: 'Skispringen', tab: { ueber: /^(Men's Individual|Women's Individual|Team events) \/ Calendar/, spalten: { datum: /^date$/i, ort: /^place/i, was: /^size$/i }, zeile: (z, u) => ({ titel: `Skisprung-Weltcup ${herrenDamen(u)}${/^F/.test(z.g('was')) ? ': Skifliegen' : ''}`, unter: kurzOrt(z.g('ort')) }) } },
  { seite: '{S} FIS Cross-Country World Cup', art: 'Langlauf', tab: { ueber: /^(Men|Women|Team|Mixed|Relay).*Calendar/i, spalten: { datum: /^date$/i, ort: /^place/i, was: /^discipline/i }, zeile: (z, u) => ({ titel: `Langlauf-Weltcup ${herrenDamen(u)}: ${lang(z.g('was'))}`, unter: kurzOrt(z.g('ort')) }) } },
  { seite: '{S} FIS Nordic Combined World Cup', art: 'Nordische Kombination', tab: { ueber: /Calendar/i, spalten: { datum: /^date$/i, ort: /^place/i }, zeile: (z, u) => ({ titel: `Nordische Kombination, Weltcup ${herrenDamen(u)}`, unter: kurzOrt(z.g('ort')) }) } },
  { seite: '{S} Biathlon World Cup', art: 'Biathlon', tab: { ueber: /^Calendar/, nurErste: true, spalten: { datum: /^date$/i, ort: /^location/i, nr: /^stage$/i }, zeile: (z) => (/^\d+$/.test(z.g('nr')) ? weltcup('Biathlon-Weltcup')(z) : null) } },
  { seite: '{S} Bobsleigh World Cup', art: 'Bob & Rodeln', tab: { nurErste: true, spalten: { datum: /^date$/i, ort: /^location/i, was: /^two-man/i }, zeile: weltcup('Bob-Weltcup') } },
  { seite: '{S} Skeleton World Cup', art: 'Bob & Rodeln', tab: { nurErste: true, spalten: { datum: /^date$/i, ort: /^location/i, was: /^men/i }, zeile: weltcup('Skeleton-Weltcup') } },
  { seite: '{S} Luge World Cup', art: 'Bob & Rodeln', tab: { spalten: { datum: /^date$/i, ort: /^place/i, was: /^discipline/i }, zeile: (z) => (/overall/i.test(z.g('ort')) ? null : { titel: 'Rodel-Weltcup', unter: kurzOrt(z.g('ort')) }) } },
  { seite: '{S} ISU Speed Skating World Cup', art: 'Eisschnelllauf', tab: { spalten: { datum: /^date$/i, ort: /^location/i, was: /^500/ }, zeile: (z) => ({ titel: 'Eisschnelllauf-Weltcup', unter: kurzOrt(z.g('ort')) }) } },
  { seite: '{S} snooker season', art: 'Snooker & Billard', tab: { spalten: { datum: /^start$/i, ende: /^finish$/i, name: /^tournament$/i, ort: /^venue$/i }, zeile: (z) => (/Event \d|Q Tour|Americas|Asia-Pacific|Q School|Seniors|Amateur|Junior|Under|U21|U18/i.test(z.g('name')) ? null : { titel: `Snooker: ${z.g('name')}`, unter: ort(z.g('ort').replace(/^.* in /, '')), ende: z.g('ende') }) } },
  { seite: '{S} UEFA Champions League league phase', art: 'Fußball', box: { name: 'Champions League' } },
  { seite: '{S} UEFA Champions League knockout phase', art: 'Fußball', box: { name: 'Champions League' } },
  { seite: '{S} UEFA Europa League league phase', art: 'Fußball', box: { name: 'Europa League' } },
  { seite: '{S} UEFA Europa League knockout phase', art: 'Fußball', box: { name: 'Europa League' } },
  { seite: '{S} UEFA Conference League knockout phase', art: 'Fußball', box: { name: 'Conference League' } },
  { seite: '{S} DFB-Pokal', art: 'Fußball', box: { name: 'DFB-Pokal', zone: 'Europe/Berlin' } },
  { seite: '{S} Austrian Cup', art: 'Fußball', box: { name: 'ÖFB-Cup' } },
  { seite: '{S} Champions Hockey League', art: 'Eishockey', box: { name: 'Champions Hockey League' } },
  { seite: '{J} PDC World Darts Championship', art: 'Darts', eigen: dartsWm },
  { seite: '{J} ATP Tour', art: 'Tennis', tab: { ueber: /^Schedule/, spalten: { datum: /^week$/i, name: /^tournament$/i }, zeile: woche('ATP') } },
  { seite: '{J} WTA Tour', art: 'Tennis', tab: { ueber: /^Schedule/, spalten: { datum: /^week$/i, name: /^tournament$/i }, zeile: woche('WTA') } },
  { seite: '{J} UCI World Tour', art: 'Radsport', tab: { spalten: { datum: /^date$/i, name: /^race$/i }, zeile: (z) => ({ titel: z.g('name'), unter: 'UCI World Tour' }) } },
  // Golf: Das Datum ist der Finaltag. Turniere dauern vier Tage.
  { seite: '{J} PGA Tour', art: 'Golf', tab: { ueber: /^Schedule/, spalten: { datum: /^date$/i, name: /^tournament$/i, ort: /^location$/i }, zeile: (z) => ({ titel: z.g('name'), unter: `PGA Tour, ${ort(z.g('ort'))}`, von: tagPlus(z.d[0], -3), bis: z.d[1] }) } },
  { seite: '{J} European Tour', art: 'Golf', tab: { spalten: { datum: /^date$/i, name: /^tournament$/i, ort: /^host country$/i }, zeile: (z) => ({ titel: z.g('name'), unter: `DP World Tour${z.g('ort') ? `, ${ort(z.g('ort'))}` : ''}`, von: tagPlus(z.d[0], -3), bis: z.d[1] }) } },
  { seite: '{J} World Rally Championship', art: 'Rallye', tab: { spalten: { datum: /^start date$/i, ende: /^finish date$/i, name: /^rally$/i, ort: /^rally headquarters$/i }, zeile: (z) => ({ titel: `Rallye-WM: ${z.g('name')}`, unter: ort(z.g('ort')), ende: z.g('ende') }) } },
  { seite: '{J} MotoGP World Championship', art: 'Motorrad', reihe: 'MotoGP', tab: { spalten: { datum: /^date$/i, name: /^grand prix$/i, ort: /^circuit$/i }, zeile: (z) => ({ titel: 'MotoGP: Rennen', unter: `${z.g('name')}, ${z.g('ort')}` }) } },
  { seite: '{J} FIA World Endurance Championship', art: 'Motorsport', tab: { spalten: { datum: /^date$/i, name: /^race$/i, ort: /^location$/i }, zeile: (z) => ({ titel: `Langstrecken-WM: ${z.g('name')}`, unter: z.g('ort') }) } },
  { seite: '{S} Formula E World Championship', art: 'Motorsport', reihe: 'Formel E', tab: { spalten: { datum: /^date$/i, name: /^e-prix$/i, ort: /^circuit$/i }, zeile: (z) => ({ titel: 'Formel E: Rennen', unter: z.g('name') }) } },
  { seite: '{J} IndyCar Series', art: 'Motorsport', reihe: 'IndyCar', tab: { spalten: { datum: /^date$/i, name: /^race$/i, ort: /^location$/i }, zeile: (z) => ({ titel: 'IndyCar: Rennen', unter: `${z.g('name')}, ${z.g('ort')}` }) } },
  { seite: '{J} NASCAR Cup Series', art: 'Motorsport', tab: { spalten: { datum: /^date$/i, name: /^race name$/i, ort: /^location$/i }, zeile: (z) => ({ titel: `NASCAR: ${z.g('name')}`, unter: z.g('ort') }) } },
  { seite: "{J} World Men's Handball Championship", art: 'Handball', box: { name: 'Handball-WM', zone: 'Europe/Berlin' } },
  { seite: '{J} IIHF World Championship', art: 'Eishockey', box: { name: 'Eishockey-WM' } },
  { seite: '{J} Six Nations Championship', art: 'Rugby', box: { name: 'Six Nations', zone: 'Europe/London' } },
  { seite: '{J} in sports', art: '', tab: { spalten: { datum: /^date$/i, sport: /^sport$/i, name: /^event$/i, ort: /^venue$/i }, zeile: (z) => {
    const n = z.g('name').replace(/^\d{4} |(?<=\D) \d{4}$|\s*\((WMM )?#\d+\)|\s*\((GS|GP)\)/g, '').trim(), s = z.g('sport');
    if (!n || DOPPELT.test(n) || /^tennis/i.test(s) || /^multi/i.test(s) || (Date.parse(z.d[1]) - Date.parse(z.d[0])) / 864e5 > 60) return null;
    return { art: SPORTARTEN_ENG.find(([re]) => re.test(s))[1], titel: grossName(n), unter: ort(r((z.roh('ort')?.text || '').replace(/<br\s*\/?>/gi, ', '))) };
  } } },
];
function lang(s) { return s.replace(/ (Heat )?MSS\b/, ' Massenstart').replace(/ ([CF]) Massenstart/, ' Massenstart $1').replace(/\bClimb\b/, 'Bergfinale').replace(/\bskiathlon\b/i, 'Skiathlon').replace(/ ([CF]) Verfolgung| ([CF]) Pursuit/i, ' Verfolgung $2').replace(/\bmass start\b/i, 'Massenstart').replace(/\bindividual\b/i, 'Einzel').replace(/\bpursuit\b/i, 'Verfolgung').replace(/\brelay\b/i, 'Staffel').replace(/\bteam sprint\b/i, 'Teamsprint').replace(/\bSprint C\b/i, 'Sprint klassisch').replace(/\bSprint F\b/i, 'Sprint Freistil').replace(/ C\/F$/, ' klassisch und Freistil').replace(/ C$/, ' klassisch').replace(/ F$/, ' Freistil').replace(/\s+/g, ' ').trim(); }

/** Termine einer Seite. jahre: [Jahr] oder [Herbst, Frühjahr] */
export function lies(s, text, jahre) {
  const jahrVon = (m) => (jahre.length > 1 && m < 7 ? jahre[1] : jahre[0]);
  const l = s.eigen ? s.eigen(text) : s.box ? ausKaesten(text, s.box, jahrVon) : ausTabellen(text, s.tab, jahrVon);
  const gesehen = new Set();
  return l.map((e) => { const { ende, ...x } = e, b = ende && datum(ende, jahrVon); if (b && b[1] > x.tag) x.bis = b[1]; if (!x.bis || x.bis <= x.tag) delete x.bis; return { art: s.art, ...x, ...(s.reihe ? { reihe: s.reihe } : {}) }; })
    .filter((e) => { const k = [e.tag, e.min, e.titel, e.unter].join('|'); return e.titel && !gesehen.has(k) && gesehen.add(k); });
}
export function titel(heute) {
  const j = +heute.slice(0, 4), m = +heute.slice(5, 7), h = m < 7 ? j - 1 : j, aus = new Map();
  for (const s of SEITEN) {
    if (s.seite.includes('{S}')) for (const a of m > 4 && m < 8 ? [j - 1, j] : [h]) aus.set(s.seite.replace('{S}', `${a}–${String(a + 1).slice(2)}`), [s, [a, a + 1]]);
    else for (const a of m > 9 ? [j, j + 1] : m < 2 && /Darts/.test(s.seite) ? [j] : [j]) aus.set(s.seite.replace('{J}', a), [s, [a]]);
  }
  return aus;
}
/** Holt alle Seiten mit wenigen Sammelabfragen. */
export async function wikipedia(hole, heute, log = () => {}) {
  const t = titel(heute), alle = [...t.keys()], aus = [], leer = []; let ok = 0;
  for (let i = 0; i < alle.length; i += 45) {
    let weiter = {};
    for (let n = 0; n < 6 && weiter; n++) {
      const u = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', format: 'json', formatversion: '2', titles: alle.slice(i, i + 45).join('|'), ...weiter });
      const j = JSON.parse(await hole(u, { versuche: 6 })), um = new Map((j.query?.redirects || []).map((x) => [x.to, x.from]));
      for (const p of j.query?.pages || []) {
        const text = p.revisions?.[0]?.slots?.main?.content, e = t.get(p.title) || t.get(um.get(p.title)); if (!text || !e) continue;
        try { const l = lies(e[0], text, e[1]); aus.push(...l); ok++; if (!l.length) leer.push(p.title); } catch (f) { leer.push(`${p.title} (${f.message})`); }
      }
      weiter = j.continue || null;
    }
  }
  // Große Golfturniere stehen in beiden Kalendern.
  const golf = new Set(), einmal = aus.filter((e) => e.art !== 'Golf' || (!golf.has(e.titel + e.tag) && golf.add(e.titel + e.tag)));
  log(`Wikipedia: ${ok} Seiten gelesen${leer.length ? `, ohne Termine: ${leer.join('; ')}` : ''}`);
  if (ok < 8) throw new Error(`nur ${ok} Seiten geladen`);
  return einmal;
}
