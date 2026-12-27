// Textvergleich: Akzente, Schreibweisen, Sprachversionen, Tippfehler.
export function norm(s) {
  return String(s).toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/&/g, ' ')
    .normalize('NFD').replace(/\p{M}+/gu, '').replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Jede Gruppe ist derselbe Begriff in mehreren Sprachen. Längere Schreibweisen gewinnen.
const GRUPPEN = [
  ['formel 1', 'formel eins', 'formel1', 'formula 1', 'formula one', 'formula uno', 'formula1', 'formule 1', 'formule un', 'formule1', 'f1', 'fia formula 1'],
  ['formel e', 'formula e', 'formule e'], ['formel 2', 'formula 2', 'formule 2', 'f2'], ['formel 3', 'formula 3', 'formule 3', 'f3'],
  ['grosser preis', 'grand prix', 'gran premio', 'gp'],
  ['fussball', 'futbol', 'soccer', 'calcio'],
  ['champions league', 'ligue des champions', 'liga de campeones', 'liga dei campioni', 'koenigsklasse', 'konigsklasse'],
  ['europa league', 'ligue europa', 'liga europa'], ['conference league', 'ligue conference'],
  ['weltmeisterschaft', 'world cup', 'coupe du monde', 'copa del mundo', 'coppa del mondo', 'world championship', 'world championships', 'championnat du monde', 'championnats du monde', 'campeonato del mundo', 'campeonato mundial', 'mundial', 'mondiali', 'mondiale', 'campionato del mondo', 'campionati del mondo', 'weltcup', 'wm'],
  ['europameisterschaft', 'european championship', 'european championships', 'championnat deurope', 'championnats deurope', 'campeonato de europa', 'campionato europeo', 'campionati europei', 'eurocopa', 'em'],
  ['olympische spiele', 'olympia', 'olympic games', 'olympics', 'jeux olympiques', 'juegos olimpicos', 'giochi olimpici', 'olimpiadi'],
  ['olympische winterspiele', 'winter olympics', 'jeux olympiques dhiver', 'juegos olimpicos de invierno', 'olimpiadi invernali'],
  ['skispringen', 'ski jumping', 'saut a ski', 'saltos de esqui', 'salto con gli sci', 'skisprung'],
  ['vierschanzentournee', 'vier schanzen tournee', 'four hills tournament', 'tournee des quatre tremplins', 'torneo dei quattro trampolini', 'torneo de los cuatro trampolines'],
  ['ski alpin', 'alpine skiing', 'alpiner skiweltcup', 'sci alpino', 'esqui alpino', 'alpinski'],
  ['langlauf', 'cross country skiing', 'ski de fond', 'esqui de fondo', 'sci di fondo'],
  ['abfahrt', 'downhill', 'descente', 'discesa libera', 'discesa', 'descenso'], ['riesenslalom', 'giant slalom', 'slalom geant', 'slalom gigante', 'gigante'],
  ['eishockey', 'ice hockey', 'hockey sur glace', 'hockey su ghiaccio', 'hockey sobre hielo'], ['eiskunstlauf', 'figure skating', 'patinage artistique', 'pattinaggio artistico', 'patinaje artistico'],
  ['radsport', 'cycling', 'cyclisme', 'ciclismo'], ['querfeldein', 'cyclocross', 'cyclo cross', 'ciclocross', 'radcross'],
  ['leichtathletik', 'athletics', 'athletisme', 'atletismo', 'atletica'], ['schwimmen', 'swimming', 'natation', 'natacion', 'nuoto'],
  ['handball', 'balonmano', 'pallamano'], ['basketball', 'baloncesto', 'pallacanestro', 'basket'], ['volleyball', 'voleibol', 'pallavolo', 'volley'],
  ['boxen', 'boxing', 'boxe', 'boxeo', 'pugilato'], ['turnen', 'gymnastics', 'gymnastique', 'gimnasia', 'ginnastica'],
  ['pferdesport', 'equestrian', 'equitation', 'hipica', 'equitazione', 'reitsport'], ['motorradsport', 'motogp', 'moto gp'],
  ['nachrichten', 'news', 'journal', 'telegiornale', 'noticias', 'telediario', 'notizie'], ['wetter', 'weather', 'meteo', 'el tiempo'],
  ['finale', 'final'], ['neujahrskonzert', 'new years day concert', 'new years concert', 'concert du nouvel an', 'concerto di capodanno', 'concierto de ano nuevo'],
  ['silvester', 'new years eve', 'nochevieja', 'capodanno', 'reveillon'], ['weihnachten', 'christmas', 'noel', 'navidad', 'natale'],
  ['wer wird millionar', 'who wants to be a millionaire', 'qui veut gagner des millions', 'chi vuol essere milionario', 'quien quiere ser millonario', 'millionenshow', 'die millionenshow'],
  ['dancing stars', 'lets dance', 'strictly come dancing', 'dancing with the stars', 'danse avec les stars', 'ballando con le stelle', 'bailando con las estrellas'],
  ['the masked singer', 'masked singer', 'mask singer', 'il cantante mascherato'],
  ['dschungelcamp', 'ich bin ein star holt mich hier raus', 'im a celebrity get me out of here', 'im a celebrity'],
  ['die simpsons', 'the simpsons', 'les simpson', 'los simpson', 'i simpson'], ['kevin allein zu haus', 'home alone', 'maman jai rate lavion', 'mamma ho perso laereo', 'solo en casa'],
  ['stirb langsam', 'die hard', 'piege de cristal', 'trappola di cristallo', 'jungla de cristal'], ['krieg der sterne', 'star wars', 'guerre stellari', 'la guerra de las galaxias'],
  ['der herr der ringe', 'the lord of the rings', 'le seigneur des anneaux', 'il signore degli anelli', 'el senor de los anillos'],
  ['schlag den star', 'beat the star'], ['eurovision song contest', 'eurovision', 'song contest', 'esc', 'festival de eurovision'],
  ['bauer sucht frau', 'farmer wants a wife', 'lamour est dans le pre', 'granjero busca esposa'], ['hochzeit auf den ersten blick', 'married at first sight', 'maries au premier regard', 'matrimonio a prima vista'],
];
const ERSATZ = new Map();
GRUPPEN.forEach((g, i) => g.forEach((w) => {
  const n = norm(w), ohne = n.replace(/^(der|die|das|the|les|los|las|il|el|le|la|i) /, ''); // auch ohne Artikel
  ERSATZ.set(n, `#${i}`); if (ohne.includes(' ') || ohne.length > 6) ERSATZ.set(ohne, `#${i}`);
}));
const MAX = Math.max(...[...ERSATZ.keys()].map((k) => k.split(' ').length));

