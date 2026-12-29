// Erkennt Sportart und Live-Übertragung aus Titel, Untertitel, Kategorie und Beschreibung.
// Sprachen: Deutsch, Englisch, Französisch, Italienisch, Spanisch.
import { norm } from '../app/js/text.js';

// Reihenfolge zählt: Das Speziellere steht oben. Muster laufen auf dem Text nach norm() (klein, ohne Akzente).
export const SPORTARTEN = [
  ['Skispringen', /\b(skispringen|skisprung\w*|skifliegen|ski jumping|saut a ski|salto con gli sci|saltos de esqui|vier ?schanzen ?tournee|four hills|quatre tremplins)\b/],
  ['Nordische Kombination', /\b(nordische kombination|nordic combined|combine nordique|combinata nordica|combinada nordica)\b/],
  ['Biathlon', /\b(biathlon|biatlon)\b/],
  ['Langlauf', /\b(langlauf|ski ?langlauf|cross country ski\w*|ski de fond|sci di fondo|esqui de fondo|tour de ski|skilanglauf)\b/],
  ['Snowboard & Freestyle', /\b(snowboard\w*|freestyle ski\w*|ski freestyle|ski ?cross|freeski\w*|slopestyle|halfpipe|big air|freeride world tour)\b/],
  ['Ski Alpin', /\b(ski alpin\w*|ski weltcup|alpinski|alpine skiing|sci alpino|esqui alpino|(riesen)?slalom|super g|superg|weltcup abfahrt|abfahrt (der )?(herren|damen)|(herren|damen) ?abfahrt|discesa libera|slalom geant|slalom gigante|fis ski world cup|hahnenkamm ?rennen)\b/],
  ['Skibergsteigen', /\b(skibergsteigen|ski mountaineering|ski alpinisme)\b/],
  ['Eishockey', /\b(eishockey|ice hockey|hockey sur glace|hockey su ghiaccio|hockey sobre hielo|nhl|svenska hockeyligan|shl|ice hockey league|del2?|iihf|spengler cup|coupe spengler|coppa spengler|stanley cup|championnat de hockey|ligue magnus)\b/],
  ['Eiskunstlauf', /\b(eiskunstlauf|figure skating|patinage artistique|pattinaggio (artistico|di figura)|patinaje artistico)\b/],
  ['Eisschnelllauf', /\b(eisschnelllauf|speed skating|short ?track|patinage de vitesse|pattinaggio di velocita|patinaje de velocidad)\b/],
  ['Bob & Rodeln', /\b(bobfahren|bobsport|bob weltcup|bobsleigh|bobsled|rodeln|rennrodeln|naturbahnrodeln|kunstbahnrodeln|luge|skeleton|slittino|bob und skeleton|fil weltcup)\b/],
  ['Curling', /\bcurling\b/],
  ['American Football', /\b(american football|football americain|football americano|futbol americano|nfl|super ?bowl|ncaa football|college football|high school football|cfl|ufl|\w+ bowl game|cfp|canadian football|monday night football|thursday night football|sunday night football)\b/],
  ['Australian Football', /\b(australian (rules )?football|aussie rules|afl)\b/],
  ['Beachvolleyball', /\b(beach ?volley(ball)?|voley playa)\b/],
  ['Volleyball', /\b(volley ?ball|volley|voleibol|pallavolo|superlega volley)\b/],
  ['Basketball', /\b(basketball|basket|baloncesto|pallacanestro|nba|wnba|euro ?league basketball|euroleague|euroliga|eurocup basketball|liga endesa|acb|bbl|betclic elite|lnb|ncaa basketball|g league)\b/],
  ['Handball', /\b(handball|balonmano|pallamano|starligue|ehf)\b/],
  ['Beachsoccer & Futsal', /\b(beach ?soccer|futsal|futbol sala|calcio a 5)\b/],
  ['Formel 1', /\b(formel ?1|formula ?(1|one|uno)|formule ?1|f1)\b/],
  ['Motorrad', /\b(moto ?gp|moto ?[23]|motorrad\w*|superbikes?|world ?sbk|motocross|supercross|speedway|enduro|motociclismo|motomondiale|trial gp)\b/],
  ['Rallye', /\b(rall(y|ye|yes|ies)|wrc|dakar)\b/],
  ['Motorsport', /\b(motorsport\w*|motor racing|auto racing|formel [2345e]|formula [2345e]|formule [2345e]|nascar\w*|indycar|dtm|gt ?masters|gt world challenge|le mans|24 stunden rennen|endurance championship|fia wec|imsa|sport ?auto|automobilismo|porsche ?(super|carrera) ?cup|kart(ing)?|rallycross|motori|sprint cup|touring car|btcc|formula drift|monster jam)\b/],
  ['Radsport', /\b(radsport|cycling|cyclisme|ciclismo|cyclo ?cross|querfeldein|radcross|mountain ?bike|mtb|tour de france|giro d ?italia|vuelta|bmx|bahnrad\w*|track cycling|paris roubaix|milano sanremo|strade bianche|tour down under)\b/],
  ['Tischtennis', /\b(tischtennis|table tennis|tennis de table|tennistavolo|tenis de mesa|ping pong)\b/],
  ['Padel', /\b(padel|pickleball)\b/],
  ['Tennis', /\b(tennis|tenis|atp|wta|wimbledon|roland garros|australian open|us open tennis|davis cup|coppa davis|coupe davis|copa davis|billie jean king cup|united cup)\b/],
  ['Badminton & Squash', /\b(badminton|squash)\b/],
  ['Golf', /\b(golf|pga|ryder cup|dp world tour|liv golf|masters tournament)\b/],
  ['Snooker & Billard', /\b(snooker|billard|billiards?|biliardo|billar|9 ball|pool billard|mosconi cup)\b/],
  ['Darts', /\b(darts?|flechettes|freccette|dardos)\b/],
  ['Boxen', /\b(boxen|boxing|boxe|boxeo|pugilato|fight night boxen|bare knuckle)\b/],
  ['Wrestling', /\b(wrestling|wwe|aew|catch|lucha libre|smackdown|monday night raw|nxt|tna)\b/],
  ['Kampfsport', /\b(kampfsport|martial arts|mma|ufc|judo|karate|taekwondo|ringen|kickbox\w*|muay thai|lotta|lutte|pfl|bellator|one championship|sumo|fechten|fencing|escrime|scherma|esgrima|artes marciales|arti marziali|sports de combat)\b/],
  ['Rugby', /\b(rugby|six nations|top 14|pro d2|super league|nrl|state of origin)\b/],
  ['Cricket', /\b(cricket|big bash|bbl|t20|ipl|test match|the ashes|odi|sa20|ilt20)\b/],
  ['Baseball & Softball', /\b(baseball|beisbol|mlb|softball|world series|npb|kbo)\b/],
  ['Leichtathletik', /\b(leichtathletik|athletics|athletisme|atletismo|atletica( leggera)?|track and field|marathon|maraton|maratona|diamond league|crosslauf|san silvestre|halbmarathon|cross country running)\b/],
  ['Triathlon', /\b(triathlon|triatlon|ironman|duathlon)\b/],
  ['Schwimmen & Wassersport', /\b(schwimm(en|sport)\w*|swimming|natation|natacion|nuoto|wasserspringen|diving world|wasserball|water ?polo|waterpolo|pallanuoto|rudern|rowing|aviron|canottaggio|remo|kanu\w*|canoe\w*|surfen|surfing|surf)\b/],
  ['Segeln', /\b(segeln|sailing|sailgp|sail gp|voile|vela|america s cup|americas cup|vendee globe|regatta|route du rhum)\b/],
  ['Turnen', /\b(turnen|kunstturnen|gymnasti(cs|k)|gymnastique|gimnasia|ginnastica|rhythmische sportgymnastik)\b/],
  ['Pferdesport', /\b(pferde(renn)?sport|reitsport|reiten|springreiten|dressurreiten|equestrian|equitation|equitazione|hipica|hippisme|ippica|trabrennen|trabrenn\w*|galopprennen|horse racing|racing tv|show ?jumping|dressage|dressur|jumping|courses? hippiques?|equidia|polo|rodeo|bull riding|pbr)\b/],
  ['Hockey', /\b(feldhockey|field hockey|hallenhockey|hockey sur gazon|hockey su prato|hockey hierba|hockey patines|floorball|unihockey|lacrosse)\b/],
  ['Klettern', /\b(sportklettern|klettern|climbing|bouldern|escalade|arrampicata|escalada)\b/],
  ['E-Sport', /\b(e ?sports?|league of legends|counter strike|valorant|sim racing)\b/],
  ['Fußball', /\b(\w*fussball\w*|soccer|calcio|futbol|bundesliga|3 liga|dfb pokal|uefa|fifa|champions league|ligue des champions|europa league|conference league|premier league|la ?liga|serie [abc]|ligue [12]|coupe de france|copa del rey|fa cup|efl|carabao cup|coppa italia|supercoppa|mls|eredivisie|premiership|coupe du monde de football|afc|caf|africa cup|coupe d afrique|afrikacup|afcon|copa libertadores|saudi pro league|supercopa|youth league|nations league|primera division|national league|scottish premier\w*|wsl|eurocopa|oefb cup|ofb cup|liga portugal)\b/],
];
const SENDERSPORT = [
  [/dfb play|lfctv|mutv|la ?liga|real madrid|liga de campeones|inter tv|milan tv|betis|bundesliga|premier league|canal\+ ?foot|calcio|sports football|fussball|primera federaci|hypermotion|gol (play|tv)|fox soccer|golazo/i, 'Fußball'],
  [/\bf1\b/i, 'Formel 1'], [/\bnfl\b/i, 'American Football'], [/\bnba\b/i, 'Basketball'], [/\bmlb\b/i, 'Baseball & Softball'], [/\bnhl\b/i, 'Eishockey'],
  [/golf/i, 'Golf'], [/tennis/i, 'Tennis'], [/motogp/i, 'Motorrad'], [/racing tv|sports racing|equidia|horse tv|equtv/i, 'Pferdesport'], [/cricket/i, 'Cricket'], [/wwe/i, 'Wrestling'], [/nascar|racer|floracing/i, 'Motorsport'], [/padel/i, 'Padel'],
];
const OHNE_US = 'Fußball';
const FOOTBALL = /\b(football|foot)\b/;
const ALLG = /\b(sports?|sportsendung|sportmagazin|deportes?|sportivo|mannschaftssport|einzelsportarten|ballsport|wintersport|sport event|sports event|sports? non event|olymp\w*|jeux olympiques|juegos olimpicos)\b/;
const KEIN_SPORT = /\b(film|spielfilm|movie|serie|series|serial|comedy|sitcom|drama|zeichentrick\w*|animation|krimi\w*|thriller|soap|telenovela|kids|kinder\w*|children|cocina|cooking|music|musik|musique|dokumentation|documentary|documentaire|documental|documentario|game show|quiz|news|nachrichten|reality|shopping)\b/;
const SPORTSENDER = /(sport|eurosport|dazn|espn|\bfs[12]\b|bein|laliga|l'équipe|golf|tennis|nfl|nba|mlb|nhl|racing|equidia|supertennis|aci|gol play|gol tv|teledeporte|esport|deportes|liga de campeones|vamos|motorvision|auto ?motor|automoto|racer|willow|big ten|sec network|acc network|fight|hypermotion|primera federaci|rmc sport|wwe|billiard|bowling)/i;
const PLATZHALTER = /chaine evenementielle|programm wird noch|non annunciato|programme (a venir|non communique)|sendepause|sendeschluss|no programmes? (available|scheduled)|off air|programming begins|to be announced|kein(e)? (programm|sendung|ubertragung)|programmation speciale|fin des (emissions|programmes)|sin emision|proximamente|sign ?off|fine (trasmissioni|programmi)|event ?tba|no event|nessun evento|programmes start at|^a venir\b|^termine\b|programmes coming soon|teleshopping|teletienda|dauerwerbesendung|paid programming/;
export const istPlatzhalter = (titel) => PLATZHALTER.test(norm(titel)) || !norm(titel);
export const istSportsender = (name) => SPORTSENDER.test(name);

/** Sportart als Text, "Weiterer Sport" oder null. s: {titel, unter, text, kat[]}, sender: Name, spr: Sprache, home: Land */
export function sportart(s, sender, home) {
  const kat = norm((s.kat || []).join(' | ')), tu = norm(`${s.titel} ${s.unter || ''}`);
  if (istPlatzhalter(s.titel) || norm(s.titel) === norm(sender)) return null;
  const ss = SPORTSENDER.test(sender);
  const sportKat = ALLG.test(kat);
  const finde = (t) => {
    if (!t) return null;
    // "del" ist in Italien und Spanien ein normales Wort, "catch" ist nur in Frankreich Wrestling.
    t = t.replace(/\b(del|catch)\b/g, (w) => ((w === 'del' ? ['DE', 'AT', 'CH'] : ['FR']).includes(home) ? w : ' '));
    for (const [n, re] of SPORTARTEN) if (re.test(t)) return n === 'Basketball' && /\bbbl\b/.test(t) && home !== 'DE' && !/basket/.test(t) ? 'Cricket' : n;
    return FOOTBALL.test(t) ? (home === 'US' ? 'American Football' : OHNE_US) : null;
  };
  const ausKat = finde(kat);
  if (!ausKat && !sportKat && KEIN_SPORT.test(kat)) return null;
  // Spielfilm oder Serie über Sport ist kein Sport.
  if (/\b(spielfilm|movie|sitcom|soap|animation|zeichentrick\w*|drama|comedy|komodie|serie|series)\b/.test(kat) && !sportKat && !ausKat) return null;
  if (/\b(spielfilm|movie|sitcom|komodie|drama)\b/.test(kat) && !ss) return null;
  const ausTitel = finde(tu);
  if (ausTitel && (ausKat || sportKat || ss)) return ausTitel;
  if (ausKat) return ausKat;
  if (sportKat || ss) {
    const fest = SENDERSPORT.find(([re]) => re.test(sender));
    const w = finde(norm((s.text || '').slice(0, 300))) || (fest && fest[1]);
    // Unbekanntes auf einem Sportsender zählt nur, wenn die Daten es Sport nennen oder es live ist.
    return w || (sportKat || istLive(s, home) ? 'Weiterer Sport' : null);
  }
  // Allgemeiner Sender ohne Kategorie: nur eindeutige Titel zählen.
  return ausTitel && (EINDEUTIG.test(tu) || VORNE.test(s.titel)) ? ausTitel : null;
}
const VORNE = /^(fu(ss|ß)ball|football|calcio|f[úu]tbol|eishockey|handball|tennis)\s*:/i;
const EINDEUTIG = /\b(weltcup|world cup|coupe du monde|coppa del mondo|copa del mundo|bundesliga|premier league|champions league|europa league|conference league|ligue [12]|serie a\b.*(giornata|calcio)|nfl|nba|nhl|mlb|ufc|formel 1|formula 1|formule 1|gran premio|grosser preis|motogp|vier ?schanzen ?tournee|tour de france|giro d italia|darts wm|pdc|wta|atp|uefa|fifa|weltmeisterschaft|europameisterschaft|world championship|copa del rey|coupe de france|coppa italia|dfb pokal|biathlon|skispringen|skisprung|ski alpin|eishockey|laliga|liga endesa|fussball live|spengler|top 14|six nations|snooker|wm qualifikation|landerspiel)\b/;

const NICHT_LIVE = /\b(highlights?|zusammenfassung|wiederholung|wdh|wh|aufzeichnung|vom vortag|repeat|replay|re ?live|rediffusion|rediff|differe|differita|replica|diferido|resumen|resume|sintesi|classics?|clasicos?|best of|the best|magazin|zuvor|delayed|encore|re ?air|greatest|jahresruckblick|ruckblick|retro|storia|legenden|docu\w*|doku\w*)\b/;
const AUFZEICHNUNG = /\b(aufzeichnung|en differe|in differita|en diferido|zusammenfassung|as live|zeitversetzt|recorded)\b/;
const LIVE_TITEL = /(^|[\s([|:–—\-"„])live($|[\s:)\]|!–—\-,."“])/i;
const LIVE_FREMD = /\b(en direct|en vivo|in diretta|en directo|\(diretta\)|diretta|direktubertragung|liveubertragung|direkt aus)\b/;
const LIVE_TEXT = /\b[Ll]ive[ -]?(übertrag\w*|aus|von|vom|im|in der|bei|ab|auf|dabei|coverage|action|from|at|as|broadcast|play|tennis|football|cricket|golf|racing|darts|snooker|rugby|boxing|basketball|spiel|bilder)\b|^[Ll]ive\b|\bLIVE\b/;
/** Zusammenfassung, Wiederholung oder Aufzeichnung? */
export const istNachlese = (s) => NICHT_LIVE.test(norm(`${s.titel} | ${s.unter || ''}`)) || AUFZEICHNUNG.test(norm(s.text || ''));
/** Sagen die Daten ausdrücklich, dass diese Sportsendung live ist? */
export function istLive(s, home) {
  const tu = `${s.titel} | ${s.unter || ''}`, ntu = norm(tu);
  if (NICHT_LIVE.test(ntu) || istPlatzhalter(s.titel)) return false;
  // US-Daten: Nur "Live:" am Anfang ist die Markierung. "NFL Live" ist dort ein Sendungsname.
  if (home === 'US') return /^live\s*[:!–-]/i.test(s.titel);
  if (/\blive ?(ticker|score|at the apollo)\b|\b(they|we|you|people|to|long|who|i) live\b/.test(ntu)) return false;
  const text = s.text || '', nt = norm(text);
  if (AUFZEICHNUNG.test(nt)) return false;
  if ((s.kat || []).some((k) => /^(live|direct|en direct|diretta|directo|live ?übertragung)$/i.test(k.trim()))) return true;
  if (s.alt) return false;
  if (LIVE_TITEL.test(s.titel) || LIVE_TITEL.test(s.unter || '') || LIVE_FREMD.test(ntu)) return true;
  if (/en direct ou en (replay|differe)/.test(nt)) return false;
  return LIVE_TEXT.test(text) || /\b(en direct (de|du|des|depuis|d)|(retransmis\w*|diffuse\w*) en direct|in diretta (da|dal|dalla|dallo|dai|di)|en directo (desde|de|el|la|o|los|las))\b/.test(nt);
}
