// Läuft vor dem ersten Bild: Hell oder Dunkel und Farbschema setzen.
(function () {
  // [Name, Farbe hell, Farbe dunkel, Farbton des Hintergrunds]
  var FARBEN = {
    blau: ['Blau', '#1d5fd1', '#8fb8ff', 220], petrol: ['Petrol', '#00707a', '#63d3dc', 188], gruen: ['Grün', '#23743a', '#7fd894', 140],
    gold: ['Gold', '#7d5a00', '#f2c94c', 46], orange: ['Orange', '#b04300', '#ffab73', 22], rot: ['Rot', '#bf2433', '#ff9a9f', 355],
    pink: ['Pink', '#b0246f', '#ff9ccb', 328], violett: ['Violett', '#6b43c4', '#c3a8ff', 262],
  };
  var dunkelWunsch = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  function setze(modus, farbe) {
    var f = FARBEN[farbe] || FARBEN.blau, d = modus === 'dunkel' || (modus !== 'hell' && dunkelWunsch.matches), w = document.documentElement;
    w.dataset.modus = d ? 'dunkel' : 'hell';
    w.style.setProperty('--akzent', f[d ? 2 : 1]);
    w.style.setProperty('--ton', f[3]);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = d ? '#14161b' : '#ffffff';
  }
  var e = {};
  try { e = JSON.parse(localStorage.getItem('tv.einstellungen')) || {}; } catch (x) { /* leer */ }
  setze(e.modus, e.farbe);
  window.TV = { FARBEN: FARBEN, setze: setze, dunkelWunsch: dunkelWunsch };
})();
