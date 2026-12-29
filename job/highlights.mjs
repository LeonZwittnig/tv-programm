// Sucht mögliche Highlights je Land und Tag. Die Quellen liefern keine Bewertung einer Redaktion, darum zählen feste Regeln.
// Aufbau: { gross: [große Sender mit Daten, große Sender], plan: [[Sender, Start, Dauer, Titel, Untertitel, Art, Punkte, Bezeichnung, Text, live, großer Sender]] }
// Welche davon erscheinen, entscheidet die App: sichtbare Sender, Favoriten und Bezahlsender kennt nur das Handy.
import { tagVon, uhrzeit } from '../app/js/zeit.js';
import { norm } from '../app/js/text.js';
import { kurz } from './sender.mjs';
import { sportart, istLive, istPlatzhalter, istSportsender, istNachlese } from './sport.mjs';

export const FILM = 0, SERIE = 1, SHOW = 2, SPORT = 3;
/** Große Sender je Land. Die Reihenfolge zählt mit: Vorne gibt es mehr Punkte. */
export const GROSS = {
  AT: ['ORF 1', 'ORF 2', 'ServusTV', 'ATV', 'PULS 4', 'ORF III', 'ZDF', 'Das Erste', 'RTL', 'ProSieben', 'SAT.1', 'VOX', 'ORF SPORT +', 'kabel eins', 'RTLZWEI', 'ARTE', '3sat', 'ATV2', 'Eurosport 1', 'SPORT1'],
  DE: ['Das Erste', 'ZDF', 'RTL', 'ProSieben', 'SAT.1', 'VOX', 'kabel eins', 'RTLZWEI', 'ARTE', '3sat', 'ZDFneo', 'ONE', 'NITRO', 'Tele 5', 'SPORT1', 'Eurosport 1'],
  CH: ['SRF 1', 'SRF zwei', 'RTS 1', 'RTS 2', 'RSI La 1', 'RSI La 2', '3+', '4+', 'TV24', '5+', '6+', 'SRF info', 'S1', 'PULS 8', 'TV25'],
  GB: ['BBC One', 'ITV1', 'BBC Two', 'Channel 4', 'Channel 5', 'BBC Four', 'ITV2', 'Film4', 'E4', 'ITV4', 'ITV3', 'More4', 'BBC Three'],
  IT: ['Rai 1', 'Canale 5', 'Rai 2', 'Rai 3', 'Italia 1', 'Rete 4', 'LA7', 'TV8', 'Nove', '20 Mediaset', 'Rai 4', 'Rai Movie', 'Rai 5', 'Rai Sport'],
  FR: ['TF1', 'France 2', 'France 3', 'M6', 'Arte', 'France 5', 'W9', 'TMC', 'TFX', 'France 4', 'CSTAR', 'Gulli', "L'Équipe", '6ter'],
  ES: ['La 1', 'Antena 3', 'Telecinco', 'laSexta', 'Cuatro', 'La 2', 'Neox', 'Nova', 'Mega', 'TRECE', 'Teledeporte'],
  US: ['ABC', 'CBS', 'NBC', 'The CW', 'PBS', 'TNT', 'TBS', 'FX', 'AMC', 'USA Network', 'ESPN', 'FS1', 'Univision', 'Telemundo'],
};
// Hauptabend in österreichischer Zeit. Andere Länder haben andere Zeiten: New York 20:00 ist hier 2:00 in der Nacht (26:00).
const ABEND = { AT: ['19:55', '22:30'], DE: ['19:55', '22:30'], CH: ['19:55', '22:30'], GB: ['20:55', '23:30'], IT: ['20:30', '22:45'], FR: ['20:45', '22:45'], ES: ['21:30', '23:30'], US: ['25:55', '28:30'] };
const min = (z) => +z.slice(0, 2) * 60 + +z.slice(3);
/** Der Fernsehtag geht von 5 Uhr bis 5 Uhr. Eine Sendung um 2 Uhr nachts zählt zum Vortag. */
export const fernsehtag = (m) => tagVon(m - 300);
const imTag = (m) => { const u = min(uhrzeit(m)); return u < 300 ? u + 1440 : u; };

