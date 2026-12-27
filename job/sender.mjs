// Senderliste: welche Sender aus welcher Datei, unter welchem Namen, mit welchem Heimatland.
// Schlüssel eines Senders: "HEIMATLAND:normname". Derselbe Sender in zwei Dateien ergibt denselben Schlüssel.
import { norm } from '../app/js/text.js';

export const LAENDER = {
  AT: { name: 'Österreich', datei: 'AT1', sprache: 'de' }, DE: { name: 'Deutschland', datei: 'DE1', sprache: 'de' },
  CH: { name: 'Schweiz', datei: 'CH1', sprache: 'de' }, GB: { name: 'Großbritannien', datei: 'UK1', sprache: 'en' },
  IT: { name: 'Italien', datei: 'IT1', sprache: 'it' }, FR: { name: 'Frankreich', datei: 'FR1', sprache: 'fr' },
  ES: { name: 'Spanien', datei: 'ES1', sprache: 'es' }, US: { name: 'USA', datei: 'US2', sprache: 'en' },
};
export const PFLICHT = ['AT:orf1', 'AT:orf2', 'AT:orfiii', 'AT:orfsport', 'AT:servustv', 'AT:atv', 'AT:puls4'];

const EROTIK = /playboy|penthouse|hustler|brazzers|reality\.?\s?kings|bang.?u\b|adult|xxx|vivid|beate|lust pur|dorcel|babestation|pink.?tv/i;
const NEBEN = /\+\s?1\b|\+24\b|\+ ?1$|timeshift|^test|ja.vu|^movies24\+|^EasterEpics|^disney\+cine|UHD HDR/i;

