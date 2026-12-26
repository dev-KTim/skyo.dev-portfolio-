import {Glas} from './glas.js'; import {strich, wuerfel} from './krakel.js'; import {spaeter} from './warm.js';
// Die Kugel rollt mit dem Scrollen über das große Wort einer Überschrift. Wo sie war, sind die Buchstaben fett,
// darunter bleibt ein gezeichneter Strich. Am Ende bleibt sie klein neben dem Wort liegen, wie ein Punkt aus Glas.
// Man kann sie greifen und anstoßen. Der echte Text bleibt im Dokument.
const RUHE = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function rollt(h, hell = false) {
  let steht = false; const los = () => { if (!steht) { steht = true; io.disconnect(); bau(h, hell); } };
  const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) document.fonts.load('850 80px Inter').then(los); }, {rootMargin: '120px'}); io.observe(h); // schneller gescrollt als vorbereitet
  document.fonts.load('850 80px Inter').then(() => spaeter(los));
}
function bau(h, hell) {
  const c = document.createElement('canvas'); c.className = 'kugelbild'; c.setAttribute('aria-hidden', 'true');
  const papier = [0.961, 0.945, 0.902], glas = new Glas(c, {hell, grund: hell ? papier : undefined}); if (!glas.gl) return;
  const griff = document.createElement('span'); griff.className = 'griff'; griff.setAttribute('aria-hidden', 'true');
  h.append(c, griff); h.classList.add('kugel-an'); c.addEventListener('webglcontextlost', () => { h.classList.remove('kugel-an'); c.remove(); griff.remove(); });
  const blatt = document.createElement('canvas'), z = blatt.getContext('2d');
  let B = 0, H = 0, P = 0, R = 60, D = 1, y0 = 0, x0 = 0, x1 = 0, xr = 0, uy = 0, buch = [], linie = null, x = null, y = 0, r = 0, vx = 0, vy = 0, zx = 0, zy = 0, zr = 0, hand = null, frei = 0, da = false, lauf = 0, alt = 0, weit = 0, offen = true, ende = {x: 0, y: 0, r: 0};
  const miss = () => {
    const k = h.getBoundingClientRect(), riese = h.querySelector('.riese'), fs = parseFloat(getComputedStyle(riese).fontSize);
    R = Math.max(44, Math.min(118, fs * 0.42)); P = Math.ceil(R * 1.5); D = Math.min(devicePixelRatio || 1, innerWidth > 900 ? 1.5 : 2);
    buch = []; const b = document.createRange(), w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const e = n.parentElement, s = getComputedStyle(e), g = parseFloat(s.fontSize), gross = !!e.closest('.riese'); z.font = `${s.fontWeight} ${g}px Inter`; const m = z.measureText('H'), hoch = m.fontBoundingBoxAscent, voll = hoch + m.fontBoundingBoxDescent;
      for (let i = 0; i < n.data.length; i++) {
        if (!n.data[i].trim()) continue; b.setStart(n, i); b.setEnd(n, i + 1); const q = b.getBoundingClientRect(); if (!q.width) continue;
        buch.push({z: n.data[i], x: q.left - k.left + P, y: q.top - k.top + P + (q.height - voll) / 2 + hoch, b: q.width, g, w: +s.fontWeight, f: s.getPropertyValue('--farbe').trim() || (hell ? '#171819' : '#fafafa'), gross, t: gross && offen && !RUHE ? 0 : 1});
      }
    }
    const G = buch.filter((q) => q.gross); if (!G.length) return; x0 = Math.min(...G.map((q) => q.x)); x1 = Math.max(...G.map((q) => q.x + q.b)); const letzte = Math.max(...G.map((q) => q.y)), rand = innerWidth - k.left + P; // rechter Bildrand in Blattmaßen
    const er = Math.min(R * 0.56, (Math.min(rand, h.parentElement.getBoundingClientRect().right + 20 - k.left + P) - x1 - 14) / 2.1); ende = er >= 9 ? {x: x1 + er * 1.1 + 2, y: letzte - er, r: er} : {x: rand + R * 1.7, y: letzte - R * 0.6, r: R * 0.6}; // kein Platz neben dem Wort: ganz hinausrollen
    B = Math.ceil(Math.min(rand + R, Math.max(k.width + 2 * P, x1 + 3 * R))); H = Math.ceil(k.height + 2 * P); xr = Math.min(rand - R * 1.05, B - R * 1.7);
    c.style.cssText = `left:${-P}px;top:${-P}px;width:${B}px;height:${H}px`; for (const q of [c, blatt]) { q.width = Math.round(B * D); q.height = Math.round(H * D); }
    y0 = letzte - fs * 0.36; uy = letzte + fs * (/[gjpqy]/.test(riese.textContent) ? 0.25 : 0.17); linie = new Path2D(strich(x0, uy, x1, uy - 3, wuerfel(31), 2.2, 60)); ziel(); if (x === null || RUHE) { x = zx; y = zy; r = zr; } schreib();
  };
  const schreib = () => {
    z.setTransform(D, 0, 0, D, 0, 0); z.clearRect(0, 0, B, H); z.textBaseline = 'alphabetic';
    const e = (t) => 1 - Math.pow(1 - t, 3);
    for (const b of buch) {
      const q = e(b.t), w = b.gross ? 100 + (b.w - 100) * q : b.w; z.font = `${Math.round(w / 50) * 50} ${b.g}px Inter`; z.fillStyle = b.f;
      if (q >= 1) { z.fillText(b.z, b.x, b.y); continue; }
      const m = z.measureText(b.z).width; z.save(); z.translate(b.x + (b.b - m) / 2, b.y); z.scale(1, 0.86 + 0.14 * q); z.fillText(b.z, 0, 0); z.restore();
    }
    if (linie) { z.save(); z.beginPath(); z.rect(0, 0, x0 + (x1 - x0) * Math.max(0, Math.min(1, weit)), H); z.clip(); z.strokeStyle = hell ? '#d9430f' : '#ff6a3d'; z.lineWidth = Math.max(3, R * 0.07); z.lineCap = 'round'; z.stroke(linie); z.restore(); }
    glas.lade(blatt);
  };
  const ziel = () => {
    const k = h.getBoundingClientRect(), V = innerHeight, rest = document.documentElement.scrollHeight - V - scrollY, halt = Math.max(V * 0.52 - k.height * 0.6, k.top - rest + 8), /* am Seitenende kommt die Überschrift nicht höher */ s = RUHE ? 1 : Math.max(0, Math.min(1, (V * 0.98 - k.top) / Math.max(60, V * 0.98 - halt)));
    const an = x0 - R * 0.9, q = Math.max(0, (s - 0.72) / 0.28), g = q * q * (3 - 2 * q); zx = an + s * (ende.x - an); zy = y0 + (ende.y - y0) * g; zr = R + (ende.r - R) * g;
  };
  const bild = (t) => {
    lauf = 0; const dt = Math.min(0.034, (t - alt) / 1000 || 0.016); alt = t; const vorX = x, vorY = y; ziel();
    if (hand) { vx += ((hand[0] - x) * 260 - vx * 26) * dt; vy += ((hand[1] - y) * 260 - vy * 26) * dt; }
    else if (frei > 0) { frei -= dt; const q = Math.exp(-dt * 0.9); vx *= q; vy += ((y0 - y) * 90 - vy * 9) * dt; if (x < R * 1.05) { x = R * 1.05; vx = Math.abs(vx) * 0.62; } if (x > xr) { x = xr; vx = -Math.abs(vx) * 0.62; } if (Math.abs(vx) < 14) frei = Math.min(frei, 0.5); }
    else if (RUHE) { x = zx; y = zy; vx = vy = 0; }
    else { vx += ((zx - x) * 52 - vx * 14) * dt; vy += ((zy - y) * 90 - vy * 14) * dt; }
    const wr = hand || frei > 0 ? R : zr; r += (wr - r) * (RUHE ? 1 : 1 - Math.exp(-dt * 10)); x += vx * dt; y += vy * dt; y = Math.max(r * 1.02, Math.min(H - r * 1.02, y)); glas.rolle(x - vorX, y - vorY, r);
    let neu = false; const w = (x - x0) / (x1 - x0); if (w > weit) { neu = weit < 1; weit = w; }
    for (const b of buch) if (b.t < 1 && (b.t > 0 || x > b.x - R * 0.2 || weit > 0.8)) { b.t = Math.min(1, b.t + dt / 0.55); neu = true; }
    offen = buch.some((b) => b.t < 1); if (neu) schreib();
    glas.mal(x * D, y * D, r * D); const q = Math.max(r, 24); griff.style.transform = `translate(${x - P - q}px,${y - P - q}px)`; griff.style.width = griff.style.height = 2 * q + 'px';
    if (da && (hand || frei > 0 || neu || Math.abs(vx) + Math.abs(vy) > 1.5 || Math.abs(zx - x) + Math.abs(zy - y) > 0.8 || Math.abs(wr - r) > 0.3)) los();
  };
  const los = () => { if (!lauf) { if (performance.now() - alt > 60) alt = performance.now() - 16; lauf = requestAnimationFrame(bild); } };
  const ort = (e) => { const k = c.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; };
  griff.addEventListener('pointerdown', (e) => { griff.setPointerCapture(e.pointerId); hand = ort(e); griff.classList.add('fest'); los(); });
  griff.addEventListener('pointermove', (e) => { if (hand) { hand = ort(e); los(); } });
  for (const a of ['pointerup', 'pointercancel']) griff.addEventListener(a, () => { if (!hand) return; hand = null; griff.classList.remove('fest'); frei = RUHE ? 0 : 3.2; vx = Math.max(-2600, Math.min(2600, vx * 1.15)); los(); });
  miss(); if (x === null) return; glas.mal(x * D, y * D, r * D); los(); let br = innerWidth; // das erste Bild kostet am meisten, deshalb gleich hier
  addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; miss(); los(); } });
  addEventListener('scroll', () => { if (da) los(); }, {passive: true});
  new IntersectionObserver((e) => { da = e[0].isIntersecting; if (da) los(); }, {rootMargin: '120px'}).observe(h);
}
