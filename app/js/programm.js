// Reiter Programm: ein Rollbereich für beide Richtungen. Nur der sichtbare Ausschnitt steht im Dokument.
import { zustand, lade } from './daten.js';
import { E, favorit, sichere } from './speicher.js';
import { sichtbar } from './bezahl.js';
import { $, el, zeichen, blatt, zeigeSendung, senderName, landName, heimat, meldung } from './ui.js';
import { zeitpunkt, uhrzeit, tagVon, tagPlus, tagName, tagKnapp, jetzt, MONATE, standText } from './zeit.js';
import { oeffneOrdnen } from './ordnen.js';

export const PX = 4, ZEILE = 64, VOR = 60; // Pixel je Minute, Zeilenhöhe, Abstand des Bezugspunkts vom Senderrand
let feld, inhalt, leiste, spalte, linie, punkt, datum, standZeile, tagvor, tagnach;
let basis = 0, ende = 0, land = '', sender = [], reihen = new Map(), tage = new Map(), stand = new Map();
const bloecke = new Map(), ticks = new Map(), namen = new Map();
let fenster = null, geplant = false, bezugsTag = '', bereit = false;

/** Reihe eines Senders über alle Tage: Sendungen, Lücken („leer“) und nicht geladene Tage („laedt“, „fehlt“). */
export function baueReihe(k, basis, liste, holeTag) {
  const aus = []; let pos = basis;
  const block = (s, e, art) => { const v = aus.at(-1); if (v && v.art === art && v.e === s) v.e = e; else aus.push({ s, e, art }); };
  for (const [tag, von, bis] of liste) {
    const t = holeTag(tag);
    if (typeof t === 'string') { const a = Math.max(pos, von); if (a > pos) block(pos, a, 'leer'); if (a < bis) { block(a, bis, t); pos = bis; } continue; }
    for (const p of t?.[k] || []) {
      const s = Math.max(p[0], pos), e = p[0] + p[1];
      if (e <= s) continue;
      if (s - pos >= 5) block(pos, s, 'leer');
      aus.push({ s: s - pos < 5 ? pos : s, e, art: 'sendung', p }); pos = e;
    }
    // Vor einem nicht geladenen Tag endet die Lücke an der Tagesgrenze.
    if (pos < bis && aus.at(-1)?.art !== 'leer') { block(pos, bis, 'leer'); pos = bis; } else if (pos < bis) { aus.at(-1).e = bis; pos = bis; }
  }
  // Eine Lücke bis zum Tagesende, auf die direkt eine Sendung folgt, bleibt eine echte Lücke. Kurze Reste unter 5 Minuten fallen weg.
  return aus.filter((b) => b.art !== 'leer' || b.e - b.s >= 5);
}

export function starte() {
  feld = $('#gitter'); datum = $('#datum'); standZeile = $('#stand');
  leiste = el('div.leiste', { role: 'button', tabIndex: 0, 'aria-label': 'Zeitleiste. Tippen öffnet die Hauptzeiten.', onclick: zeigeZeiten, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zeigeZeiten(); } } });
  const ecke = el('button.ecke', { type: 'button', 'aria-label': 'Sender ordnen', onclick: (e) => { e.stopPropagation(); oeffneOrdnen(land, zeichne); } }, zeichen('ordnen'), el('span', { textContent: 'Ordnen' }));
  punkt = el('div.jetztpunkt'); linie = el('div.jetztlinie'); spalte = el('div.spalte'); inhalt = el('div.inhalt', {}, spalte, linie);
  leiste.append(ecke, punkt); feld.append(leiste, inhalt);
  feld.addEventListener('scroll', plane, { passive: true });
  inhalt.addEventListener('click', tippe);
  datum.addEventListener('click', zeigeTage);
  tagvor = $('#tagvor'); tagnach = $('#tagnach');
  tagvor.addEventListener('click', () => geheZu(nachbar(-1))); tagnach.addEventListener('click', () => geheZu(nachbar(1)));
  new ResizeObserver(() => { fenster = null; plane(); }).observe(feld);
  addEventListener('online', () => { let neu = false; for (const [t, v] of tage) if (v === 'fehlt') { tage.delete(t); neu = true; } if (neu) { reihen.clear(); fenster = null; plane(); } });
}
const breite = () => spalte.offsetWidth;
const x = (m) => (m - basis) * PX;
/** Zeit am Bezugspunkt */
export const bezug = () => basis + (feld.scrollLeft + VOR) / PX;

export function springe(m, weich = false) {
  const ziel = Math.max(0, x(m) - VOR), nah = Math.abs(ziel - feld.scrollLeft) < feld.clientWidth * 2.5 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  feld.scrollTo({ left: ziel, behavior: weich && nah ? 'smooth' : 'instant' }); plane();
}

