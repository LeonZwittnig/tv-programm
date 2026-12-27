// Bezahlsender: Die App zeigt sie nur, wenn sie in E.konto stehen. Sender ohne Paket gelten als frei oder ungeklärt und bleiben sichtbar.
import { E, sichere, folge } from './speicher.js';

let pakete = [], merk = new Map();
/** Tabelle: { LAND: [[id, name, [muster, …]], …] }. Ein * im Muster steht für beliebige Zeichen. */
export function setzePakete(tab) {
  merk = new Map();
  pakete = Object.entries(tab).flatMap(([land, l]) => l.map(([id, name, muster]) => ({ id: `${land}/${id}`, land, name, regel: new RegExp(`^${land}:(${muster.map((m) => m.replaceAll('*', '.*')).join('|')})$`) })));
}
export const ladePakete = () => fetch(new URL('../bezahlsender.json', import.meta.url)).then((r) => r.json()).then(setzePakete).catch(() => {});
export function paketVon(k) {
  if (!merk.has(k)) merk.set(k, pakete.find((p) => p.regel.test(k))?.id || null);
  return merk.get(k);
}
/** Darf der Nutzer den Sender sehen? E.konto enthält ganze Pakete (DE/dazn) und einzelne Sender (DE:dazn1). */
export const hat = (k) => { const p = paketVon(k); return !p || E.konto.includes(p) || E.konto.includes(k); };
/** Pakete, die in dieser Senderliste vorkommen, mit ihren Sendern. */
export const paketeIn = (sender) => pakete.map((p) => ({ ...p, sender: sender.filter((k) => paketVon(k) === p.id) })).filter((p) => p.sender.length);
export function schaltePaket({ id, sender }, an) {
  const rest = E.konto.filter((x) => x !== id && !sender.includes(x));
  sichere({ konto: an ? [...rest, id] : rest });
}
export function schalteSender({ id, sender }, k, an) {
  const da = new Set(sender.filter(hat)); if (an) da.add(k); else da.delete(k);
  schaltePaket({ id, sender }, da.size === sender.length);
  if (da.size && da.size < sender.length) sichere({ konto: [...E.konto, ...da] });
}
/** Sender eines Landes in der Reihenfolge des Nutzers, ohne ausgeblendete und ohne Bezahlsender, die er nicht hat. */
export const sichtbar = (sender, land) => { const a = new Set(E.aus[land] || []); return folge(sender, E.ordnung[land], E.favoriten).filter((k) => !a.has(k) && hat(k)); };