// Falsche oder unschöne Namen in den Dateien.
const NAMEN = {
  AT: {
    'ORF 3': 'ORF III', 'ORF SPORT': 'ORF SPORT +', 'ORF SPORT1+': 'SPORT1+', 'SERVUS TV': 'ServusTV', 'PULS 4': 'PULS 4', 'KURIER TV': 'KURIER TV', OE24: 'oe24.TV',
    'DAS ERSTE (ARD)': 'Das Erste', 'PRO 7': 'ProSieben', 'PRO 7 MAXX': 'ProSieben MAXX', 'PRO 7 FUN': 'ProSieben Fun', 'RTL 2': 'RTLZWEI', 'RTL NITRO': 'NITRO', 'RTL UP': 'RTLup', 'VOX UP': 'VOXup',
    'KABEL 1 DOKU': 'kabel eins Doku', 'KABEL 1 CLASSICS': 'kabel eins classics', SWR: 'SWR/SR', 'Kabel Eins': 'kabel eins', DISNEY: 'Disney Channel', 'ARD ALPHA': 'ARD alpha', 'ZDF INFO': 'ZDFinfo', 'ZDF NEO': 'ZDFneo',
    RIC: 'RiC', CNN: 'CNN International', 'SKY ATLANTIK': 'Sky Atlantic', 'SKY CINEMA': 'Sky Cinema Premiere', 'SKY CINEMA ACTION': 'Sky Cinema Action', 'SKY CINEMA FAMILY': 'Sky Cinema Family', 'Sky Cinema Highlights HD': 'Sky Cinema Highlights', SKYSPOAUSTRIA: 'Sky Sport Austria', 'SKY NOSTALGIE': 'Sky Cinema Classics',
    'Dt. MUSIK FERNSEHEN': 'DMF', 'NATIONAL GEOGRAPHIC': 'National Geographic', 'NATIONAL GEOGRAPHIC WILD': 'NAT GEO WILD', KINOWELT: 'KinoweltTV', BONGUSTO: 'Bon Gusto', 'FIX & FOXI TV': 'Fix & Foxi', 'HEIMAT KANAL': 'Heimatkanal', 'LÄNDLE TV': 'Ländle TV', 'TIROL TV': 'Tirol TV', 'OBERÖSTERREICH TV': 'Oberösterreich TV', MOTORVISION: 'Motorvision TV', 'STINGRAY CLASSICA': 'Classica', SIXX: 'sixx', 'TV5 MONDE': 'TV5MONDE', 'BBC WORLD NEWS': 'BBC News', EURONEWS: 'Euronews', 'HOPE TV': 'Hope TV', AXN: 'AXN Black',
  },
  DE: { 'Servus TV Österreich': 'ServusTV', 'ATV II': 'ATV2', 'CNN International': 'CNN International', 'Discovery HD': 'Discovery Channel', 'Nat Geo HD': 'National Geographic', 'Universal Channel HD': 'Universal TV', 'Sky Atlantic HD': 'Sky Atlantic', 'euronews (ger)': 'Euronews', 'BBC World News': 'BBC News', 'SportDigital1+': 'sportdigital1+', SPORT1: 'SPORT1', 'Sky Showcase HD': 'sky showcase', 'TV5 Monde': 'TV5MONDE' },
  CH: { 'RSI La 1': 'RSI La 1', 'RSI LA 2': 'RSI La 2', 'Puls 8': 'PULS 8' },
  GB: {
    'SkySp Action': 'Sky Sports Action', 'SkySp ActionHD': 'Sky Sports Action', 'SkySp+': 'Sky Sports+', 'SkySp+HD': 'Sky Sports+', 'SkySp Cricket': 'Sky Sports Cricket', 'SkySpCricket HD': 'Sky Sports Cricket', 'SkySp F1': 'Sky Sports F1', 'SkySp F1 HD': 'Sky Sports F1', 'SkySp Fball': 'Sky Sports Football', 'SkySp Fball HD': 'Sky Sports Football', 'SkySp Golf': 'Sky Sports Golf', 'SkySp Golf HD': 'Sky Sports Golf', 'SkySp Mix HD': 'Sky Sports Mix', 'SkySp News HD': 'Sky Sports News', 'SkySp PL HD': 'Sky Sports Premier League', 'SkySp Racing HD': 'Sky Sports Racing', 'SkySpMainEvHD': 'Sky Sports Main Event', 'SkySp Tennis HD': 'Sky Sports Tennis',
    'BBC One Lon HD': 'BBC One', 'Nat Geo HD': 'National Geographic', 'NatGeoWild HD': 'Nat Geo Wild', 'Disc Science': 'Discovery Science', 'Disc Turbo': 'Discovery Turbo', 'Disc History': 'Discovery History', 'Crime+Inv HD': 'Crime + Investigation', 'BBCScotlandHD': 'BBC Scotland', 'Sky Premiere': 'Sky Cinema Premiere', 'SkyPremiereHD': 'Sky Cinema Premiere', 'SkyMegaHitsHD': 'Sky Cinema Mega Hits', 'Sky ScFi/HorHD': 'Sky Cinema Sci-Fi & Horror', 'ComedyCentHD': 'Comedy Central', ComedyCentral: 'Comedy Central', NickelodeonHD: 'Nickelodeon', 'Cartoon Netwrk': 'Cartoon Network', 'Cartoon Net HD': 'Cartoon Network', TalkingPictures: 'Talking Pictures TV', SkyAdventureHD: 'Sky Adventure', 'Animal Planet': 'Animal Planet', ID: 'Investigation Discovery', 'TNT Sport BoxOffice': 'TNT Sports Box Office', TNTSBoxOff2HD: 'TNT Sports Box Office 2', 'Disney Jr HD': 'Disney Jr.', 'SkyHistory2HD': 'Sky History 2', 'Sky History2': 'Sky History 2',
  },
  IT: { Rai1: 'Rai 1', Rai2: 'Rai 2', Rai3: 'Rai 3', Rai4: 'Rai 4', Rai5: 'Rai 5', RaiMovie: 'Rai Movie', RaiPremium: 'Rai Premium', RaiGulp: 'Rai Gulp', RaiYoyo: 'Rai Yoyo', RaiStoria: 'Rai Storia', RaiNews24: 'Rai News 24', RaiSport: 'Rai Sport', 'RAI Sport': 'Rai Sport', 20: '20 Mediaset', 'TOPcrime HD': 'Top Crime', '27 Twentyseven': 'Twentyseven', 'Eurosport Italia': 'Eurosport 1', 'Eurosport 2 Italia': 'Eurosport 2' },
  FR: { 'franceinfo:': 'franceinfo', 'France info': 'franceinfo', 'La chaine l’Équipe': "L'Équipe", 'LCP-AN-PS': 'LCP / Public Sénat', 'CANAL+CINEMA S': 'CANAL+ Cinéma(s)', 'CANAL+SPORT': 'CANAL+ Sport', 'CANAL+FOOT': 'CANAL+ Foot', 'CANAL+SPORT360': 'CANAL+ Sport 360', 'CANAL+KIDS': 'CANAL+ Kids', 'CANAL+DOCS': 'CANAL+ Docs', 'TV5 Monde': 'TV5MONDE', 'CNews': 'CNEWS', 'France 3 - Paris Ile-de-France': 'France 3 Paris' },
  ES: { '#Vamos': 'M+ #Vamos', 'Canal 24 horas': 'Canal 24 Horas', 'tvG2': 'TVG2' },
  US: {
    'ABC National Feed': 'ABC', 'CBS Streaming SD East feed': 'CBS', 'NBC East Stream': 'NBC', 'PBS Stream': 'PBS', 'CW Plus East': 'The CW', 'FS1 Fox Sports 1': 'FS1', 'FS2 Fox Sports 2': 'FS2', 'Turner Classic Movies': 'TCM', 'AMC HD': 'AMC', 'A and E HD East': 'A&E', 'Me TV Network': 'MeTV', 'Univision Network': 'Univision', 'Telemundo Satellite Feed': 'Telemundo', 'Fox News Channel': 'Fox News', 'Home and Garden Television': 'HGTV', 'Oprah Winfrey Network': 'OWN', 'HBO East': 'HBO', 'MTV - Music Television': 'MTV', 'ION Television': 'ION', 'Investigation Discovery': 'Investigation Discovery', 'Paramount+ with Showtime': 'Paramount+ with Showtime', 'MS NOW': 'MS NOW', 'Trinity Broadcasting Network': 'TBN', CSPAN: 'C-SPAN', CSPAN2: 'C-SPAN 2', CSPAN3: 'C-SPAN 3',
  },
};