/** Beginn eines gewählten Tages: heute die aktuelle Zeit, sonst 9 Uhr. */
export const tagesbeginn = (tag, m = jetzt()) => (tag === tagVon(m) ? m : zeitpunkt(tag, '09:00'));
function geheZu(tag) { if (tag) springe(tagesbeginn(tag)); }
/** Nächster Tag mit Daten in dieser Richtung. */
function nachbar(richtung) { const l = zustand.index?.laender[land]?.tage || []; return richtung > 0 ? l.find((t) => t > bezugsTag) : l.findLast((t) => t < bezugsTag); }

/** Baut den Reiter neu auf: nach neuen Daten, Länderwechsel oder geänderter Senderfolge. */
export function zeichne({ sprung } = {}) {
  const i = zustand.index, l = i?.laender[E.land], alt = bereit ? bezug() : null, landNeu = land !== E.land;
  land = E.land;
  $('#programm .leer')?.remove();
  feld.hidden = !l;
  if (!l) { bereit = false; $('#programm').append(el('p.leer', { textContent: zustand.offline ? 'Keine Daten. Verbinde das Handy mit dem Internet und öffne die App neu.' : 'Keine Daten für dieses Land.' })); datum.firstChild.textContent = 'Keine Daten'; tagvor.disabled = tagnach.disabled = true; standZeile.textContent = ''; return; }
  const erster = l.tage[0], letzter = l.tage.at(-1);
  basis = zeitpunkt(erster); ende = zeitpunkt(tagPlus(letzter, 1));
  sender = sichtbar(l.sender, land); reihen.clear(); tage.clear(); stand.clear();
  for (const m of [bloecke, ticks, namen]) { for (const e of m.values()) e.remove(); m.clear(); }
  leiste.style.width = inhalt.style.width = `calc(var(--spalte) + ${x(ende)}px)`;
  inhalt.style.height = sender.length * ZEILE + 'px';
  $('#programm .ohne')?.remove();
  if (!sender.length) $('#programm').append(el('p.leer.ohne', { textContent: 'Alle Sender sind ausgeblendet. Blende sie in den Einstellungen ein.' }));
  if (landNeu) feld.scrollTop = 0;
  fenster = null; bezugsTag = ''; bereit = true;
  springe(sprung ?? alt ?? jetzt());
  zeigeStand(); render();
}
function plane() { if (!geplant) { geplant = true; requestAnimationFrame(() => { geplant = false; render(); }); } }

function holeTag(tag) {
  const l = zustand.index.laender[land];
  if (!l.tage.includes(tag)) return {};
  const t = tage.get(tag);
  return t === undefined ? 'laedt' : t;
}
function brauche(tag) {
  const l = zustand.index.laender[land], fuer = zustand.index;
  if (!l.tage.includes(tag) || tage.has(tag)) return;
  tage.set(tag, 'laedt');
  const fertig = (wert) => { if (fuer !== zustand.index || land !== E.land || !tage.has(tag)) return; tage.set(tag, wert); reihen.clear(); fenster = null; zeigeStand(); plane(); };
  lade(`prog/${land}/${tag}.json`).then((r) => { if (r.stand) stand.set(tag, r.stand); else stand.delete(tag); fertig(r.inhalt); }, () => fertig('fehlt'));
}
let tagliste = [];
function reihe(k) {
  let r = reihen.get(k);
  if (!r) reihen.set(k, (r = baueReihe(k, basis, tagliste, holeTag)));
  return r;
}
const ersterAb = (r, m) => { let a = 0, b = r.length; while (a < b) { const c = (a + b) >> 1; if (r[c].e <= m) a = c + 1; else b = c; } return a; };