const NEWS = /\b(news|nachrichten|wetter|weather|meteo|noticias|informativ\w*|telegiornal\w*|telediario|journal|tagesschau|tagesthemen|heute journal|zeit im bild|zib ?\d*|tg ?[1-5]|tg ?la7|tgcom\w*|10 vor 10|aktuell|spatnews|newstime|deportes|sportschau|lotto\w*|loterie|tirage|euromillions|infomercial|programmvorschau|the late show|matinee|otto e mezzo|porta a porta|affari tuoi|telejournal|rundschau|sport ?blitz|aftershow|making of)\b/;
const OHNE_NAMEN = /^(cine|pelicula|sesion de cine|film|spielfilm|movie|cinema|serie|dokumentation|magazin|unterhaltung|special|best of|specials?)$/;
const RE = {
  weg: /\b(shopping|enfants|clips|videoclips|societe|pokern|consumer|teleralite|telerealite|programme indetermine|religione|teleshopping|\w*werb(ung|esendung)|religion|gottesdienst|messe|erotik|adult|children|kinder\w*|kids|zeichentrick\w*|\w*soap|telenovela|talk\w*|diskussion|debate|gesprach\w*|interview)\b/,
  doku: /\b(\w*doku\w*|documenta\w*|dokumentar\w*|reportage\w*|reportaje|factual|natur\w*|nature|travel|arts|history|geschichte|science|wissen\w*|cooking|home|culture\w*|cultura\w*|docu\w*|\w*portrat)\b/,
  krimi: /\b(\w*krimi\w*|policier\w*|polar|crime|detective|giallo|poliziesc\w*|policiac\w*|tatort|polizeiruf \d*)\b/,
  film: /\b(\w*spielfilm|krimikomodie|\w*parodie|animation|fernsehfilm|tv film|film tv|telefilm\w*|movies?|film|\w*filme?|cine|cinema|peliculas?|western|liebesfilm|kinofilm)\b/,
  serie: /\b(\w*serien?|series?|serial|sitcom|drama|fiction|feuilleton|comedy|sci fi)\b/,
  genre: /\b(\w*(thriller|action|abenteuer|horror|schocker|fantasy|komodie|drama|epos|marchen|klamauk|spass|western|melodram|romanze|slapstick|mystery)|adventure|war|sci fi|science fiction|romance|biopic|rom com|satire|marchenklassiker|supereroi|drammatic\w*|commedia\w*|azione|avventura|fantastic\w*|favolistico|drame|comedie|aventure|epouvante|comedia|accion|suspense)\b/,
  show: /\b(\w*show|unterhaltung\w*|entertainment|entretenimiento|divertissement|intrattenimento|varieta|variedades|variety|\w*konzert|musik\w*|musique|music\w*|musical|concert\w*|quiz|gala|kabarett|spectacle|theat\w*|teatro|jeu|reality|humor)\b/,
};
const KRIMI_TEXT = /\b(\w*krimi(reihe|serie|komodie)?|kommissar(in)?|tatort|polizeiruf|inspector|detective|commissaire|commissario)\b/;

