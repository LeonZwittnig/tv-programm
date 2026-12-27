import test from 'node:test';
import assert from 'node:assert/strict';
import { sportart, istLive } from '../job/sport.mjs';
const s = (titel, unter = '', text = '', kat = [], alt = false) => ({ titel, unter, text, kat, alt });

test('Sportarten in allen Sprachen der Quellen', () => {
  for (const [p, sender, home, soll] of [
    [s('FIS Ski Weltcup Riesenslalom der Damen Gosau', 'Der 1.Durchgang'), 'ORF 1', 'AT', 'Ski Alpin'],
    [s('FIS Sci alpino Coppa del Mondo: Bormio', 'Super G'), 'RSI La 2', 'CH', 'Ski Alpin'],
    [s('FIS Ski alpin : Coupe du monde: Bormio : Descente (H)'), 'RTS 2', 'CH', 'Ski Alpin'],
    [s('FIS Skisprung Weltcup Vier Schanzen Tournee Damen'), 'ORF 1', 'AT', 'Skispringen'],
    [s('FIS Salto con gli sci Coppa del Mondo'), 'RSI La 2', 'CH', 'Skispringen'],
    [s('Live: Ski Jumping World Cup'), 'TNT Sports 2', 'GB', 'Skispringen'],
    [s('GP Madrid: Gara', '', '', ['Formula 1']), 'Sky Sport 4K', 'IT', 'Formel 1'],
    [s('Fórmula 1: Gran Premio'), 'DAZN F1', 'ES', 'Formel 1'],
    [s('Rugby : Top 14', '', '', ['Sport']), 'CANAL+', 'FR', 'Rugby'],
    [s('Liga Endesa', 'Baskonia-Breogán', '', ['Deportes']), 'TVG2', 'ES', 'Basketball'],
    [s('Live: NFL Football', '', '', ['Sports', 'Football']), 'ABC', 'US', 'American Football'],
    [s('Live: College Football', '', '', ['Sports']), 'ESPN', 'US', 'American Football'],
    [s('Match of the Day', '', '', ['Sports', 'Football']), 'BBC One', 'GB', 'Fußball'],
    [s('Darts Live - WM'), 'SPORT1', 'DE', 'Darts'],
    [s('Spengler Cup 2026: SCL Tigers - Adler Mannheim'), 'SRF zwei', 'CH', 'Eishockey'],
  ]) assert.equal(sportart(p, sender, home), soll, `${sender}: ${p.titel}`);
});
test('Das ist kein Sport', () => {
  assert.equal(sportart(s('Million Dollar Baby', '', 'Eine Boxerin', ['Spielfilm', 'Drama']), 'ORF 1', 'AT'), null);
  assert.equal(sportart(s('Zeit im Bild'), 'ORF 1', 'AT'), null);
  assert.equal(sportart(s('Crímenes del corazón', '', '', []), 'La 1', 'ES'), null);
  assert.equal(sportart(s('Movistar Deportes 3'), 'Movistar Deportes 3', 'ES'), null);
  assert.equal(sportart(s('Teleshopping'), 'SPORT1', 'DE'), null);
  assert.notEqual(sportart(s('XIX Copa del Rey Barcos de Época'), 'Nautical Channel', 'ES'), 'Eishockey');
});
test('Live: Titel, Untertitel, Beschreibung, Kategorie', () => {
  const ja = (p, h = 'DE') => assert.ok(istLive(p, h), p.titel + ' | ' + p.unter + ' | ' + p.text);
  ja(s('AFC Champions League Elite LIVE: Al-Nassr - Al-Wasl'), 'AT'); ja(s('Darts Live - WM')); ja(s('Live: DEL'));
  ja(s('LIVE Basketball Herren Superliga', '15. Runde'), 'AT'); ja(s('Live NFL Giants @ Lions'), 'GB');
  ja(s('Globe Soccer Awards... (Diretta)'), 'IT'); ja(s('Rugby : Top 14', 'En direct'), 'FR');
  ja(s('Liga Endesa', '', 'La 2 ofrece este domingo en directo el partido'), 'ES'); ja(s('Skirennen', '', 'Live aus Bormio.'));
  ja(s('Live: NFL Football'), 'US'); ja(s('Fußball', '', '', ['Sport', 'Live']));
});
test('Nicht live: Zusammenfassung, Wiederholung, Aufzeichnung, Sendungsname', () => {
  const nein = (p, h = 'DE') => assert.ok(!istLive(p, h), p.titel + ' | ' + p.text);
  nein(s('FIS Ski Weltcup Slalom der Damen Gosau', 'Der 1.Durchgang'), 'AT');
  nein(s('Bundesliga live - Highlights')); nein(s('NFL LIVE', '', 'Aufzeichnung vom Vortag')); nein(s('DEL Relive: Berlin - Köln'));
  nein(s('NFL Live'), 'US'); nein(s('Live Darts', '', '', [], true), 'GB'); nein(s('Where They Live', '', 'The place where golfers live.'), 'GB');
  nein(s('Bêtisier 2026', '', 'Fous rires, erreurs en direct, moments insolites'), 'FR'); nein(s('Euroligue', '', 'Vivez en direct ou en replay les matchs'), 'FR');
  nein(s('Terminé : Everton / Sunderland en direct'), 'FR');
});
