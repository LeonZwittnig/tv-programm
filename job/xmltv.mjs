// Liest XMLTV-Dateien. Inhalte sind nur Daten: Es wird Text gelesen, nichts ausgeführt.
import zlib from 'node:zlib';
export const entpacke = (daten) => zlib.gunzipSync(daten, { maxOutputLength: 480e6 }).toString('utf8');
const NAMEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const entziffern = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, t) => t.replace(/&/g, '&amp;'))
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (g, e) => {
    if (e[0] !== '#') return NAMEN[e.toLowerCase()] ?? g;
    const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1);
    return c > 8 && c <= 0x10ffff && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : '';
  }).replace(/&(quot|apos|amp|#0?39);/g, (g, e) => NAMEN[e] ?? "'").replace(/\\[nrt]/g, ' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim();

/** "20261227201500 +0100" -> Minuten seit 1970 (UTC). Ohne Zone gilt UTC. */
export function xmlZeit(s) {
  const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*(?:([+-])(\d\d):?(\d\d)|Z|UTC)?/.exec(s || '');
  if (!m) return NaN;
  const v = m[7] ? (m[7] === '-' ? -1 : 1) * (+m[8] * 60 + +m[9]) : 0;
  return Math.round((Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))) / 60000) - v;
}
const attr = (kopf, n) => { const m = new RegExp(`\\b${n}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(kopf); return m ? entziffern(m[2] ?? m[3]) : ''; };
const RE = {};
const alle = (koerper, tag) => { const re = (RE[tag] ||= new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g')); re.lastIndex = 0; const aus = []; let m; while ((m = re.exec(koerper))) aus.push(entziffern(m[1])); return aus; };

export function* bloecke(xml, tag) {
  const auf = `<${tag} `, zu = `</${tag}>`;
  for (let i = xml.indexOf(auf); i >= 0;) {
    const kopfEnde = xml.indexOf('>', i), leer = xml[kopfEnde - 1] === '/';
    const ende = leer ? kopfEnde : xml.indexOf(zu, kopfEnde);
    if (kopfEnde < 0 || ende < 0) return; // abgeschnittene Datei
    yield [xml.slice(i, kopfEnde + 1), leer ? '' : xml.slice(kopfEnde + 1, ende)];
    i = xml.indexOf(auf, ende);
  }
}
export function* sender(xml) { for (const [k, b] of bloecke(xml, 'channel')) { const id = attr(k, 'id'); yield { id, name: alle(b, 'display-name')[0] || id }; } }
/** zoneFalsch(sender, zone): Ziffern sind UTC, die angegebene Zone ist falsch. */
export function* sendungen(xml, will = () => true, zoneFalsch = () => false) {
  for (const [k, b] of bloecke(xml, 'programme')) {
    const ch = attr(k, 'channel');
    if (!will(ch)) continue;
    const a = attr(k, 'start'), z = attr(k, 'stop'), utc = zoneFalsch(ch, a.slice(15));
    const start = xmlZeit(utc ? a.slice(0, 14) : a), ende = xmlZeit(utc ? z.slice(0, 14) : z), titel = alle(b, 'title')[0];
    if (!titel || !(ende > start) || ende - start > 48 * 60) continue;
    yield { ch, start, ende, titel, unter: alle(b, 'sub-title')[0] || '', text: alle(b, 'desc')[0] || '', kat: alle(b, 'category'), alt: b.includes('<previously-shown'), neu: b.includes('<premiere'), wert: +(/<star-rating system="(?:TMS|Comercial)">\s*<value>([\d.]+)/.exec(b)?.[1] || 0), spr: alle(b, 'language')[0] || '' };
  }
}