/** Art einer Sendung aus den Kategorien: [Art, Bezeichnung], false = nie ein Highlight, null = Kategorie sagt nichts. */
export function artAus(s) {
  const kat = norm((s.kat || []).filter((k) => !/^(sonstiges|other|autres?|otros?|altro|\d+)$/i.test(k)).join(' | ')), t = norm(s.titel), dauer = s.ende - s.start, anfang = norm((s.text || '').slice(0, 260));
  if (NEWS.test(t) && !RE.film.test(kat)) return false;
  if (/^(tatort|polizeiruf 110)\b/.test(t)) return [SERIE, 'Krimi'];
  if (!kat) return null;
  if (RE.weg.test(kat)) return false;
  if (/\b(\w*oper|\w*konzert|festspiele)\b/.test(t) && !RE.film.test(kat)) return [SHOW, 'Show'];
  if (RE.doku.test(kat) && !/\b(\w*spielfilm|fernsehfilm|movie)\b/.test(kat)) return [SHOW, 'Doku'];
  const film = RE.film.test(kat), kino = /\b(spielfilm|movie|cine|cinema|kinofilm)\b/.test(kat);
  const komisch = /\b(krimikomodie|\w*parodie|animation)\b/.test(kat); if (komisch && dauer < 75) return null;
  if (RE.krimi.test(kat) && !(film && kino) && !komisch) return [SERIE, 'Krimi'];
  if (/\bquiz\b/.test(t)) return [SHOW, 'Show'];
  if (film && !komisch && /\b(krimi(reihe|serie|komodie)?)\b/.test(anfang)) return [SERIE, 'Krimi'];
  if (film) return dauer >= 55 ? [FILM, 'Film'] : null;
  if (/\b(news|nachrichten|informati\w*|\w*magazin\w*|info|notiziario|ansprache|politi\w*)\b/.test(kat)) return false;
  if (/\b(\w*serien?|series?|sitcom|feuilleton)\b/.test(kat)) return [SERIE, KRIMI_TEXT.test(anfang) ? 'Krimi' : 'Serie'];
  // „Abenteuer, Western, Krieg“ ohne ein Wort für Film: Die Länge entscheidet.
  if (RE.genre.test(kat) && !/entertainment/.test(kat)) return dauer >= 80 ? [FILM, 'Film'] : [SERIE, 'Serie'];
  if (/^(comedy|drama)$/.test(kat) && dauer >= 85) return [FILM, 'Film'];
  if (RE.serie.test(kat)) return [SERIE, KRIMI_TEXT.test(anfang) ? 'Krimi' : 'Serie'];
  return [SHOW, RE.show.test(kat) ? 'Show' : 'Sendung'];
}
/** Titel, deren Art in irgendeinem Land bekannt ist. Hilft bei Daten ohne Kategorien (Schweiz, Spanien). */
export function titelArten(alle, plan) {
  const zahl = new Map();
  for (const s of alle) for (const p of plan.get(s.k) || []) {
    const a = p.kat?.length ? artAus(p) : null; if (!a) continue;
    const t = norm(p.titel); if (t.length < 4) continue;
    if (!zahl.has(t)) zahl.set(t, new Map());
    const z = zahl.get(t), n = a.join('|'); z.set(n, (z.get(n) || 0) + 1);
  }
  return new Map([...zahl].map(([t, z]) => { const [a, n] = [...z].sort((x, y) => y[1] - x[1])[0][0].split('|'); return [t, [+a, n]]; }));
}
const FOLGE = /\b(staffel|folge|episode|episodio|puntata|temporada|capitulo|saison|s\d+ ?e\d+|\d+ ?x ?\d+)\b/;
/** Art ohne Kategorie: erst der gleiche Titel in anderen Ländern, dann Wörter und Länge. */
function artOhne(p, bekannt, sender) {
  const t = norm(p.titel), tu = norm(`${p.titel} ${p.unter || ''}`), x = norm((p.text || '').slice(0, 260)), dauer = p.ende - p.start;
  if (/\b(dok|doku\w*|reportage\w*|documental\w*|documentaire|docu\w*|reporter|sternstunde (religion|philosophie|kunst))\b/.test(tu)) return [SHOW, 'Doku'];
  if (/\b(show|gala|konzert|concierto|concert|quiz|festival|sternstunde musik|comedy|zirkus|circus|cirque|kabarett\w*|satir\w*|\w*ruckblick|comedians?|silvester\w*)\b/.test(tu) || /\b(kabarett\w*|satir\w*|buhnen\w*|prasentiert|moderiert|moderation|moderator\w*|unterhaltungsshow)\b/.test(x)) return [SHOW, 'Show'];
  // SRF zeigt viele Eigenproduktionen, deren Titel anderswo etwas anderes meinen („Einstein“).
  const b = /^SRF/.test(sender) ? null : bekannt.get(t); if (b && (b[0] !== FILM || dauer >= 70)) return b;
  if (/\b(spielfilm|pelicula|liebeskomodie|actionfilm|thriller|biopic)\b/.test(x) && dauer >= 75) return [FILM, 'Film'];
  if (/\b(dokumentation|dokumentarfilm|reportage|documentaire|documental|documentario|dokumentiert)\b/.test(x)) return [SHOW, 'Doku'];
  if (FOLGE.test(tu) || (p.unter && dauer <= 75 && KRIMI_TEXT.test(x))) return [SERIE, KRIMI_TEXT.test(x) ? 'Krimi' : 'Serie'];
  if (p.unter && x) return [SHOW, 'Sendung'];
  return !p.unter && dauer >= 80 && dauer <= 210 && x.length > 60 ? [FILM, 'Film'] : null;
}

const PREMIERE = /\b(free tv premiere|tv premiere|deutschlandpremiere|osterreich premiere|erstausstrahlung|erstmals im (free )?tv|inedit|prima (tv|visione)|estreno|premiere)\b/;
const PREIS = /\b(oscars?|academy award|golden globes?|preisgekront\w*|ausgezeichnet\w*|emmys?|cesars?|goyas?|goldene palme|palme d or|bafta\w*|award winning|pluripremiat\w*|premio)\b/;
const BEKANNT = /\b(blockbuster|kultfilm|klassiker|bestseller\w*|welterfolg|kinohit|roman von|based on the (novel|book)|cult classic|campione d incassi)\b/;