export function render() {
  if (!bereit || feld.offsetParent === null) return;
  const sl = feld.scrollLeft, st = feld.scrollTop, w = feld.clientWidth - breite(), h = feld.clientHeight, m = Math.min(ende - 1, Math.max(basis, bezug()));
  const tag = tagVon(m);
  if (tag !== bezugsTag) {
    bezugsTag = tag; datum.firstChild.textContent = tagName(tag); tagvor.disabled = !nachbar(-1); tagnach.disabled = !nachbar(1);
    if (tagliste.length === 0 || tagliste.basis !== basis || tagliste.ende !== ende) {
      tagliste = []; for (let t = tagVon(basis); zeitpunkt(t) < ende; t = tagPlus(t, 1)) tagliste.push([t, zeitpunkt(t), zeitpunkt(tagPlus(t, 1))]);
      tagliste.basis = basis; tagliste.ende = ende; reihen.clear();
    }
    for (const t of [tag, tagPlus(tag, 1), tagPlus(tag, -1)]) brauche(t);
    zeigeStand();
  }
  haltAmRand(sl);
  // Neu zeichnen erst, wenn der sichtbare Ausschnitt den Vorrat verlässt.
  if (fenster && sl >= fenster.x0 && sl + w <= fenster.x1 && st >= fenster.y0 && st + h <= fenster.y1) return;
  const px = w * 0.9, py = ZEILE * 5;
  fenster = { x0: sl - px * 0.5, x1: sl + w + px * 0.5, y0: st - py * 0.6, y1: st + h + py * 0.6 };
  const m0 = basis + (sl - px) / PX, m1 = basis + (sl + w + px) / PX;
  const z0 = Math.max(0, Math.floor((st - py) / ZEILE)), z1 = Math.min(sender.length - 1, Math.floor((st + h + py) / ZEILE)), nun = jetzt();
  const bleibt = new Set(), neu = document.createDocumentFragment();
  for (let z = z0; z <= z1; z++) {
    const k = sender[z], r = reihe(k);
    for (let i = ersterAb(r, m0); i < r.length && r[i].s < m1; i++) {
      const b = r[i], id = `${k}|${b.s}|${b.e}|${b.art}`;
      bleibt.add(id);
      if (bloecke.has(id)) continue;
      const e = macheBlock(k, b, z, nun); bloecke.set(id, e); neu.append(e);
    }
  }
  for (const [id, e] of bloecke) if (!bleibt.has(id)) { e.remove(); bloecke.delete(id); }
  inhalt.append(neu);
  const na = new Set(sender.slice(z0, z1 + 1));
  for (const [k, e] of namen) if (!na.has(k)) { e.remove(); namen.delete(k); }
  for (let z = z0; z <= z1; z++) if (!namen.has(sender[z])) { const e = macheName(sender[z], z); namen.set(sender[z], e); spalte.append(e); }
  const ta = new Set();
  for (let t = Math.max(basis, Math.floor(m0 / 30) * 30); t < Math.min(ende, m1); t += 30) {
    ta.add(t);
    if (ticks.has(t)) continue;
    const u = uhrzeit(t), mitternacht = u === '00:00';
    const e = el('span.tick' + (mitternacht ? '.tag' : u.endsWith('30') ? '.halb' : ''), { textContent: mitternacht ? `${tagKnapp(tagVon(t))} ${u}` : u });
    e.style.left = `calc(var(--spalte) + ${x(t)}px)`; ticks.set(t, e); leiste.append(e);
  }
  for (const [t, e] of ticks) if (!ta.has(t)) { e.remove(); ticks.delete(t); }
  setzeJetzt(); haltAmRand(sl);
}
/** Sendungen, die links aus dem Bild ragen: Die Schrift bleibt im sichtbaren Teil. */
let amRand = new Set();
function haltAmRand(sl) {
  const links = basis + sl / PX, jetztRand = new Set();
  for (const e of bloecke.values()) if (e.von < links && e.bis > links && e.firstChild) { jetztRand.add(e); e.firstChild.style.maxWidth = Math.max(44, x(e.bis) - sl - 2) + 'px'; }
  for (const e of amRand) if (!jetztRand.has(e) && e.firstChild) e.firstChild.style.maxWidth = '';
  amRand = jetztRand;
}
const ART = { leer: 'Keine Daten', laedt: 'Lädt …', fehlt: 'Nicht geladen. Keine Verbindung.' };
function macheBlock(k, b, z, nun) {
  const breit = (b.e - b.s) * PX - 2, e = document.createElement(b.art === 'sendung' ? 'button' : 'div');
  e.className = 'block ' + b.art; e.style.cssText = `left:calc(var(--spalte) + ${x(b.s)}px);top:${z * ZEILE}px;width:${breit}px`;
  e.von = b.s; e.bis = b.e;
  if (b.art !== 'sendung') { if (breit > 70) { const s = document.createElement('span'); s.className = 'schrift'; s.textContent = ART[b.art]; e.append(s); } return e; }
  const [start, dauer, titel, unter, live] = b.p; e.type = 'button'; e.k = k; e.p = b.p;
  e.setAttribute('aria-label', `${titel}, ${senderName(k)}, ${uhrzeit(start)} bis ${uhrzeit(start + dauer)}`);
  phase(e, nun); if (breit < 110) e.classList.add('schmal');
  if (breit > 26) {
    const s = document.createElement('span'), t = document.createElement('b'); s.className = 'schrift';
    t.textContent = titel; s.append(t);
    if (breit >= 110) { const u = document.createElement('i'); u.textContent = (live ? 'Live · ' : '') + uhrzeit(start) + (unter && breit > 170 ? ' · ' + unter : ''); s.append(u); }
    e.append(s);
  }
  return e;
}
const phase = (e, nun) => { e.classList.toggle('laeuft', e.von <= nun && nun < e.bis); e.classList.toggle('vorbei', e.bis <= nun); };
function macheName(k, z) {
  const fav = E.favoriten.includes(k), e = el('button.sender' + (fav ? '.fav' : ''), { type: 'button', 'aria-label': `${senderName(k)}${fav ? ', Favorit' : ''}` }, el('span', { textContent: senderName(k) }), fav ? zeichen('stern', true) : null);
  e.style.top = z * ZEILE + 'px'; e.k = k; return e;
}
function setzeJetzt() {
  const m = jetzt(), da = m >= basis && m <= ende;
  linie.hidden = punkt.hidden = !da;
  linie.style.left = punkt.style.left = `calc(var(--spalte) + ${x(m)}px)`;
}
/** Jede halbe Minute: Linie und laufende Sendungen. */
export function takt() { if (!bereit) return; setzeJetzt(); const m = jetzt(); for (const e of bloecke.values()) if (e.p) phase(e, m); datum.firstChild.textContent = tagName(bezugsTag || tagVon(m)); }

