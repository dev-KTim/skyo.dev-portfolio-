// Glas und Skizzen werden kurz nach dem Laden nacheinander vorbereitet, sobald der Browser Luft hat. Sonst ruckelt es beim ersten Hineinscrollen.
const reihe = []; let dran = false, offen = document.readyState === 'complete';
const ruhig = window.requestIdleCallback ? (f) => requestIdleCallback(f, {timeout: 1200}) : (f) => setTimeout(f, 90);
const weiter = () => { if (dran || !offen || !reihe.length) return; dran = true; ruhig(() => { dran = false; const f = reihe.shift(); try { f?.(); } catch (e) { console.error('warm', e); } weiter(); }); };
export const spaeter = (f) => { reihe.push(f); weiter(); };
if (!offen) addEventListener('load', () => { offen = true; weiter(); }, {once: true});