// Sport: Gewicht des Bewerbs.
const GROSSER_SPORT = /\b(super bowl|olymp\w*|weltmeister\w*|\bwm\b|world championships?|europameister\w*|\bem\b|mondial\w*|mundial\w*|campionat\w* del mondo|weltcup|world cup|coupe du monde|coppa del mondo|copa del mundo|vier ?schanzen ?tournee|four hills|quatre tremplins|quattro trampolini|cuatro trampolines|champions league|ligue des champions|liga de campeones|nations league|landerspiel|grosser preis|grand prix|gran premio|grand slam|australian open|roland garros|wimbledon|us open)\b/;
const LIGA = /\b(bundesliga|premier league|pl|serie a|ligue 1|la ?liga|top 14|champions cup|six nations|nfl|nba|nhl|mlb|spengler|dakar|tour de (france|suisse|ski)|giro|vuelta|darts|moto ?gp|test|dfb pokal|fa cup|copa del rey|coupe de france|coppa italia|europa league|conference league|euro ?league|college football|bowl)\b/;
const KLEIN = /\b(2 bundesliga|ligue 2|serie [bcd]|segunda|u ?1[5-9]|u ?2[0-3]|regionalliga|3 liga|efl|jugend|junior\w*|youth|amateur\w*|qualifying school|legenden|freundschafts\w*|testspiel)\b/;
const BEIWERK = /\b(countdown|analyse|vorberichte?|studio|magazin\w*|show|talk|news|report|preview|review|years?|stories|story|history|portrat|making|inside|draft|breakfast|today|tonight|center|zentrale|training|practice|desk|doku\w*|warm ?up|avant match|apres match|pre ?(partido|game|match)|post ?(partido|game|match)|prepartita|postpartita|la previa|siegerehrung|auslosung|wrestling|wwe|soccer am|conference press|pressekonferenz|teleshopping|fishing|carp|poker)\b/;
const BELIEBT = {
  AT: ['Ski Alpin', 'Skispringen', 'Fußball', 'Formel 1', 'Nordische Kombination'], DE: ['Fußball', 'Skispringen', 'Biathlon', 'Handball', 'Formel 1', 'Ski Alpin'], CH: ['Ski Alpin', 'Eishockey', 'Fußball', 'Tennis', 'Radsport'],
  GB: ['Fußball', 'Rugby', 'Cricket', 'Darts', 'Formel 1'], IT: ['Fußball', 'Formel 1', 'Motorrad', 'Ski Alpin', 'Tennis'], FR: ['Fußball', 'Rugby', 'Biathlon', 'Radsport', 'Ski Alpin'], ES: ['Fußball', 'Motorrad', 'Basketball', 'Tennis', 'Formel 1'], US: ['American Football', 'Basketball', 'Baseball & Softball', 'Eishockey'],
};
const kuerze = (s, n) => (s.length > n ? s.slice(0, Math.max(s.lastIndexOf(' ', n - 1), n >> 1)) + '…' : s);

function sportPunkte(p, s, land, rang) {
  const a = sportart(p, s.name, s.home); if (!a) return null;
  const tu = norm(`${p.titel} ${p.unter || ''}`), dauer = p.ende - p.start, live = istLive(p, s.home), voll = !istSportsender(s.name), u = imTag(p.start);
  if (dauer < 40 || dauer > 600 || BEIWERK.test(tu) || istNachlese(p)) return null;
  const alles = `${tu} ${norm((p.text || '').slice(0, 200))}`, gross = GROSSER_SPORT.test(tu), liga = !gross && (LIGA.test(tu) || GROSSER_SPORT.test(alles));
  // Ohne Live-Angabe zählt nur ein großer Bewerb, tagsüber oder abends, auf einem Vollprogramm. Sportsender wiederholen zu viel.
  if (!live && !((gross || LIGA.test(tu)) && voll && s.home !== 'US' && u >= 480 && u < 1440)) return null;
  if (!voll && !gross && !liga) return null;
  if (a === 'Weiterer Sport' && !(live && (gross || (voll && rang >= 0)))) return null;
  return [Math.round(38 + (gross ? 16 : liga ? 10 : 2) + (/\bfinale?\b/.test(tu) ? 6 : 0) - (KLEIN.test(alles) ? 9 : 0) + (BELIEBT[land].includes(a) ? 7 : 0) + (live ? 4 : 0) + (voll && rang >= 0 ? 10 - rang * 0.4 : rang >= 0 ? 3 : 0)), a, live];
}