/** Stand der gezeigten Daten: der älteste Stand der sichtbaren Tage. */
export function standJetzt() {
  const l = zustand.index?.laender[E.land]; if (!l) return null;
  return [l.stand, stand.get(bezugsTag)].filter(Boolean).sort()[0];
}
function zeigeStand() { const s = standJetzt(); standZeile.textContent = s ? `Stand ${standText(s)}` : ''; }

function tippe(ev) {
  const s = ev.target.closest('.sender'); if (s) return zeigeSender(s.k);
  const b = ev.target.closest('.sendung'); if (b) zeigeSendung(b.k, b.p[0], b.p[1], b.p[2], b.p[3], b.p[4]);
}
function zeigeSender(k) {
  const fav = E.favoriten.includes(k);
  const tun = (f) => () => schliesse(f);
  const { schliesse } = blatt(senderName(k), [
    el('p.leise', { textContent: landName(heimat(k)) }),
    el('div.knoepfe', {},
      el('button.knopf' + (fav ? '' : '.haupt'), { type: 'button', onclick: tun(() => { favorit(k); zeichne(); }) }, zeichen('stern', fav), fav ? 'Favorit entfernen' : 'Als Favorit markieren'),
      el('button.knopf', { type: 'button', onclick: tun(() => oeffneOrdnen(land, zeichne)) }, zeichen('ordnen'), 'Sender ordnen'),
      el('button.knopf', { type: 'button', onclick: tun(() => { sichere({ aus: { ...E.aus, [land]: [...(E.aus[land] || []), k] } }); zeichne(); meldung(`${senderName(k)} ist ausgeblendet. In den Einstellungen blendest du ihn wieder ein.`); }) }, zeichen('zu'), 'Sender ausblenden')),
  ]);
}
function zeigeZeiten() {
  if (!bereit) return;
  const t = tagVon(Math.min(ende - 1, Math.max(basis, bezug())));
  const { schliesse } = blatt(`Zeit wählen: ${tagName(t)}`, el('div.zeiten', {}, ['Jetzt', '06:00', '12:00', '18:00', '20:15', '22:00'].map((z) =>
    el('button.knopf', { type: 'button', textContent: z, onclick: () => schliesse(() => springe(z === 'Jetzt' ? jetzt() : zeitpunkt(t, z), true)) }))));
}
/** Wochen von Montag bis Sonntag, die alle Tage mit Daten enthalten. */
export function wochen(liste, heute) {
  const wtag = (t) => (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7, a = liste[0] < heute ? liste[0] : heute, von = tagPlus(a, -wtag(a)), l = liste.at(-1), bis = tagPlus(l, 6 - wtag(l)), aus = [];
  for (let t = von; t <= bis; t = tagPlus(t, 1)) aus.push(t);
  return aus;
}
function zeigeTage() {
  const l = zustand.index?.laender[land]; if (!l) return;
  const heute = tagVon(jetzt()), da = new Set(l.tage), alle = wochen(l.tage, heute);
  const { schliesse } = blatt('Tag wählen', [
    el('div.tage', {}, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => el('span.wt', { textContent: t })), alle.map((t, i) =>
      el('button.tagknopf' + (t === heute ? '.heute' : '') + (t === bezugsTag ? '.gewaehlt' : ''), { type: 'button', disabled: !da.has(t), 'aria-label': tagName(t) + (da.has(t) ? '' : ', keine Daten'), 'aria-current': t === bezugsTag ? 'date' : null, onclick: () => schliesse(() => geheZu(t)) },
        el('b', { textContent: String(+t.slice(8)) }), el('small', { textContent: i === 0 || t.endsWith('-01') ? MONATE[+t.slice(5, 7) - 1].slice(0, 3) : '' })))),
    el('p.leise', { textContent: 'Graue Tage haben keine Daten. An späteren Tagen haben nicht alle Sender Daten.' }),
  ]);
}
