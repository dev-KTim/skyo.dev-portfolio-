// Ohne WebGL: dieselben gezeichneten Szenen als normale Bilder in der Seite. Bewegt nur, solange sie zu sehen sind.
import { SZENEN, B, H } from './szenen.js';
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  sichtbar = new Set();
let laeuft = false;
export async function starteOhne() {
  if (laeuft) return;
  laeuft = true;
  await Promise.all([document.fonts.load('600 20px Mono'), document.fonts.load('700 20px Inter')]);
  const wacht = new IntersectionObserver((e) => {
    for (const z of e) sichtbar[z.isIntersecting ? 'add' : 'delete'](z.target);
  });
  for (const c of document.querySelectorAll('canvas[data-szene]')) {
    const s = SZENEN[c.dataset.szene];
    c.width = B;
    c.height = H;
    await s.lade?.();
    s.mal(c.getContext('2d'), s.ruhe, false);
    wacht.observe(c);
  }
  const mal = (t) => {
    for (const c of sichtbar) {
      const s = SZENEN[c.dataset.szene];
      s.mal(c.getContext('2d'), ruhig ? s.ruhe : t / 1000, false);
    }
  };
  if (ruhig) for (const n of ['spiel', 'sprache']) addEventListener(n, () => mal(0));
  else {
    let letzte = 0;
    const lauf = (t) => {
      if (document.documentElement.classList.contains('gl')) {
        laeuft = false;
        return;
      }
      if (t - letzte > 32) {
        letzte = t;
        mal(t);
      }
      requestAnimationFrame(lauf);
    };
    requestAnimationFrame(lauf);
  }
}
