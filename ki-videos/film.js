import {FILM} from './daten.js'; import {spaeter} from './warm.js';
// Die ganze Folge zum Ziehen: ein Bildpunkt auf dem Streifen = ein Bild aus Blender (30 je Sekunde).
const RUHE = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function film(feld) {
  const c = feld.querySelector('canvas'), z = c.getContext('2d'), q = (s) => feld.parentElement.querySelector(s), nr = q('.nr'), wer = q('.wer'), satz = q('.satz'), code = q('.code'), knopf = q('.abspielen'), S = FILM.schnitte, n = S.length, FPS = FILM.bilder / FILM.dauer;
  let bilder = null, streif = null; let W = 0, H = 0, D = 1, t = 0, v = 0, hand = null, da = false, lauf = 0, alt = 0, spielt = !RUHE, zeigt = -1, zeile = -2;
  const miss = () => { const k = c.getBoundingClientRect(); W = k.width; H = k.height; D = Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2); c.width = Math.round(W * D); c.height = Math.round(H * D); };
  const shot = (s) => { let i = n - 1; while (i > 0 && S[i] > s) i--; return i; };
  const rund = (x, y, b, h, r) => { z.beginPath(); z.roundRect ? z.roundRect(x, y, b, h, r) : z.rect(x, y, b, h); };
  const lies = (i) => {
    if (i !== zeigt) { zeigt = i; nr.textContent = i + 1; const l = (S[i + 1] ?? FILM.dauer) - S[i]; code.textContent = `${FILM.namen[i]} · ${l.toFixed(2).replace('.', ',')} s`; if (!spielt) { feld.setAttribute('aria-valuenow', i + 1); } }
    let k = -1; FILM.zeilen.forEach((y, j) => { if (t >= y[2] - 0.05) k = j; }); if (k !== zeile) { zeile = k; const y = FILM.zeilen[Math.max(0, k)]; wer.textContent = y[0]; satz.textContent = y[1]; feld.setAttribute('aria-valuetext', `Einstellung ${i + 1} von ${n}. ${y[0]}: ${y[1]}`); }
  };
  const mal = () => {
    z.setTransform(D, 0, 0, D, 0, 0); z.clearRect(0, 0, W, H); const sh = Math.min(92, H * 0.17), sy = H - sh - 4, bh = sy - 46, bb = (bh * 9) / 16, cx = W / 2, i = shot(t), l = (S[i + 1] ?? FILM.dauer) - S[i], u = Math.min(1, (t - S[i]) / l), e = 0.5 * Math.sign(u - 0.5) * Math.pow(Math.abs(2 * u - 1), 3), p = i + e;
    if (bilder) {
      const w = bilder.width / 9, h = bilder.height / 7, liste = []; for (let k = Math.max(0, i - 7); k <= Math.min(n - 1, i + 7); k++) liste.push(k); liste.sort((a, b) => Math.abs(b - p) - Math.abs(a - p));
      for (const k of liste) {
        const d = k - p, a = Math.min(1, Math.abs(d)), s = 1 - 0.36 * a, x = cx + Math.sign(d) * (a * bb * 0.86 + Math.max(0, Math.abs(d) - 1) * bb * 0.7), b = bb * s, hh = bh * s, y = 8 + (bh - hh) * 0.55; if (x + b / 2 < 0 || x - b / 2 > W) continue;
        z.save(); z.translate(x, y + hh / 2); z.rotate(d * 0.035); rund(-b / 2, -hh / 2, b, hh, 16 * s); z.clip(); z.drawImage(bilder, (k % 9) * w, Math.floor(k / 9) * h, w, h, -b / 2, -hh / 2, b, hh); if (a > 0.02) { z.fillStyle = `rgba(10,10,10,${0.62 * a})`; z.fillRect(-b / 2, -hh / 2, b, hh); } z.restore();
      }
    }
    const x0 = cx - t * FPS; if (streif) { z.save(); rund(x0, sy, FILM.bilder, sh, 6); z.clip(); z.imageSmoothingEnabled = false; z.drawImage(streif, x0, sy, FILM.bilder, sh); z.restore(); }
    z.fillStyle = '#0a0a0a'; for (let k = 1; k < n; k++) { const x = x0 + S[k] * FPS; if (x > -2 && x < W + 2) z.fillRect(x - 0.75, sy, 1.5, sh); }
    const a0 = x0 + S[i] * FPS, b0 = l * FPS; z.strokeStyle = '#ff6a3d'; z.lineWidth = 3; rund(a0 + 1, sy - 1.5, b0 - 2, sh + 3, 5); z.stroke(); z.beginPath(); z.moveTo(cx, sy - 26); z.lineTo(cx, sy + sh + 3); z.stroke(); z.fillStyle = '#ff6a3d'; z.beginPath(); z.moveTo(cx - 9, sy - 32); z.lineTo(cx + 9, sy - 32); z.lineTo(cx, sy - 17); z.fill();
  };
  const bild = (j) => {
    lauf = 0; const dt = Math.min(0.05, (j - alt) / 1000 || 0.016); alt = j;
    if (!hand) { if (Math.abs(v) > 0.05) { t += v * dt; v *= Math.exp(-dt * 2.4); if (Math.abs(v) < 0.05) v = 0; } else if (spielt) t += dt; }
    if (t > FILM.dauer - 0.02) { t = hand || v ? FILM.dauer - 0.02 : 0; v = 0; } if (t < 0) { t = 0; v = 0; } lies(shot(t)); mal(); if (da && (spielt || v || hand)) los();
  };
  const los = () => { if (!lauf) { if (performance.now() - alt > 80) alt = performance.now() - 16; lauf = requestAnimationFrame(bild); } };
  const stell = (an) => { spielt = an; knopf.textContent = an ? 'Anhalten' : 'In Echtzeit abspielen'; los(); }; stell(spielt); knopf.addEventListener('click', () => { v = 0; stell(!spielt); });
  feld.addEventListener('pointerdown', (e) => { hand = [e.clientX, t, performance.now(), e.clientX]; v = 0; feld.setPointerCapture(e.pointerId); feld.classList.add('fest'); stell(false); });
  feld.addEventListener('pointermove', (e) => { if (!hand) return; const j = performance.now(), d = Math.max(4, j - hand[2]); v = v * 0.6 + (-(e.clientX - hand[3]) / FPS / (d / 1000)) * 0.4; hand[2] = j; hand[3] = e.clientX; t = Math.max(0, Math.min(FILM.dauer - 0.02, hand[1] - (e.clientX - hand[0]) / FPS)); los(); });
  for (const a of ['pointerup', 'pointercancel']) feld.addEventListener(a, () => { if (!hand) return; if (performance.now() - hand[2] > 90) v = 0; v = Math.max(-28, Math.min(28, v)); hand = null; feld.classList.remove('fest'); los(); });
  feld.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); stell(!spielt); return; } const w = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -99, End: 99}[e.key]; if (!w) return; e.preventDefault(); stell(false); v = 0; const i = Math.max(0, Math.min(n - 1, shot(t) + w)); t = S[i] + ((S[i + 1] ?? FILM.dauer) - S[i]) * 0.5; feld.setAttribute('aria-valuenow', i + 1); los(); });
  miss(); lies(0); let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; miss(); los(); } });
  new IntersectionObserver((e) => { da = e[0].isIntersecting; if (da) los(); }, {rootMargin: '100px'}).observe(c);
  const lade = async (u) => { const x = new Image(); x.src = u; await x.decode(); return window.createImageBitmap ? createImageBitmap(x).catch(() => x) : x; }; // abseits vom Hauptfaden entpackt
  const vor = new IntersectionObserver((e) => { if (!e[0].isIntersecting) return; vor.disconnect(); lade('medien/strichfilm.jpg').then((x) => { streif = x; spaeter(mal); }, () => {}); lade('medien/film.jpg').then((x) => { bilder = x; spaeter(mal); }, () => {}); }, {rootMargin: '2600px'}); vor.observe(c);
}