/** Zerlegt Text in Wörter. Bekannte Begriffe werden zusätzlich zu einem gemeinsamen Zeichen ("#0"). */
export function begriffe(text) {
  const w = norm(text).split(' ').filter(Boolean);
  const aus = [];
  for (let i = 0; i < w.length;) {
    let n = Math.min(MAX, w.length - i), treffer;
    for (; n > 0; n--) { treffer = ERSATZ.get(w.slice(i, i + n).join(' ')); if (treffer) break; }
    if (treffer) { aus.push({ wort: treffer, roh: w.slice(i, i + n) }); i += n; } else aus.push({ wort: w[i], roh: [w[i++]] });
  }
  return aus;
}

/** Tippfehler-Abstand (Damerau-Levenshtein), bricht über max ab. */
export function abstand(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let vv = [], v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const z = [i]; let klein = i;
    for (let j = 1; j <= b.length; j++) {
      const k = a[i - 1] === b[j - 1] ? 0 : 1;
      let x = Math.min(v[j] + 1, z[j - 1] + 1, v[j - 1] + k);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) x = Math.min(x, vv[j - 2] + 1);
      z[j] = x; if (x < klein) klein = x;
    }
    if (klein > max) return max + 1;
    vv = v; v = z;
  }
  return v[b.length];
}
const erlaubt = (n) => (n >= 8 ? 2 : n >= 4 ? 1 : 0);

/** Suchindex über Texte. suche() liefert Nummern: genau und ähnlich. */
export class Suchindex {
  constructor(texte) {
    this.woerter = new Map();
    texte.forEach((t, nr) => {
      const rein = (w) => { let l = this.woerter.get(w); if (!l) this.woerter.set(w, l = []); if (l[l.length - 1] !== nr) l.push(nr); };
      for (const b of begriffe(t)) { if (b.wort[0] === '#') rein(b.wort); b.roh.forEach(rein); }
    });
    this.liste = [...this.woerter.keys()];
  }
  suche(frage) {
    const bs = begriffe(frage);
    const leer = { genau: new Set(), aehnlich: new Set() };
    if (!bs.length || norm(frage).length < 2) return leer;
    const mengen = (fehler) => {
      let erg = null;
      for (const b of bs) {
        const m = new Set();
        const dazu = (w) => { for (const n of this.woerter.get(w) || []) m.add(n); };
        if (b.wort[0] === '#') dazu(b.wort);
        // Rohe Wörter: alle müssen in derselben Sendung vorkommen.
        let rohM = null;
        for (const r of b.roh) {
          const s = new Set(), f = fehler ? erlaubt(r.length) : 0;
          for (const w of this.liste) {
            if (w[0] === '#') continue;
            if (w.startsWith(r) || (r.length >= 4 && w.includes(r)) || (f && (abstand(r, w, f) <= f || (w.length > r.length + 1 && r.length >= 5 && abstand(r, w.slice(0, r.length), 1) <= 1)))) for (const n of this.woerter.get(w)) s.add(n);
          }
          rohM = rohM ? new Set([...rohM].filter((x) => s.has(x))) : s;
        }
        for (const n of rohM) m.add(n);
        if (fehler && b.wort[0] !== '#') { // Tippfehler in einem bekannten Begriff: "Formal 1", "Fusball"
          const f = erlaubt(b.wort.length);
          if (f) for (const [k, z] of ERSATZ) if (abstand(b.wort, k, f) <= f) dazu(z);
        }
        erg = erg ? new Set([...erg].filter((x) => m.has(x))) : m;
        if (!erg.size) break;
      }
      return erg;
    };
    const genau = mengen(false);
    const alle = mengen(true);
    // Mehrteilige Begriffe mit Tippfehler: ganze Frage gegen die Begriffsliste prüfen.
    const ganz = norm(frage), f = erlaubt(ganz.length);
    if (f && bs.length > 1) for (const [k, z] of ERSATZ) if (k.includes(' ') && abstand(ganz, k, f) <= f) for (const n of this.woerter.get(z) || []) alle.add(n);
    return { genau, aehnlich: new Set([...alle].filter((x) => !genau.has(x))) };
  }
}
