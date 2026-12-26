import {Glas} from './glas.js'; import {strich, kasten, schraffur, wuerfel} from './krakel.js'; import {FOLGEN} from './daten.js'; import {spaeter} from './warm.js';
// Alle 23 Folgen als Handskizze. Finger, Maus oder Pfeiltasten schieben die Glaskugel, darin stehen Name und Zahl.
const RUHE = matchMedia('(prefers-reduced-motion: reduce)').matches, zahl = (n) => n.toLocaleString('de-DE'), TINTE = '#171819', ROT = '#d9430f', PAPIER = '#f5f1e6';
export function schau(feld, ohne = false) {
  const c = feld.querySelector('canvas'), aus = feld.parentElement.querySelector('.ablesen'), knopf = feld.parentElement.querySelector('.sortieren'), n = FOLGEN.length, max = Math.max(...FOLGEN.map((f) => f[1]));
  const glas = ohne ? {} : new Glas(c, {hell: true, grund: [0.961, 0.945, 0.902]}), g2 = glas.gl ? null : c.getContext('2d'), blatt = document.createElement('canvas'), z = blatt.getContext('2d'), innen = document.createElement('canvas'), s = innen.getContext('2d'); innen.width = innen.height = 576;
  let W = 0, H = 0, D = 1, R = 60, boden = 0, oben = 0, breit = 0, pfade = [], linien = [], platz = FOLGEN.map((_, i) => i), soll = platz.slice(), stand = 0, da = false, lauf = 0, alt = 0, x = -80, y = 0, vx = 0, vy = 0, jetzt = 0, angefasst = false, zeigt = -1, nachGroesse = false, tour = 0, tot = false, frisch = 1, seite = 1;
  const hoehe = (i) => (FOLGEN[i][1] / max) * (boden - oben), mitte = (p) => 10 + ((p + 0.5) * (W - 20)) / n, bei = (p) => { let b = 0; for (let i = 1; i < n; i++) if (Math.abs(platz[i] - p) < Math.abs(platz[b] - p)) b = i; return b; };
  const miss = () => {
    const k = c.getBoundingClientRect(); W = k.width; H = k.height; D = Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2); for (const q of [c, blatt]) { q.width = Math.round(W * D); q.height = Math.round(H * D); }
    R = Math.max(74, Math.min(116, W * 0.215)); boden = H - 84; oben = R * 1.05; breit = Math.min(44, ((W - 20) / n) * 0.66); const w = wuerfel(19);
    pfade = FOLGEN.map((f, i) => { const h = hoehe(i); return {rand: new Path2D(h > 5 ? kasten(-breit / 2, boden - h, breit, h, w, 0.9) : strich(-breit / 2, boden - h, breit / 2, boden - h + 0.6, w, 0.7)), innen: f[1] >= 5000 && h > 9 ? new Path2D(schraffur(-breit / 2 + 1.5, boden - h + 2, breit - 3, h - 3, w, W > 900 ? 9 : 6.5)) : null}; });
    const l = boden - (5000 / max) * (boden - oben); linien = [new Path2D(strich(4, boden, W - 4, boden - 1, w, 1.2, 60)), new Path2D(strich(4, l, W - 4, l, w, 0.8, 60)), l];
  };
  const balken = (q, aufRand) => {
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(1, stand * 2.1 - (platz[i] / n) * 1.1)); if (v <= 0) continue; const o = FOLGEN[i][1] > 1e5; q.save(); q.translate(mitte(platz[i]), 0); q.beginPath(); q.rect(-breit, boden + 4, breit * 2, -(hoehe(i) + 10) * v - 1); q.clip();
      q.strokeStyle = o ? ROT : TINTE; q.lineWidth = aufRand; q.lineCap = 'round'; q.stroke(pfade[i].rand); if (pfade[i].innen) { q.lineWidth = aufRand * 0.68; q.stroke(pfade[i].innen); } q.restore();
    }
  };
  const schreib = () => {
    z.setTransform(D, 0, 0, D, 0, 0); z.clearRect(0, 0, W, H); z.lineCap = 'round'; z.strokeStyle = TINTE; z.lineWidth = 2.2; z.stroke(linien[0]);
    z.save(); z.setLineDash([9, 8]); z.strokeStyle = ROT; z.lineWidth = 1.7; z.stroke(linien[1]); z.restore(); balken(z, W > 900 ? 2.3 : 1.7);
    const gr = W > 900 ? 34 : 24; z.fillStyle = TINTE; z.font = `600 ${W > 900 ? 30 : 23}px Caveat`; z.textBaseline = 'alphabetic';
    if (nachGroesse) { z.textAlign = 'left'; z.fillText('viel', 8, boden + 30); z.textAlign = 'right'; z.fillText('wenig', W - 8, boden + 30); } else { z.textAlign = 'left'; z.fillText('11. Dezember', 8, boden + 30); z.textAlign = 'right'; z.fillText('Heiligabend', W - 8, boden + 30); }
    z.fillStyle = ROT; z.strokeStyle = ROT; z.lineWidth = 2; z.font = `700 ${gr}px Caveat`; z.textAlign = 'center'; const p = nachGroesse ? 0.74 : W > 900 ? 0.42 : 0.36, mx = W * p, my = linien[2] - (W > 900 ? 96 : 74); z.globalAlpha = Math.max(0, Math.min(1, stand * 3 - 2));
    z.fillText('gestrichelt:', mx, my); z.fillText('5.000 Aufrufe', mx, my + gr * 0.92); z.stroke(new Path2D(strich(mx + 6, my + gr * 1.12, mx + 2, linien[2] - 5, wuerfel(5), 1.6, 14) + `M${mx - 5} ${linien[2] - 14}L${mx + 2} ${linien[2] - 4}L${mx + 9} ${linien[2] - 13}`)); z.globalAlpha = 1;
    if (glas.gl) glas.lade(blatt);
  };
  const zeilen = (t, b, f) => { s.font = f; if (s.measureText(t).width <= b) return [t]; const w = t.split(' '), a = [w.shift()]; for (const q of w) { if (s.measureText(a[a.length - 1] + ' ' + q).width > b) a.push(q); else a[a.length - 1] += ' ' + q; } return a; };
  const linse = (i) => { // Inhalt unter der Kugel, 3 Kugelradien breit. Immer genau die Folge, die auch darunter steht
    const Q = 1024 / 3; s.setTransform(0.5625, 0, 0, 0.5625, 0, 0); s.fillStyle = PAPIER; s.fillRect(0, 0, 1024, 1024); s.save(); s.translate(512, 512); s.scale(Q / R, Q / R); s.translate(-x, -y); s.globalAlpha = 0.2; balken(s, 2); s.restore(); s.globalAlpha = 1;
    s.textAlign = 'center'; s.textBaseline = 'alphabetic';
    {
      const f = FOLGEN[i], o = f[1] > 1e5, X = 512 + seite * (1 - frisch) * (1 - frisch) * Q * 0.3;
      const t = zahl(f[1]); s.font = '850 100px Inter'; const gr = Math.min(132, 100 * (Q * 0.84) / s.measureText(t).width), fn = `700 ${Math.round(Q * 0.145)}px Inter`, nm = zeilen(f[4], Q * 0.72, fn), y1 = 512 + gr * 0.12 - (nm.length - 1) * 18;
      s.fillStyle = PAPIER; s.globalAlpha = 0.9; s.beginPath(); s.ellipse(X, 520, Q * 0.62, Q * 0.42, 0, 0, 7); s.fill(); s.globalAlpha = 1; s.fillStyle = o ? ROT : TINTE; s.font = `850 ${gr}px Inter`; s.fillText(t, X, y1); s.fillStyle = TINTE; s.font = fn; nm.forEach((v, k) => s.fillText(v, X, y1 + Q * 0.17 + k * Q * 0.145));
    }
    glas.lade(innen, 1);
  };
  const lies = (i) => {
    if (i === zeigt) return; if (zeigt >= 0 && !RUHE) { seite = Math.sign(platz[i] - platz[zeigt]) || 1; frisch = 0; } zeigt = i; const [d, a, l, t, name] = FOLGEN[i], tag = d.slice(8) + '.' + d.slice(5, 7) + '.'; aus.querySelector('b').textContent = name; aus.querySelector('strong').textContent = zahl(a); aus.querySelector('span').textContent = `${tag} · ${zahl(l)} Likes · ${zahl(t)}-mal geteilt`;
    feld.setAttribute('aria-valuenow', Math.round(soll[i]) + 1); feld.setAttribute('aria-valuetext', `${name}, ${tag}: ${zahl(a)} Aufrufe, ${zahl(l)} Likes`);
  };
  const bild = (t) => {
    lauf = 0; const dt = Math.min(0.034, (t - alt) / 1000 || 0.016); alt = t; let neu = false;
    if (stand < 1) { stand = RUHE ? 1 : Math.min(1, stand + dt / 1.5); neu = true; }
    for (let i = 0; i < n; i++) if (Math.abs(soll[i] - platz[i]) > 0.002) { platz[i] += (soll[i] - platz[i]) * (RUHE ? 1 : 1 - Math.exp(-dt * 7)); neu = true; } else platz[i] = soll[i];
    if (!angefasst && !RUHE && tour < 1) { tour = Math.min(1, tour + dt / 3.4); const q = tour * tour * (3 - 2 * tour); jetzt = q * platz[13]; } else if (!angefasst) jetzt = platz[13];
    const i = bei(jetzt), am = (q) => ((q - 10) * n) / (W - 20) - 0.5, tx = Math.max(R * 0.98, Math.min(W - R * 0.98, mitte(jetzt))), ty = Math.min(boden - R * 0.9, boden - hoehe(i) + R * 0.1), vX = x, vY = y;
    if (RUHE) { x = tx; y = ty; } else { vx += ((tx - x) * 170 - vx * 24) * dt; vy += ((ty - y) * 110 - vy * 15) * dt; x += vx * dt; y += vy * dt; } y = Math.max(R * 0.96, y); const unter = bei(glas.gl ? am(x) + jetzt - am(tx) : jetzt); lies(unter); frisch = Math.min(1, frisch + dt / 0.13); if (neu) schreib();
    if (glas.gl) { glas.rolle(x - vX, y - vY, R); linse(unter); glas.mal(x * D, y * D, R * D, true); }
    else { g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, c.width, c.height); g2.drawImage(blatt, 0, 0); g2.setTransform(D, 0, 0, D, 0, 0); g2.beginPath(); g2.arc(mitte(jetzt), Math.min(boden - 6, boden - hoehe(i)), 13, 0, 7); g2.strokeStyle = ROT; g2.lineWidth = 3; g2.stroke(); }
    if (da && (neu || frisch < 1 || (!angefasst && tour < 1 && !RUHE) || Math.abs(vx) + Math.abs(vy) > 1.2 || Math.abs(tx - x) + Math.abs(ty - y) > 0.5)) los();
  };
  const los = () => { if (tot || !W) return; if (!lauf) { if (performance.now() - alt > 60) alt = performance.now() - 16; lauf = requestAnimationFrame(bild); } };
  const setz = (p) => { angefasst = true; jetzt = Math.max(0, Math.min(n - 1, p)); los(); };
  const zeig = (e) => { const k = c.getBoundingClientRect(); setz(((e.clientX - k.left - 10) * n) / (W - 20) - 0.5); };
  feld.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) zeig(e); }); feld.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') try { feld.setPointerCapture(e.pointerId); } catch { /* schon weg */ } zeig(e); });
  feld.addEventListener('keydown', (e) => { const w = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -99, End: 99}[e.key]; if (!w || tot) return; e.preventDefault(); setz(Math.round(jetzt) + w); });
  knopf.hidden = false; knopf.addEventListener('click', () => {
    if (tot) return;
    nachGroesse = !nachGroesse; const r = FOLGEN.map((f, i) => [f[1], i]).sort((a, b) => b[0] - a[0]), i = bei(jetzt); soll = FOLGEN.map((_, k) => (nachGroesse ? r.findIndex((q) => q[1] === k) : k)); knopf.textContent = nachGroesse ? 'Wieder nach Datum' : 'Nach Größe sortieren'; angefasst = true; jetzt = soll[i]; zeigt = -1; los();
  });
  const start = () => { if (W) return; miss(); y = boden - R; lies(13); schreib(); if (glas.gl) { linse(13); glas.mal(-9 * R, 0, R * D, true); } los(); }, bereit = () => spaeter(start); document.fonts.load('700 30px Caveat').then(() => document.fonts.load('850 80px Inter')).then(bereit, bereit); let br = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; miss(); schreib(); los(); } });
  c.addEventListener('webglcontextlost', () => { if (tot) return; tot = true; io.disconnect(); const neu = c.cloneNode(); c.replaceWith(neu); schau(feld, true); }); // Grafikspeicher weg: ohne Glas weiterzeichnen
  let reif = false; const io = new IntersectionObserver((e) => { da = e[0].isIntersecting; if (da) start(); if (da && (reif || e[0].intersectionRatio > 0.35)) { reif = true; los(); } else da = false; }, {threshold: [0, 0.36]}); io.observe(c);
}
