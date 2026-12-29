// Bedient die gebaute App (dist/) in Handygröße:  node pruefung/bedienen.mjs chromium|webkit [1|2] [Bilderordner]
// Teil 1: Reiter Programm. Teil 2: Highlights, Einstellungen, Suche, ohne Internet. Ohne Angabe laufen beide.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { server } from '../job/server.mjs';
import * as treiber from './treiber.mjs';
import { tagVon, tagPlus, jetzt, tagName } from '../app/js/zeit.js';

const art = process.argv[2] || 'chromium', dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'), teil = process.argv[3], bilder = process.argv[4] || path.join(dist, '..', 'test-ergebnisse', art);
fs.mkdirSync(bilder, { recursive: true });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let veraltet = false; // Für die Prüfung „älter als 24 Stunden“: Index mit altem Stand
let s = server(dist, (p, f) => { if (!veraltet || !p.endsWith('index.json')) return null; const i = JSON.parse(fs.readFileSync(f)); i.erstellt = new Date().toISOString(); for (const l of Object.values(i.laender)) l.stand = new Date(Date.now() - 30 * 36e5).toISOString(); return JSON.stringify(i); }); await new Promise((r) => s.listen(0, r)); const port = s.address().port;
const b = await treiber[art](`http://localhost:${port}/`);
let ok = 0, schlecht = 0, n = teil === '2' ? 20 : 0;
const pruefe = (name, gut, wert = '') => { if (gut) ok++; else schlecht++; console.log(`${gut ? 'ok    ' : 'FEHLER'} ${name}${gut ? '' : ' → ' + JSON.stringify(wert)}`); };
const bis = async (f, ...a) => { for (let i = 0; i < 80; i++) { const v = await b.js(f, ...a).catch(() => null); if (v) return v; await warte(150); } return null; };
const bild = (name) => b.bild(path.join(bilder, `${String(++n).padStart(2, '0')}-${name}.png`));
const text = (q) => b.js((q) => document.querySelector(q)?.innerText ?? null, q);
const texte = (q) => b.js((q) => [...document.querySelectorAll(q)].map((e) => e.innerText), q);
const reiter = async (r) => { await b.klick(`[data-reiter=${r}]`); await bis((r) => !document.getElementById(r).hidden, r); };
// Uhrzeit am Bezugspunkt, abgelesen aus Lage und Text der Zeitleiste
const lage = () => b.js(() => { const g = document.querySelector('#gitter'), l = g.getBoundingClientRect().left + document.querySelector('.spalte').offsetWidth + 60, t = [...document.querySelectorAll('.tick')].map((e) => [e.getBoundingClientRect().left, e.textContent.slice(-5)]).filter((x) => x[0] <= l + 1).sort((a, b) => b[0] - a[0])[0]; const [h, m] = t[1].split(':').map(Number), z = Math.round(h * 60 + m + (l - t[0]) / 4) % 1440; return `${String(Math.floor(z / 60)).padStart(2, '0')}:${String(z % 60).padStart(2, '0')}`; });
const nahe = (a, b, d = 2) => { const m = (x) => +x.slice(0, 2) * 60 + +x.slice(3); return Math.min(Math.abs(m(a) - m(b)), 1440 - Math.abs(m(a) - m(b))) <= d; };
const wien = () => new Date().toLocaleTimeString('de-AT', { timeZone: 'Europe/Vienna', hour: '2-digit', minute: '2-digit' });
const leiste = async () => { const y = await b.js(() => { const r = document.querySelector('.leiste').getBoundingClientRect(); return Math.round(r.top + r.height / 2); }); await b.bei(250, y); };
const zuBlatt = async () => { await b.klick('dialog [aria-label=Schließen]'); await bis(() => !document.querySelector('dialog')); };

