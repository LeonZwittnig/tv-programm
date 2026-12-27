// Liest Termine aus dem Quelltext von Wikipedia-Seiten: Tabellen und Spielkästen. Inhalte sind nur Daten.
import { entziffern } from './xmltv.mjs';

const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const zwei = (n) => String(n).padStart(2, '0');
// Vorlagen, deren Text zählt. Alle anderen Vorlagen (Flaggen, Fußnoten, Quellen) fallen weg.
const TEXT = /^(nowrap|nobold|nobr|small|big|sort|center|ill|abbr|tooltip)$/i;
function vorlage(inhalt, land) {
  const t = inhalt.split('|'), n = t[0].trim(), f = t.slice(1).filter((x) => !/^\s*[\w-]+\s*=/.test(x));
  if (/^(start ?date|dts|date table sorting|date)$/i.test(n)) {
    const z = f.map((x) => x.trim());
    if (/^\d{4}$/.test(z[0] || '') && +z[1] && +z[2]) return `${+z[2]} ${MON[z[1] - 1]} ${z[0]}`;
    return z.join(' ').replace(/^(\d{4}) /, '');
  }
  if (/^sort$/i.test(n)) return f[1] || '';
  if (/^(hb|hb-rt|hb-big|fb|fb-rt|ih|ih-rt|bk|bk-rt|vb|vb-rt|ru|ru-rt|cr|cr-rt)$/i.test(n)) return land(f[0]?.trim() || '');
  if (/^(flagcountry|flagu|flag)$/i.test(n)) return land(f[0]?.trim() || '') || f[0];
  if (/^(nbsp|spaces?|0|nbs)$/i.test(n)) return ' ';
  return TEXT.test(n) ? f[0] || '' : '';
}
/** Wikitext -> reiner Text */
export function rein(s, land = (x) => x) {
  let t = String(s).replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '');
  for (let i = 0; i < 6 && t.includes('{{'); i++) t = t.replace(/\{\{([^{}]*)\}\}/g, (_, x) => vorlage(x.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1'), land));
  t = t.replace(/\[\[(?:file|image|datei):[^\]]*\]\]/gi, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1');
  return entziffern(t.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/'{2,}|[†‡]/g, '').replace(/&nbsp;|&thinsp;/g, ' ').replace(/&ndash;/g, '–')).trim();
}
/** Alle Tabellen der Seite als Zeilen von Rohtext-Zellen. rowspan und colspan sind aufgelöst. Die Überschriften darüber stehen in .ueber */
export function tabellen(text) {
  const aus = [], offen = [], pfad = [];
  let t = null;
  const zelle = (roh, kopf) => {
    // "style=… | Inhalt": Die Angaben vor dem ersten freien Strich gehören zur Zelle.
    let tiefe = 0, i = 0;
    for (; i < roh.length; i++) { const z = roh.slice(i, i + 2); if (z === '{{' || z === '[[') { tiefe++; i++; } else if (z === '}}' || z === ']]') { tiefe--; i++; } else if (roh[i] === '|' && !tiefe) break; }
    const an = i < roh.length && /=|^\s*nowrap\s*$/i.test(roh.slice(0, i)) ? roh.slice(0, i) : null;
    const zahl = (n) => Math.min(60, +(new RegExp(`${n}\\s*=\\s*"?\\s*(\\d+)`, 'i').exec(an || '')?.[1] || 1));
    return { text: an === null ? roh : roh.slice(i + 1), kopf, r: zahl('rowspan'), c: zahl('colspan') };
  };
  const trenne = (z, kopf) => {
    const teile = []; let tiefe = 0, vor = 0;
    for (let i = 0; i < z.length; i++) { const p = z.slice(i, i + 2); if (p === '{{' || p === '[[') { tiefe++; i++; } else if (p === '}}' || p === ']]') { tiefe--; i++; } else if (!tiefe && (p === '||' || (kopf && p === '!!'))) { teile.push(z.slice(vor, i)); vor = i + 2; i++; } }
    return [...teile, z.slice(vor)];
  };
  const fertig = (t) => {
    const zeilen = [], haengt = [];
    for (const z of t.zeilen) {
      if (!z.length) continue;
      const aus = []; let i = 0;
      const nimm = () => { while (haengt[i]?.r > 0) { haengt[i].r--; aus[i] = haengt[i].z; i++; } };
      for (const c of z) { nimm(); for (let n = 0; n < c.c; n++) { aus[i] = c; if (c.r > 1) haengt[i] = { r: c.r - 1, z: { ...c, geerbt: true } }; i++; } }
      nimm(); zeilen.push(aus);
    }
    return zeilen;
  };
  for (const l of text.split('\n')) {
    const z = l.trim(), h = /^(={2,6})\s*(.*?)\s*\1\s*$/.exec(z);
    if (h) { pfad.length = h[1].length - 2; pfad[h[1].length - 2] = rein(h[2]); continue; }
    if (z.startsWith('{|')) { offen.push(t); t = { zeilen: [[]], titel: '', ueber: [...pfad].filter(Boolean) }; continue; }
    if (!t) continue;
    if (z.startsWith('|}')) { const f = fertig(t); f.titel = t.titel; f.ueber = t.ueber; aus.push(f); t = offen.pop() || null; continue; }
    const r = t.zeilen.at(-1);
    if (z.startsWith('|+')) t.titel = z.slice(2);
    else if (z.startsWith('|-')) t.zeilen.push([]);
    else if (z[0] === '|' || z[0] === '!') for (const c of trenne(z.slice(1), z[0] === '!')) r.push(zelle(c, z[0] === '!'));
    else if (r.length) r.at(-1).text += '\n' + l;
  }
  return aus;
}
/** Spielkästen ({{football box}}, {{handballbox}} …) als Objekte mit Rohtext. */
export function kaesten(text, muster = /\{\{\s*(?:#invoke:\s*)?(?:football|handball|basketball|rugby|ice ?hockey|icehockey)[ _]?box[^\n|]*/gi) {
  const aus = [], ueber = [...text.matchAll(/^(={2,6})\s*(.*?)\s*\1\s*$/gm)];
  for (const m of text.matchAll(muster)) {
    let tiefe = 0, i = m.index;
    for (; i < text.length; i++) { const z = text.slice(i, i + 2); if (z === '{{') { tiefe++; i++; } else if (z === '}}') { i++; if (!--tiefe) break; } }
    const o = {};
    for (const f of text.slice(m.index, i - 1).matchAll(/^\s*\|\s*(\w+)\s*=[ \t]*(.*)$/gm)) o[f[1].toLowerCase()] = f[2];
    o.ueber = rein(ueber.findLast((u) => u.index < m.index)?.[2] || '');
    if (o.date) aus.push(o);
  }
  return aus;
}
/**
 * Liest "2–3 January", "30 January – 2 February", "Jan 24", "4 Jan 11 Jan", "19 Jan 2027".
 * Steht nur "1–10" da, gilt monat (1–12). "31–4 February" beginnt im Monat davor.
 * jahrVon(monat) ergibt das Jahr, wenn keines dasteht. Ergibt [von, bis] als Tage oder null.
 */
export function datum(s, jahrVon, monat = 0) {
  if (monat && /^\s*\d{1,2}(\s*[‒–—-]\s*\d{1,2})?\s*$/.test(s)) s += ' ' + MON[monat - 1];
  // "1–13 November" unter der Überschrift Oktober: Der Bewerb beginnt im Oktober.
  const lang = monat && /^\s*(\d{1,2})\s*[‒–—-]\s*(\d{1,2}\s+([A-Za-z]{3})[a-z]*.*)$/.exec(s);
  if (lang && MON.indexOf(lang[3].toLowerCase()) + 1 !== monat) s = `${lang[1]} ${MON[monat - 1]} - ${lang[2]}`;
  const t = s.replace(/[‒–—−]/g, '-').replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, '$1').replace(/\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b[, ]*/gi, ' ');
  const M = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', aus = [];
  const vormonat = (m) => MON[(MON.indexOf(m.toLowerCase().slice(0, 3)) + 11) % 12];
  const nimm = (d, m, j) => { const mm = MON.indexOf(m.toLowerCase().slice(0, 3)) + 1, x = `${j || jahrVon(mm)}-${zwei(mm)}-${zwei(d)}`; if (new Date(x + 'T12:00:00Z').toISOString().slice(0, 10) === x) aus.push(x); };
  const tm = [...t.matchAll(new RegExp(`(\\d{1,2})(?:\\s*[-&/]\\s*(\\d{1,2}))?\\s+${M}(?:,?\\s*(\\d{4}))?`, 'gi'))], mt = [...t.matchAll(new RegExp(`${M}\\s+(\\d{1,2})(?!\\d)(?:\\s*[-&/]\\s*(\\d{1,2})(?!\\d))?(?:,?\\s*(\\d{4}))?`, 'gi'))];
  try {
    if (tm.length && (!mt.length || tm[0].index <= mt[0].index)) for (const m of tm) { const vor = +m[2] < +m[1], v = vor ? vormonat(m[3]) : m[3]; nimm(+m[1], v, vor && v === 'dec' && m[4] ? m[4] - 1 : m[4]); if (m[2]) nimm(+m[2], m[3], m[4]); }
    else for (const m of mt) { nimm(+m[2], m[1], m[4]); if (m[3]) nimm(+m[3], m[1], m[4]); }
  } catch { return null; }
  if (!aus.length) return null;
  const bis = aus.at(-1) < aus[0] ? aus[0] : aus.at(-1);
  return [aus[0], bis];
}
