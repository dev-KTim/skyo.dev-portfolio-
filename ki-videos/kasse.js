import {KAUFLINK, NUTZUNG, UPDATES} from './kauf.js';
// Schaltet die Seite zwischen „zu“ und „offen“ um. Ohne JavaScript bleibt „zu“ stehen.
const test = location.hostname === 'localhost' && new URLSearchParams(location.search).get('kauf') === 'test';
let link = null; try { link = KAUFLINK ? new URL(KAUFLINK) : null; } catch { /* kaputter Link = nicht freigeschaltet */ }
if (link && link.protocol !== 'https:') link = null;
if (link && !link.searchParams.has('locale')) link.searchParams.set('locale', 'de');
if (link && !(NUTZUNG.trim() && UPDATES.trim())) { console.warn('Verkauf bleibt zu: In kauf.js fehlen NUTZUNG oder UPDATES.'); link = null; }
if (test || link) {
  document.documentElement.dataset.kauf = test ? 'test' : 'offen';
  for (const e of document.querySelectorAll('[data-zu]')) e.hidden = true;
  for (const e of document.querySelectorAll('[data-offen]')) e.hidden = false;
  for (const [id, t] of [['nutzung', NUTZUNG], ['updates', UPDATES]]) { const e = document.getElementById(id); e.textContent = t.trim() || 'Noch nicht festgelegt. Ohne diese Angabe geht der Verkauf nicht auf.'; e.classList.toggle('warnung', !t.trim()); }
  const k = document.getElementById('kasse');
  if (test) {
    k.removeAttribute('href'); k.setAttribute('role', 'button'); k.tabIndex = 0; k.classList.add('test'); k.textContent = 'TEST: Zur Kasse bei Polar (15 €)';
    const sag = (e) => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); document.getElementById('testhinweis').hidden = false; };
    k.addEventListener('click', sag); k.addEventListener('keydown', sag);
  } else k.href = link.href;
}