try {
  console.log('Browser:', b.name);
  pruefe('Sendungen erscheinen', await bis(() => document.querySelectorAll('.block.sendung').length > 10)); await warte(600);
  if (teil !== '2') {
  pruefe('Start: Datum ist heute', (await text('#datum')).trim() === tagName(tagVon(jetzt())), await text('#datum'));
  pruefe('Start: Zeitleiste steht auf jetzt', nahe(await lage(), wien()), [await lage(), wien()]);
  pruefe('Linie „jetzt“ ist sichtbar', await b.js(() => { const r = document.querySelector('.jetztlinie').getBoundingClientRect(); return r.left > 60 && r.left < innerWidth; }));
  pruefe('Reiter in der richtigen Reihenfolge', (await texte('nav button')).map((t) => t.trim()).join() === 'Programm,Highlights,Einstellungen,Suche');
  const pflicht = ['ORF 1', 'ORF 2', 'ORF III', 'ORF SPORT +', 'ServusTV', 'ATV', 'PULS 4'];
  pruefe('Pflichtsender stehen oben', (await texte('.sender')).slice(0, 7).map((t) => t.trim()).join() === pflicht.join(), (await texte('.sender')).slice(0, 7));
  pruefe('Stand ist sichtbar', /Stand \d\d\.\d\d\.\d{4}, \d\d:\d\d Uhr/.test(await text('#stand')));
  await bild('programm');

  await leiste(); await bis(() => document.querySelector('dialog[open]')); await warte(250);
  pruefe('Hauptzeiten', (await texte('.zeiten button')).join() === 'Jetzt,06:00,12:00,18:00,20:15,22:00', await texte('.zeiten button')); await bild('hauptzeiten');
  await b.klick('.zeiten button:nth-child(5)'); await warte(1300);
  pruefe('Sprung auf 20:15', nahe(await lage(), '20:15'), await lage()); await bild('2015');
  await b.js(() => { document.querySelector('#gitter').scrollLeft += 4 * 60 * 5; }); await warte(900);
  pruefe('Über Mitternacht wechselt das Datum', (await text('#datum')).trim() === tagName(tagPlus(tagVon(jetzt()), 1)), await text('#datum'));
  pruefe('Nach Mitternacht stehen Sendungen', (await b.js(() => [...document.querySelectorAll('.block.sendung')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > 100 && r.left < innerWidth; }).length)) > 5); await bild('mitternacht');
  const vor = await b.js(() => { const g = document.querySelector('#gitter'); g.scrollTop = 1500; return [document.querySelector('.leiste').getBoundingClientRect().top, document.querySelector('.spalte').getBoundingClientRect().left]; }); await warte(500);
  const nach = await b.js(() => [document.querySelector('.leiste').getBoundingClientRect().top, document.querySelector('.spalte').getBoundingClientRect().left, document.querySelector('#gitter').getBoundingClientRect().top, document.querySelector('#datum').getBoundingClientRect().top]);
  pruefe('Zeitleiste und Senderliste bleiben stehen', nach[0] === nach[2] && nach[1] === vor[1] && nach[3] >= 0, [vor, nach]); await bild('senkrecht');
  await b.klick('#datum'); await bis(() => document.querySelector('dialog[open]')); await warte(250);
  pruefe('Tage ohne Daten sind gesperrt', (await b.js(() => [document.querySelectorAll('.tagknopf:disabled').length, document.querySelectorAll('.tagknopf:not(:disabled)').length])).every((x) => x > 0)); await bild('tagesauswahl');
  await b.js(() => { const g = [...document.querySelectorAll('.tagknopf:not(:disabled)')]; g[g.length - 2].id = 'ziel'; }); const ziel = (await b.js(() => document.querySelector('#ziel').getAttribute('aria-label')));
  await b.klick('#ziel'); await warte(1200); pruefe('Tag gewählt', (await text('#datum')).trim() === ziel, [await text('#datum'), ziel]); pruefe('Ein anderer Tag beginnt um 9 Uhr', nahe(await lage(), '09:00'), await lage()); await bild('spaeter-tag');
  const datum = async () => (await text('#datum')).trim();
  await b.klick('#tagvor'); await warte(900); const davor = await datum(); pruefe('Pfeil: Tag davor', davor !== ziel && (/^Heute/.test(davor) ? nahe(await lage(), wien()) : nahe(await lage(), '09:00')), [davor, await lage()]);
  await b.klick('#tagnach'); await warte(900); pruefe('Pfeil: Tag danach, wieder um 9 Uhr', (await datum()) === ziel && nahe(await lage(), '09:00'), [await datum(), await lage()]);
  for (let i = 0; i < 20 && !(await b.js(() => document.querySelector('#tagnach').disabled)); i++) { await b.klick('#tagnach'); await warte(400); }
  pruefe('Am letzten Tag ist der Pfeil gesperrt', await b.js(() => document.querySelector('#tagnach').disabled && !document.querySelector('#tagvor').disabled), await datum());
  await b.klick('#datum'); await bis(() => document.querySelector('dialog[open]')); await warte(250); await b.klick('.tagknopf.heute'); await warte(900); pruefe('Heute springt zur aktuellen Zeit', /^Heute/.test(await datum()) && nahe(await lage(), wien()), [await datum(), await lage()]); await bild('heute');
  await leiste(); await bis(() => document.querySelector('dialog[open]')); await b.klick('.zeiten button:nth-child(1)'); await warte(1200);
  pruefe('„Jetzt“ führt zurück', nahe(await lage(), wien()) && /^Heute/.test(await text('#datum')), await text('#datum'));
  await b.js(() => { document.querySelector('#gitter').scrollTop = 0; }); await warte(400);

  await b.klick('.block.sendung.laeuft'); await bis(() => document.querySelector('dialog[open]')); await bis(() => !/lädt/.test(document.querySelector('.beschreibung').innerText)); await warte(250);
  const d = await text('dialog'); pruefe('Sendung zeigt Titel, Zeit, Sender, Beschreibung', /\d\d:\d\d–\d\d:\d\d/.test(d) && /Sender/.test(d) && (await text('.beschreibung')).length > 10, d); await bild('sendung');
  await b.zurueck(); pruefe('Zurück schließt das Blatt', await bis(() => !document.querySelector('dialog')));

  await b.js(() => { [...document.querySelectorAll('.sender')].find((e) => e.innerText.trim() === 'ATV').id = 'atv'; }); await b.klick('#atv'); await bis(() => document.querySelector('dialog[open]')); await warte(250); await bild('sender');
  await b.klick('dialog .knopf.haupt'); await warte(700); pruefe('Favorit steht oben', (await texte('.sender')).map((t) => t.trim())[0] === 'ATV', (await texte('.sender')).slice(0, 3));
  await b.klick('.ecke'); await bis(() => document.querySelector('.ordnen')); await warte(300);
  const reihe = () => b.js(() => [...document.querySelectorAll('.ordnenzeile')].map((z) => [z.getBoundingClientRect().top, z.innerText.trim()]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]));
  await b.js(() => { [...document.querySelectorAll('.ordnenzeile')].find((z) => z.innerText.trim() === 'ORF III').lastChild.id = 'griff'; });
  await b.ziehe('#griff', -104); await warte(400); pruefe('Ziehen ordnet Sender', (await reihe()).slice(0, 4).join() === 'ATV,ORF III,ORF 1,ORF 2', await reihe()); await bild('ordnen');
  await zuBlatt(); await warte(400); pruefe('Ordnung gilt im Programm', (await texte('.sender')).slice(0, 3).map((t) => t.trim()).join() === 'ATV,ORF III,ORF 1', (await texte('.sender')).slice(0, 3));

  }
  if (teil !== '1') {
  if (teil === '2') { await b.js(() => localStorage.setItem('tv.einstellungen', JSON.stringify({ favoriten: ['AT:atv'], ordnung: { AT: ['AT:orfiii', 'AT:orf1'] } }))); await b.neu(); await bis(() => document.querySelectorAll('.block.sendung').length > 10); }
  // Bezahlsender: fehlen am Anfang, erscheinen nach dem Einschalten in Programm, Highlights und Suche
  const zeigtKonto = async () => { await reiter('einstellungen'); await bis(() => document.querySelector('.paket')); await b.js(() => document.querySelector('#konto').scrollIntoView()); await warte(200); };
  const listeAT = async () => (await b.js(() => [...document.querySelectorAll('#sendersicht .schalter span')].map((e) => e.textContent)));
  await reiter('suche'); await bis(() => /Gib einen Titel/.test(document.querySelector('.ergebnis').innerText)); await b.tippe('#suchfeld', 'Bundesliga'); await bis(() => document.querySelector('.versteckt')); pruefe('Suche sagt, was auf Bezahlsendern läuft', /auf Bezahlsendern ausgeblendet/.test(await text('.versteckt')), await text('.versteckt'));
  pruefe('Suche ohne Bezahlsender', !(await texte('.treffer .sendername')).some((t) => /^(Sky Sport|DAZN)/.test(t)), await texte('.treffer .sendername')); await bild('suche-ohne-bezahl');
  await zeigtKonto(); pruefe('Bezahlsender sind am Anfang aus', (await b.js(() => document.querySelectorAll('.paket input:checked').length)) === 0 && !(await listeAT()).some((t) => /^(Sky Sport|DAZN)/.test(t))); await bild('konto');
  await b.klick('[data-paket="DE/skysport"] input'); await warte(300); await b.js(() => document.querySelector('[data-paket="DE/dazn"]').scrollIntoView({ block: 'center' })); await b.klick('[data-paket="DE/dazn"] .paketname'); await warte(200); await b.klick('[data-paket="DE/dazn"] .paketsender .schalter'); await warte(300);
  await bild('konto-dazn'); pruefe('Paket ganz und Sender einzeln einschalten', (await b.js(() => JSON.parse(localStorage.getItem('tv.einstellungen')).konto)).map((k) => k.split(/[/:]/)[1].slice(0, 4)).join() === 'skys,dazn' && (await listeAT()).includes('Sky Sport Bundesliga 1') && (await listeAT()).filter((t) => /^DAZN/.test(t)).length === 1, await listeAT()); await b.js(() => document.querySelector('#konto').scrollIntoView()); await warte(200); await bild('konto-an');
  await reiter('suche'); await warte(500); pruefe('Suche mit Sky Sport', await bis(() => [...document.querySelectorAll('.treffer .sendername')].some((e) => /^Sky Sport/.test(e.innerText))));
  await reiter('programm'); await warte(500); await b.js(() => { const g = document.querySelector('#gitter'); g.scrollTop = g.scrollHeight * 0.75; }); await warte(700); pruefe('Programm zeigt Sky Sport nach dem Einschalten', (await texte('.sender')).some((t) => /^Sky Sport/.test(t.trim())), await texte('.sender')); await bild('programm-sky');
  await zeigtKonto(); await b.klick('[data-paket="DE/skysport"] input'); await warte(300); pruefe('Paket wieder ausschalten', !(await listeAT()).some((t) => /^Sky Sport/.test(t)));

  // Highlights
  const hl = async () => { await reiter('highlights'); await bis(() => document.querySelector('.top')); await warte(300); }, gruppen = () => texte('.gruppe h2');
  await hl(); await bild('highlights');
  pruefe('Highlights: Land, Tage, Top des Tages', (await text('#highlights .kopf .leise')) === 'Österreich' && (await texte('.chip'))[0] === 'Heute' && (await texte('.chip')).slice(1).every((t) => /^(Mo|Di|Mi|Do|Fr|Sa|So) \d+\.$/.test(t)) && /^Top des Tages\n/i.test(await text('.top')), [await texte('.chip'), await text('.top')]);
  pruefe('Highlights: Arten mit höchstens fünf Einträgen', (await gruppen()).length >= 2 && (await gruppen()).every((g) => ['Filme', 'Krimis und Serien', 'Shows und Dokus', 'Live-Sport'].includes(g)) && await b.js(() => [...document.querySelectorAll('.gruppe')].every((g) => { const n = g.querySelectorAll('.eintrag').length; return n > 0 && n <= 5; })), await gruppen());
  const zeiten = await b.js(() => [...document.querySelectorAll('.gruppe:not([aria-label=Live-Sport]) time')].map((e) => e.textContent)); pruefe('Highlights: Hauptabend', zeiten.length > 3 && zeiten.every((z) => z >= '19:55' && z <= '22:30'), zeiten);
  pruefe('Highlights: keine Bezahlsender', !(await texte('.eintrag .wo')).some((t) => /^(Sky|DAZN)/.test(t)), await texte('.eintrag .wo'));
  await b.js(() => { const c = document.querySelectorAll('.chip')[1]; c.id = 'chip2'; }); const vorTag = await text('.top'); await b.klick('#chip2'); await warte(600);
  pruefe('Highlights: nächster Tag', (await b.js(() => [...document.querySelectorAll('.chip')].findIndex((c) => c.getAttribute('aria-pressed') === 'true'))) === 1 && (await text('.top')) !== vorTag, await text('.top')); await bild('highlights-morgen');
  await b.js(() => { const m = document.querySelector('.mehr'); m.id = 'mehr'; m.parentNode.id = 'mg'; m.scrollIntoView({ block: 'center' }); }); const art = await b.js(() => document.querySelector('#mg').getAttribute('aria-label')), anzahl = (a) => b.js((a) => document.querySelectorAll(`.gruppe[aria-label="${a}"] .eintrag`).length, a), n1 = await anzahl(art);
  await b.klick('#mehr'); await warte(300); pruefe('„Mehr“ zeigt den Rest', (await anzahl(art)) > n1, [art, n1, await anzahl(art)]); await bild('highlights-mehr');
  await b.js(() => document.querySelector('#highlights .rolle').scrollTo(0, 0)); await warte(150); await b.klick('.top'); await bis(() => document.querySelector('dialog[open]')); await bis(() => !/lädt/.test(document.querySelector('.beschreibung').innerText)); pruefe('Highlight öffnet die Sendung', /\d\d:\d\d–\d\d:\d\d/.test(await text('dialog')), await text('dialog')); await zuBlatt(); await warte(200);
  await b.js(() => document.querySelector('#highlights .rolle').scrollTo(0, 99999)); await warte(200); await bild('highlights-ende');

  await reiter('einstellungen'); await b.js(() => document.querySelector('#einstellungen .rolle').scrollTo(0, 0)); await warte(300); await b.klick('.segmente button:nth-child(2)'); await b.klick('.farben button:nth-child(5)'); await warte(200);
  pruefe('Dunkel und Farbe', (await b.js(() => document.documentElement.dataset.modus + getComputedStyle(document.documentElement).getPropertyValue('--akzent'))).replace(/\s/g, '') === 'dunkel#ffab73'); await bild('einstellungen');
  await b.js(() => { const l = [...document.querySelectorAll('.schalter')].find((e) => e.textContent.trim() === 'ORF 1'); l.id = 'orf1'; l.scrollIntoView({ block: 'center' }); }); await b.klick('#orf1'); await warte(200); await bild('sender-aus');
  await reiter('programm'); await warte(700); pruefe('Ausgeblendeter Sender fehlt', !(await texte('.sender')).some((t) => t.trim() === 'ORF 1')); await bild('dunkel');
  await reiter('einstellungen'); await b.js(() => { const l = document.querySelector('#land'); l.value = 'GB'; l.dispatchEvent(new Event('change')); }); await reiter('programm'); await warte(1500);
  pruefe('Land wechseln: Großbritannien', (await texte('.sender')).slice(0, 2).map((t) => t.trim()).join() === 'BBC One,BBC Two', (await texte('.sender')).slice(0, 2)); pruefe('Zeit bleibt österreichisch', nahe(await lage(), wien(), 10), await lage()); await bild('gb');
  await hl(); pruefe('Highlights wechseln mit dem Land', (await text('#highlights .kopf .leise')) === 'Großbritannien' && (await texte('.eintrag .wo')).some((t) => /^(BBC|ITV|Channel)/.test(t)), await texte('.eintrag .wo')); await bild('highlights-gb');
  await b.js(() => { const l = document.querySelector('#land'); }); await reiter('einstellungen'); await b.js(() => { const l = document.querySelector('#land'); l.value = 'AT'; l.dispatchEvent(new Event('change')); });

  await reiter('suche'); await bis(() => /Gib einen Titel/.test(document.querySelector('.ergebnis').innerText)); await bild('suche-leer');
  await b.tippe('#suchfeld', 'Formel 1'); await bis(() => document.querySelectorAll('.treffer').length > 5); await warte(300);
  const land = new Set((await texte('.treffer .land'))); pruefe('Suche „Formel 1“ in mehreren Ländern', land.size >= 2, [...land]);
  pruefe('Treffer mit Sprache und Livestream', /Sprache: unbekannt · Livestream: (gratis|gratis mit Konto|kostenpflichtig|unbekannt)$/.test(await text('.treffer .neben')), await text('.treffer .neben')); await bild('suche');
  await b.tippe('#suchfeld', 'Tatrot'); pruefe('Tippfehler „Tatrot“ findet Tatort', await bis(() => [...document.querySelectorAll('.treffer b')].some((e) => /tatort/i.test(e.innerText)))); await bild('suche-tippfehler');

  await b.neu(); await bis(() => document.querySelectorAll('.block.sendung').length > 10); await warte(800);
  pruefe('Einstellungen bleiben nach dem Neustart', (await b.js(() => document.documentElement.dataset.modus)) === 'dunkel' && (await texte('.sender')).slice(0, 2).map((t) => t.trim()).join() === 'ATV,ORF III', (await texte('.sender')).slice(0, 2));
  const sw = await bis(() => navigator.serviceWorker?.controller ? 1 : 0); pruefe('Service Worker läuft', sw); await hl(); pruefe('Ausgeblendeter Sender fehlt in den Highlights', !(await texte('.eintrag .wo')).includes('ORF 1') && !/ORF 1 /.test(await text('.top')), await texte('.eintrag .wo')); await bild('highlights-dunkel'); await warte(2500);
  veraltet = true; await b.neu(); pruefe('Hinweis bei Daten älter als 24 Stunden', await bis(() => /älter als 24 Stunden\. Stand: \d\d\./.test(document.querySelector('#hinweis').innerText)), await text('#hinweis')); await bild('veraltet');
  await reiter('einstellungen'); await b.js(() => document.querySelector('.info').scrollIntoView()); await warte(200); pruefe('Einstellungen zeigen den Stand je Land', /Österreich\s+\d\d\.\d\d\./.test(await text('.info')), await text('.info')); await bild('daten');
  await hl(); await warte(1500);
  s.closeAllConnections(); await new Promise((r) => s.close(r));
  await b.neu().catch(() => {}); pruefe('Ohne Internet: App und Daten da', await bis(() => document.querySelectorAll('.block.sendung').length > 10)); await warte(1000);
  pruefe('Ohne Internet: Hinweis mit Stand', /Kein Internet[^]*Stand: \d\d\./.test(await text('#hinweis')), await text('#hinweis')); await bild('offline');
  await b.js(() => { const g = document.querySelector('#gitter'); g.scrollLeft = g.scrollWidth; }); await warte(1500); pruefe('Nicht geladener Tag ist klar beschriftet', (await texte('.block.fehlt')).length > 0, await texte('.block.leer')); await bild('offline-spaeter');
  await reiter('highlights'); pruefe('Ohne Internet: Highlights da', await bis(() => document.querySelectorAll('.eintrag').length > 3)); await bild('highlights-offline');
  await reiter('suche'); pruefe('Ohne Internet: Suche da', await (async () => { await bis(() => /Gib einen/.test(document.querySelector('.ergebnis').innerText)); await b.tippe('#suchfeld', 'Tatort'); return bis(() => document.querySelectorAll('.treffer').length > 0); })());
  }
  pruefe('Keine Fehler in der Konsole', b.fehler.length === 0, b.fehler);
} catch (e) { schlecht++; console.log('ABBRUCH', e.stack); await bild('abbruch').catch(() => {}); } finally { await b.ende(); s.close(); }
console.log(`${ok} ok, ${schlecht} Fehler`); process.exit(schlecht ? 1 : 0);