// Schreibweisen, die denselben Sender meinen (nach norm ohne Leerzeichen).
const GLEICH = { orf3: 'orfiii', orfsportplus: 'orfsport', servustvosterreich: 'servustv', rtl2: 'rtlzwei', pro7: 'prosieben', rtlnitro: 'nitro', skyoned: 'skyone', ard: 'daserste', nachrichtenfernsehenntv: 'ntv', swr: 'swrsr', disneytv: 'disneychannel', artedeutsch: 'arte', artefrancais: 'arte', deluxemusic: 'deluxemusic', filmfour: 'film4', tele5: 'tele5', '13thstreetuniversal': '13thstreet', syfyhd: 'syfy', warnertvnext: 'warnertvnext', tv5mondeeurope: 'tv5monde', fixfoxitv: 'fixfoxi', kinowelt: 'kinowelttv', anixeserie: 'anixe', phoenixtv: 'phoenix', arte: 'arte', scifi: 'syfy', '20': '20mediaset', lachaineinfolci: 'lci', dmaxuk: 'dmax', dmaxitalia: 'dmax', historyit: 'history', raisport: 'raisport', skycrimeit: 'skycrime', lequipe: 'lequipe', lachainelequipe: 'lequipe', antena3int: '-', ricotv: 'ric', rictv: 'ric', puls8: 'puls8', pulsacht: 'puls8', tf1seriesfilms: 'tf1seriesfilms', lachaineparlementaire: 'lcppublicsenat', tmc: 'tmc', cstarf: 'cstar', motorvision: 'motorvisiontv', '4seven': '4seven', u2dave: 'udave', bbcthreecbbc: 'bbcthree', channel5: '5', channel5hd: '5', skysportaustria: 'skysportaustria', tve24h: 'canal24horas' };
export function kurz(name) {
  const plus = String(name).replace(/\+/g, ' plus ').replace(/\bHD\b|\bUHD\b/g, ' ');
  let k = norm(plus).replace(/ /g, '').replace(/hd$/, '');
  if (/^orfsport/.test(k)) k = 'orfsport';
  return GLEICH[k] || k;
}

// Heimatland von Sendern, die in fremden Dateien stehen. '-' heißt: nicht aufnehmen.
const HEIMAT = [
  [/^(orf|atv2?$|puls (4|24)|servus|oe24|kurier|w24|okto|ländle|tirol|oberösterreich|sky sport austria|r9)/i, 'AT'],
  [/^(srf|3\+|4\+|5\+|6\+|puls (8|acht)|star tv|rsi|rts )/i, 'CH'],
  [/^(bbc|itv|sky news$)/i, 'GB'], [/^(rai ?\d|canale 5|rtl 102)/i, 'IT'],
  [/^(tv5|canal\+|france \d|france 24|euronews|mezzo)/i, 'FR'],
  [/^(cnn int|cnn$|cnbc|bloomberg|fox (news|business)|sky news)/i, 'US'],
  [/^(cnn t|dr\d|belgien|tv2$|show turk|turkmax|kanal 7|euro ?d$|euro star|al jazeera|nhk|now us|trace|nautical)/i, '-'],
];