/** Ergibt Map Tag -> { gross, plan }. liste: Sender des Landes, plan: Map Sender -> Sendungen. */
export function macheHighlights(land, liste, plan, bekannt = new Map()) {
  const rang = new Map(GROSS[land].map((n, i) => [kurz(n), i])), rangVon = (s) => rang.get(s.k.split(':')[1]) ?? -1;
  const [von, bis] = ABEND[land].map(min), tage = new Map(), da = new Map(), anzahl = new Set(liste.filter((s) => rangVon(s) >= 0).map((s) => s.k)).size;
  for (const s of liste) {
    const l = plan.get(s.k) || [], r = rangVon(s), jeTag = new Map(), titelTage = new Map(), alleTage = new Set();
    for (const p of l) {
      const t = fernsehtag(p.start), n = norm(p.titel); alleTage.add(t);
      if (!jeTag.has(t)) jeTag.set(t, new Map()); jeTag.get(t).set(n, (jeTag.get(t).get(n) || 0) + 1);
      if (!titelTage.has(n)) titelTage.set(n, new Set()); titelTage.get(n).add(t);
    }
    if (r >= 0) for (const p of l) if (imTag(p.start) >= von && imTag(p.start) <= bis) { const t = fernsehtag(p.start); if (!da.has(t)) da.set(t, new Set()); da.get(t).add(s.k); }
    const nimm = (p, ende, unter, art, punkte, name, live) => {
      const t = fernsehtag(p.start); if (!tage.has(t)) tage.set(t, []);
      tage.get(t).push([s.k, p.start, ende - p.start, kuerze(p.titel, 140), kuerze(unter || '', 100), art, punkte, name, kuerze(p.text || '', 220), live ? 1 : 0, r >= 0 ? 1 : 0]);
    };
    for (let i = 0; i < l.length; i++) {
      const p = l[i]; if (istPlatzhalter(p.titel) || norm(p.titel) === norm(s.name) || OHNE_NAMEN.test(norm(p.titel))) continue;
      const sp = sportPunkte(p, s, land, r);
      if (sp) { nimm(p, p.ende, p.unter, SPORT, sp[0], sp[1], sp[2]); continue; }
      const u = imTag(p.start); if (u < von || u > bis || istSportsender(s.name) || sportart(p, s.name, s.home)) continue;
      let art = artAus(p); if (art === false) continue; if (!art) art = artOhne(p, bekannt, s.name); if (!art) continue;
      // Mehrere Folgen hintereinander sind ein Eintrag.
      let j = i; const n = norm(p.titel);
      while (art[0] !== FILM && l[j + 1] && norm(l[j + 1].titel) === n && l[j + 1].start - l[j].ende <= 20 && imTag(l[j + 1].start) > u) j++;
      const folgen = j - i + 1, ende = l[j].ende, dauer = ende - p.start, t = fernsehtag(p.start); i = j;
      if (dauer < 40 || folgen >= 5) continue;
      // Dauerserie: Derselbe Titel läuft am selben Tag noch zweimal oder an fast jedem Tag.
      const sonst = jeTag.get(t).get(n) - folgen, tageMit = titelTage.get(n).size, dauernd = sonst >= 2 || (tageMit >= 4 && tageMit >= alleTage.size * 0.6);
      if (dauernd && art[0] !== FILM) continue;
      const x = norm(`${p.unter || ''} ${p.text || ''}`), frueher = [...titelTage.get(n)].some((d) => d < t);
      const punkte = 40 + (r >= 0 ? 16 - r * 0.8 : 3) + (u <= von + 45 ? 10 : 0) + (p.neu || PREMIERE.test(x) ? 10 : 0) + (PREIS.test(x) ? 6 : 0) + (BEKANNT.test(x) ? 4 : 0) + (p.text ? 3 : 0) + (p.wert ? (p.wert - 5) * 2.5 : 0)
        + (art[0] === FILM ? 5 : art[1] === 'Krimi' && dauer >= 80 ? 6 : art[0] === SHOW && dauer >= 110 ? 5 : 0) - (p.alt ? 4 : 0) - (folgen >= 4 ? 8 : 0) - (frueher && art[0] !== SERIE ? 6 : 0) - (/\b(wiederholung|wh|vom vortag)\b/.test(x) ? 6 : 0);
      nimm(p, ende, folgen > 1 ? `${folgen} Folgen` : p.unter, art[0], Math.round(punkte), art[1], 0);
    }
  }
  const aus = new Map();
  for (const [t, l] of tage) if (l.filter((e) => e[10]).length >= 3) aus.set(t, { gross: [da.get(t)?.size || 0, anzahl], plan: l.sort((a, b) => b[6] - a[6] || a[1] - b[1]) });
  return aus;
}
