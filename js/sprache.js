// Deutsch steht im HTML, Englisch daneben in data-en. Die Wahl steht nur in der Adresse (?en), es wird nichts gespeichert.
import { WERKZEUGE, ortName } from './daten.js';
const wurzel = document.documentElement,
  knopf = document.querySelector('#k-sprache'),
  titel = { de: {}, en: {} };
const NAMEN = {
  en: {
    start: 'Start',
    jetzt: 'Now',
    projekte: 'Projects',
    seite: 'This site',
    archiv: 'Earlier repos',
    weg: 'Path',
    kontakt: 'Contact',
  },
};
document.querySelectorAll('main > section').forEach((s) => {
  titel.de[s.id] = s.getAttribute('aria-label');
  titel.en[s.id] = NAMEN.en[s.id] ?? titel.de[s.id];
});
document.querySelectorAll('[data-en]').forEach((e) => {
  e._de = e.innerHTML;
});

export let sprache = 'de';
export const t = (de, en) => (sprache === 'en' ? en : de);
export function setzeSprache(neu) {
  sprache = neu;
  wurzel.lang = neu;
  for (const e of document.querySelectorAll('[data-en]')) e.innerHTML = neu === 'en' ? e.dataset.en : e._de;
  for (const s of document.querySelectorAll('main > section')) s.setAttribute('aria-label', titel[neu][s.id]);
  document.querySelector('.werkzeuge').innerHTML = WERKZEUGE.map(
    ([n, w]) =>
      `<li><b>${n}</b> ${w.map((id) => `<a href="#${id}" data-raum="${id}">${ortName(id, neu)}</a>`).join(', ')}</li>`,
  ).join('');
  knopf.textContent = t('EN', 'DE');
  knopf.lang = t('en', 'de');
  knopf.setAttribute('aria-label', t('Switch to English', 'Auf Deutsch umschalten'));
  const u = new URL(location.href);
  u.searchParams.delete('en');
  let q = u.search;
  if (neu === 'en') q = q ? q + '&en' : '?en';
  history.replaceState(null, '', u.pathname + q + u.hash);
  dispatchEvent(new Event('sprache'));
}
knopf.addEventListener('click', () => setzeSprache(t('en', 'de')));
setzeSprache(new URLSearchParams(location.search).has('en') ? 'en' : 'de');