const CH_LISTE = /^(srf|rts \d|rsi|3\+|4\+|5\+|6\+|7\+|puls 8|tv24$|tv25$|s1$|swiss1|star tv|tele ?(züri|1|bärn|m1|basel|top|z$|d$|bielingue|ticino|zentral)|tvo$|tv (südost|rhein|oberwallis|onex)|kanal 9|canal 9|canal alpha|léman|la télé|carac|shf|auftanken|blue (sport|zoom)|mysports|swiss sport|bodensee|regiotv|rhône|genève|tvm3|loly|helvetia|network-tv)/i;
const FR_LISTE = /^(tf1|france \d$|france info|franceinfo|france·tv|france tv|la 1ère|arte$|m6|w9|tmc|tfx|6ter|gulli|c8|cstar|canal\+|cnews|bfm (tv|business|2)|bfm2|lci|lcp|chérie|t18|novo19|rmc|l.?équipe|la chaine l.équipe|nrj|paris première|téva|rtl9|ab1|série|serie|13ème|syfy|warner|tv ?breizh|tcm|comedy|mtv|mangas|nickelodeon$|nickelodeon (junior|teen)|boomerang$|cartoon|tiji|canal j|disney|dreamworks|be ?in|eurosport|dazn|equidia|automoto|golf|journal du golf|sport en france|auto plus|ushuaia|trek|animaux|science|toute l|discovery|tlc|museum|mezzo|melody|kto|euronews|france 24$|tv5|i24 news$|crime district|action|explore|luxe|my zen|chasse|téléfilms|enquêtes|téva|ocs|novelas|polar|e! ent|tvmonaco|tv monaco|cdirect|le figaro|after foot|mgg|maison|olplay|marmiton|top santé|20 minutes|j.irai)/i;
const GB_AUS = /\bR(adio)?\d?\b|radio|^BBC (R|Asian|6|WS|RB)|^BBC One (?!Lon)|^BBC Two (NI|Wal)|Heart|Capital|Smooth|Classic FM|LBC|Greatest Hits|talkSPORT|Virgin Radio|RTÉ|WRN|STV|Channel Islands|Sussex|Bristol|Zee|SONY|Utsav|COLORS|Colors|B4U|ARY|GEO|HUM|Islam|IQRA|Eman|Noor|Takbeer|Sikh|Sangat|Sanskar|PTC|PUNJAB|Panjab|Pitaara|Kanshi|MATV|Madani|Deen|Akaal|Ahlebait|Aastha|AAJ|NDTV|NTV|KTV|iON|TV One|Channels 24|Arise|Ayozat|New Vision|ATN|TVC|PCNE|Arabia|High Street|Best Direct|TJC|Jewellery|Cruise1st|Warehouse|Word Network|LoveWorld|Good News|Faith World|SonLife|revelation|Daystar|DAYSTAR|GOD|EWTN|TBN|TalkRadio|CHSTV|Together|Virgin Media|Live 360|NHK|Arirang|TRT|FRANCE/;
const IT_AUS = /^Mediaset Italia|^RaiRadio|^Radio Freccia|Voices|^(Sky News|CNN|Fox|CNBC|Bloomberg|France 24|Al Jazeera|NHK)|^Euronews/i;
const ES_AUS = /BAR|Bar$|Avances|^(Al Jazeera|BBC World|CGTN|CNBC|CNN|Deutsche|France 24|NHK|Euronews|TV5|TVi|TV Chile|Pro TV|Cuba|El Trece|teleSUR|Venevis|Andorra|Pirineus|Nuestra|EWTN|EsTu|VE PLUS|Rek|Bloomberg)|ON$|Internet$|INT\.|Global$|Internacional$|Europa$|SAT$/;
const US_AUS = /Pacific|West\b(?! TV)|Spectrum|News 12|Outer Market|Overflow|Alternate|\(Alt|Chicago|NBC Sports (Bay|Boston|California|Northwest|Phila)|^(MSG|NESN|New England|NECN|Yes Net|SNY|Marquee|Altitude|ROOT|MASN|CHSN|SportsNet|Space City|Monumental|Arizona|Gulf Coast|Peachtree|WAPA|LOCALISH|Local|WRR|DZMM|Rai |Mediaset|Saigon|VGN|TViet|Vietface|S-channel|Vien|VIETV|Film 24h|Honvi|Little Saigon|Nippon|NHK|Phoenix|CCTV|China|Charming|CTI|CBO|The Filipino|\[TFC|GMA|Pinoy|Cinema One|OPM|MYX|Sari|ABS|Kapatid|SBS|MBC|PI KBS|YTN|KBS|LifeS|EBS|MBN|Tan|Danbi|DTV|GZTV|88|iCable|i-CABLE|Rede|RTV|Cinema Dinamita|Anheuser|Barvanna|Sony (KAL|MIX)|Zee|ATN|and TV|AAPKA|Golden Eagle|Prime Revenue|DirecTV|DIRECTV|QVC|HSN|Home Shopping|Jewelry|Shop|SHOP|GEMS|Oferta|Compre|NBA League Pass|MLS Direct|Willow 2|Vevo|SUMtv|3ABN|INFAST|BINGE|PBS Kids|Dabl Network|ACC Digital|Big 12|CBS West|NBC West|CBS News Nat)/;

const saeubern = {
  CH: (id) => id.replace(/\.ch$/, '').replace(/\./g, ' '),
  GB: (id) => id.replace(/\.uk$/, '').replace(/\./g, ' ').replace(/ and /g, '&').replace(/ HD$/, ''),
  FR: (id) => id.replace(/\.+fr$/, '').replace(/\./g, ' ').replace(/ and /g, ' & '),
  US: (id) => id.replace(/\.us2$/, '').replace(/\./g, ' ').replace(/ \(US\)$| HD \(US\)$/, '').replace(/ HD$/, '').trim(),
};

/** Ergibt { k, name, home } oder null, wenn der Sender nicht in die App soll. */
export function senderAus(land, id, anzeige) {
  let roh = (saeubern[land] ? saeubern[land](id) : anzeige).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (land === 'IT') roh = roh.replace(/\s{0,3}\d{3,4}$/, (z) => (/^Sky Sport/.test(roh) || /102\.5/.test(roh) ? z : '')).replace(/ HD$/, '').trim();
  if (EROTIK.test(roh) || EROTIK.test(id) || NEBEN.test(roh)) return null;
  const n = NAMEN[land] || {};
  const name = (n[roh] || n[roh + ' HD'] || roh).replace(/(?<!U) ?HD$/, '').replace(/^CANAL\+ UHD$/, 'CANAL+').replace(/^BBC NEWS$/, 'BBC News');
  if (land === 'CH' && !CH_LISTE.test(name)) return null;
  if (land === 'CH' && /blue Sport \d+ (direct|Live)|\(Logo/.test(name)) return null;
  if (land === 'FR' && (!FR_LISTE.test(name) || /24\/24$|TEST/.test(name))) return null;
  if (land === 'GB' && GB_AUS.test(roh)) return null;
  if (land === 'IT' && IT_AUS.test(name)) return null;
  if (land === 'ES' && ES_AUS.test(name) && !/^(Canal Sur|TVG)$/.test(name)) return null;
  if (land === 'US' && US_AUS.test(roh)) return null;
  let home = land;
  if (land === 'AT' || land === 'DE') {
    home = 'DE';
    for (const [re, h] of HEIMAT) if (re.test(name)) { home = h; break; }
    if (home === '-') return null;
  }
  const kn = kurz(name);
  if (!kn || kn === '-') return null;
  return { k: `${home}:${kn}`, name, home };
}

// Fehler der Quelle (geprüft am 27.12.2026 gegen blue TV): Diese Einträge sind in UTC geschrieben, tragen aber die Zone von Paris.
export const zoneFalsch = (land, id, zone) => land === 'FR' && /^\+0[12]00/.test(zone) && /\.\.fr$|^(La\.1ère|France\.TV\.|france·tv|France\.info)/.test(id);

// Übliche Reihenfolge der wichtigsten Sender. Der Rest folgt nach Namen.
export const REIHE = {
  AT: ['ORF 1', 'ORF 2', 'ORF III', 'ORF SPORT +', 'ServusTV', 'ATV', 'PULS 4', 'ATV2', 'PULS 24', 'oe24.TV', 'KURIER TV', 'W24', 'Das Erste', 'ZDF', 'RTL', 'SAT.1', 'ProSieben', 'VOX', 'RTLZWEI', 'kabel eins', '3sat', 'ARTE', 'BR', 'ZDFneo', 'ONE', 'sixx', 'NITRO', 'DMAX', 'Tele 5', 'SUPER RTL', 'KIKA', 'SPORT1', 'Eurosport 1', 'SRF 1', 'SRF zwei', 'Sky Sport Austria', 'Sky Sport Austria 1'],
  DE: ['Das Erste', 'ZDF', 'RTL', 'SAT.1', 'ProSieben', 'VOX', 'kabel eins', 'RTLZWEI', '3sat', 'ARTE', 'ZDFneo', 'ZDFinfo', 'ONE', 'WDR', 'NDR', 'BR', 'SWR/SR', 'MDR', 'HR', 'RBB', 'NITRO', 'RTLup', 'sixx', 'SAT.1 Gold', 'ProSieben MAXX', 'DMAX', 'Tele 5', 'SUPER RTL', 'KIKA', 'SPORT1', 'Eurosport 1', 'ntv', 'WELT', 'PHOENIX'],
  CH: ['SRF 1', 'SRF zwei', 'SRF info', 'RTS 1', 'RTS 2', 'RSI La 1', 'RSI La 2', '3+', '4+', '5+', '6+', 'TV24', 'TV25', 'S1', 'PULS 8', 'blue Zoom D', 'TeleZüri'],
  GB: ['BBC One', 'BBC Two', 'ITV1', 'Channel 4', 'Channel 5', 'BBC Three', 'BBC Four', 'ITV2', 'ITV3', 'ITV4', 'E4', 'More4', 'Film4', 'BBC News', 'Sky News', 'Sky Sports Main Event', 'Sky Sports Premier League', 'Sky Sports Football', 'Sky Sports F1', 'TNT Sports 1', 'TNT Sports 2'],
  IT: ['Rai 1', 'Rai 2', 'Rai 3', 'Rete 4', 'Canale 5', 'Italia 1', 'LA7', 'TV8', 'Nove', '20 Mediaset', 'Rai 4', 'Rai 5', 'Rai Movie', 'Rai Sport', 'Sky Sport Uno', 'Sky Sport Calcio', 'Sky Sport F1'],
  FR: ['TF1', 'France 2', 'France 3', 'CANAL+', 'France 5', 'M6', 'Arte', 'W9', 'TMC', 'TFX', 'France 4', 'CSTAR', 'Gulli', 'BFM TV', 'CNEWS', 'LCI', 'franceinfo', "L'Équipe", '6ter', 'T18', 'NOVO19', 'beIN SPORTS 1', 'Eurosport 1'],
  ES: ['La 1', 'La 2', 'Antena 3', 'Cuatro', 'Telecinco', 'laSexta', 'Teledeporte', 'Clan TVE', 'Canal 24 Horas', 'Neox', 'Nova', 'Mega', 'TRECE', 'GOL PLAY', 'Movistar Plus+', 'M+ LALIGA TV', 'DAZN F1', 'DAZN LaLiga'],
  US: ['ABC', 'CBS', 'NBC', 'PBS', 'The CW', 'ESPN', 'ESPN2', 'FS1', 'TNT', 'TBS', 'USA Network', 'CNN', 'Fox News', 'MS NOW', 'NFL Network', 'NBA TV', 'MLB Network', 'NHL Network', 'HBO', 'AMC', 'FX', 'Univision', 'Telemundo'],
};
const rang = Object.fromEntries(Object.entries(REIHE).map(([l, r]) => [l, new Map(r.map((n, i) => [kurz(n), i]))]));
export function sortiere(land, liste) {
  const r = (s) => rang[land].get(s.k.split(':')[1]) ?? 900;
  const heim = (s) => (land === 'AT' && s.home === 'AT' ? 0 : 1);
  return [...liste].sort((a, b) => r(a) - r(b) || heim(a) - heim(b) || a.name.localeCompare(b.name, 'de', { numeric: true, sensitivity: 'base' }));
}
/** Gehört der Sender in den Reiter Programm dieses Landes? Österreich zeigt auch die dort üblichen fremden Sender. */
export const inListe = (land, quelle, home, k = '') => home === land || (land === 'AT' && (quelle === 'AT' || AUCH_IN_AT.test(k)));
// Sky und DAZN gibt es auch in Österreich. Die österreichische Quelldatei nennt ihre deutschen Sender aber nur zum Teil.
const AUCH_IN_AT = /^DE:(sky|dazn|13thstreet$|universaltv$|syfy$)/;
