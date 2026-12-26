// Zahlenraten wie im frühen Repo Number-Guesser, hier im Browser nachgebaut. Den Stand zeichnet szenen.js auf die Tafel im Archiv.
import { t } from './sprache.js';
const wuerfle = () => 1 + Math.floor(Math.random() * 100);
let geheim = wuerfle();
export const spiel = { von: 1, bis: 100, tipps: [], lage: 'offen' }; // lage: offen, klein, gross, treffer, frage

/** Ein Tipp. Rückgabe: die Antwort als Text. */
export function rate(eingabe) {
  const zahl = Number(eingabe);
  if (spiel.lage === 'treffer') {
    geheim = wuerfle();
    Object.assign(spiel, { von: 1, bis: 100, tipps: [], lage: 'offen' });
  }
  if (!Number.isInteger(zahl) || zahl < 1 || zahl > 100) {
    dispatchEvent(new Event('spiel'));
    return t('Eine ganze Zahl von 1 bis 100.', 'A whole number from 1 to 100.');
  }
  spiel.tipps.push(zahl);
  if (zahl === geheim) {
    spiel.lage = 'treffer';
    spiel.von = spiel.bis = zahl;
  } else if (zahl < geheim) {
    spiel.lage = 'klein';
    spiel.von = Math.max(spiel.von, zahl + 1);
  } else {
    spiel.lage = 'gross';
    spiel.bis = Math.min(spiel.bis, zahl - 1);
  }
  dispatchEvent(new Event('spiel'));
  return antwort();
}
export function antwort() {
  const n = spiel.tipps.length,
    z = spiel.tipps.at(-1);
  if (spiel.lage === 'offen')
    return t('Ich denke mir eine Zahl von 1 bis 100.', 'I am thinking of a number from 1 to 100.');
  if (spiel.lage === 'klein') return t(`${z} ist zu klein.`, `${z} is too low.`);
  if (spiel.lage === 'gross') return t(`${z} ist zu groß.`, `${z} is too high.`);
  return t(
    `${z} stimmt. ${n} ${n === 1 ? 'Versuch' : 'Versuche'}.`,
    `${z} is right. ${n} ${n === 1 ? 'try' : 'tries'}.`,
  );
}

const form = document.querySelector('#raten');
const zeige = () => {
  form.querySelector('output').textContent = antwort();
  form.querySelector('button').textContent = spiel.lage === 'treffer' ? t('Nochmal', 'Again') : t('Raten', 'Guess');
};
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const feld = form.querySelector('input');
  if (spiel.lage === 'treffer') {
    rate(NaN);
    feld.value = '';
  } else form.querySelector('output').textContent = rate(feld.value || NaN);
  feld.select();
});
addEventListener('spiel', zeige);
addEventListener('sprache', zeige);
zeige();
