// Vollbild-Blatt: Sender durch Ziehen ordnen und Favoriten markieren.
import { zustand } from './daten.js';
import { E, folge, sichere, favorit } from './speicher.js';
import { hat } from './bezahl.js';
import { el, zeichen, blatt, senderName, landName } from './ui.js';

const H = 52;
export function oeffneOrdnen(land, fertig) {
  let liste = folge(zustand.index.laender[land].sender.filter(hat), E.ordnung[land], E.favoriten);
  const aus = new Set(E.aus[land] || []), zeilen = new Map(), wand = el('div.ordnen');
  const istFav = (k) => E.favoriten.includes(k), favZahl = () => liste.filter(istFav).length;
  // Zwei Gruppen mit je einer Überschrift. Ziehen ordnet innerhalb der Gruppe, der Stern wechselt die Gruppe.
  const oben = (i) => (i + 1 + (i >= favZahl() ? 1 : 0)) * H;
  const kopfFav = el('h3'), kopfRest = el('h3');
  wand.append(kopfFav, kopfRest);
  const setze = (ausser) => {
    const n = favZahl();
    kopfFav.textContent = n ? 'Favoriten' : 'Favoriten: Tippe auf einen Stern'; kopfRest.textContent = 'Weitere Sender';
    kopfFav.style.transform = 'translateY(0)'; kopfRest.style.transform = `translateY(${(n + 1) * H}px)`;
    wand.style.height = (liste.length + 2) * H + 'px';
    liste.forEach((k, i) => { const z = zeilen.get(k); if (z !== ausser) z.style.transform = `translateY(${oben(i)}px)`; });
  };
  const merke = () => sichere({ ordnung: { ...E.ordnung, [land]: liste } });
  const verschiebe = (k, nach) => {
    const i = liste.indexOf(k), n = favZahl(), [a, b] = istFav(k) ? [0, n - 1] : [n, liste.length - 1], j = Math.max(a, Math.min(b, nach));
    if (i === j) return false;
    liste.splice(i, 1); liste.splice(j, 0, k); return true;
  };
  for (const k of liste) {
    const stern = el('button.rund.sternknopf', { type: 'button', 'aria-label': `Favorit ${senderName(k)}`, 'aria-pressed': String(istFav(k)), onclick: () => {
      const an = favorit(k); stern.setAttribute('aria-pressed', String(an)); stern.replaceChildren(zeichen('stern', an));
      liste.splice(liste.indexOf(k), 1); liste.splice(an ? favZahl() : E.favoriten.filter((f) => liste.includes(f)).length, 0, k); merke(); setze();
    } }, zeichen('stern', istFav(k)));
    const griff = el('button.griff', { type: 'button', 'aria-label': `${senderName(k)} verschieben. Pfeiltasten oder ziehen.`, onpointerdown: (e) => ziehe(e, k), onkeydown: (e) => {
      const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); if (verschiebe(k, liste.indexOf(k) + d)) { setze(); merke(); } }
    } }, zeichen('griff'));
    const z = el('div.ordnenzeile' + (aus.has(k) ? '.aus' : ''), {}, stern, el('span', { textContent: senderName(k) + (aus.has(k) ? ' (ausgeblendet)' : '') }), griff);
    zeilen.set(k, z); wand.append(z);
  }
  setze();
  const { d } = blatt(`Sender ordnen: ${landName(land)}`, wand, { voll: true, zu: fertig });
  const roller = d.querySelector('.blattinhalt');
  function ziehe(e, k) {
    if (e.button) return;
    e.preventDefault();
    const z = zeilen.get(k), griff = e.currentTarget, id = e.pointerId; let y = e.clientY, lauf = 0;
    const griffVersatz = e.clientY - z.getBoundingClientRect().top;
    griff.setPointerCapture(id); z.classList.add('zieht');
    const setzeZug = () => {
      const wo = y - wand.getBoundingClientRect().top - griffVersatz, n = favZahl(), i = Math.round(wo / H) - 1 - (istFav(k) ? 0 : 1);
      z.style.transform = `translateY(${Math.max(H, Math.min(wo, (liste.length + 1) * H))}px)`;
      if (verschiebe(k, i) || n < 0) setze(z);
    };
    const roll = () => {
      const r = roller.getBoundingClientRect(), rand = 70, v = y < r.top + rand ? (y - r.top - rand) / 5 : y > r.bottom - rand ? (y - r.bottom + rand) / 5 : 0;
      if (v) { roller.scrollTop += Math.max(-16, Math.min(16, v)); setzeZug(); }
      lauf = requestAnimationFrame(roll);
    };
    const zug = (x) => { if (x.pointerId === id) { y = x.clientY; setzeZug(); } };
    const los = (x) => {
      if (x.pointerId !== id) return;
      cancelAnimationFrame(lauf); griff.removeEventListener('pointermove', zug); griff.removeEventListener('pointerup', los); griff.removeEventListener('pointercancel', los);
      z.classList.remove('zieht'); setze(); merke();
    };
    griff.addEventListener('pointermove', zug); griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    lauf = requestAnimationFrame(roll);
  }
}
