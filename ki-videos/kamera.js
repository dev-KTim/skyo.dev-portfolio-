import {strich, wuerfel} from './krakel.js'; import {KAMERAS} from './daten.js';
// Kamera-Rezepte zum Ausprobieren: eine kleine 3D-Szene, gezeichnet wie mit dem Stift. Die Striche „atmen“ achtmal je Sekunde.
const RUHE = matchMedia('(prefers-reduced-motion: reduce)').matches, TINTE = '#171819', ROT = '#d9430f', PAPIER = '#fbf8ef', G = 1.9, ZIEL = [0, 0.78, 0];
const F = []; // Flächen: {p: Ecken, s: Schraffur, f: Farbe}
const quader = (x, y, z, b, h, t, o = {}) => { const [a, c, d, e] = [x - b / 2, x + b / 2, z - t / 2, z + t / 2]; F.push({p: [[a, y, e], [c, y, e], [c, y + h, e], [a, y + h, e]], ...o}, {p: [[c, y, d], [a, y, d], [a, y + h, d], [c, y + h, d]], ...o}, {p: [[c, y, e], [c, y, d], [c, y + h, d], [c, y + h, e]], ...o, s: o.s ?? 5}, {p: [[a, y, d], [a, y, e], [a, y + h, e], [a, y + h, d]], ...o}, {p: [[a, y + h, e], [c, y + h, e], [c, y + h, d], [a, y + h, d]], ...o, s: 0}); };
const baum = (x, z, h, r) => { quader(x, 0, z, 0.12, h * 0.25, 0.12, {s: 0}); for (const [u, q] of [[0.2, 1], [0.5, 0.74]]) { const e = []; for (let i = 0; i < 6; i++) e.push([x + Math.cos(i * 1.047) * r * q, h * u, z + Math.sin(i * 1.047) * r * q]); for (let i = 0; i < 6; i++) F.push({p: [e[i], e[(i + 1) % 6], [x, h * (u + 0.5), z]], s: i % 3 === 0 ? 4 : 0}); } };
quader(0, 0, 0, 1.5, 1, 1.15);
F.push({p: [[-0.85, 0.95, 0.72], [0.85, 0.95, 0.72], [0.85, 1.62, 0], [-0.85, 1.62, 0]], s: 9, f: ROT}, {p: [[0.85, 0.95, -0.72], [-0.85, 0.95, -0.72], [-0.85, 1.62, 0], [0.85, 1.62, 0]], s: 9, f: ROT}, {p: [[0.75, 1, 0.575], [0.75, 1, -0.575], [0.75, 1.58, 0]]}, {p: [[-0.75, 1, -0.575], [-0.75, 1, 0.575], [-0.75, 1.58, 0]]});
F.push({p: [[-0.16, 0, 0.58], [0.16, 0, 0.58], [0.16, 0.56, 0.58], [-0.16, 0.56, 0.58]], s: 5, vor: 1}, {p: [[-0.58, 0.4, 0.58], [-0.3, 0.4, 0.58], [-0.3, 0.7, 0.58], [-0.58, 0.7, 0.58]], vor: 1}, {p: [[0.3, 0.4, 0.58], [0.58, 0.4, 0.58], [0.58, 0.7, 0.58], [0.3, 0.7, 0.58]], vor: 1}, {p: [[0.755, 0.4, 0.2], [0.755, 0.4, -0.2], [0.755, 0.7, -0.2], [0.755, 0.7, 0.2]], vor: 1});
quader(-0.42, 1.3, -0.2, 0.18, 0.55, 0.18, {s: 3}); baum(-1.6, -0.5, 1.5, 0.48); baum(1.75, -0.9, 1.85, 0.55); baum(-2.4, 1, 1.05, 0.36); baum(2.5, 0.7, 1.2, 0.4);
quader(0.8, 0, 0.92, 0.2, 0.34, 0.13, {s: 3}); quader(0.8, 0.34, 0.92, 0.3, 0.3, 0.16, {s: 0, f: ROT}); quader(0.8, 0.66, 0.92, 0.2, 0.2, 0.2, {s: 0});
const lerp = (a, b, t) => a + (b - a) * t, misch = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export function kamera(feld) {
  const c = feld.querySelector('canvas'), z = c.getContext('2d'), liste = feld.querySelector('.rezepte'), text = feld.querySelector('.rezepttext'); let W = 0, H = 0, D = 1, k = 0, t0 = 0, da = false, lauf = 0, letzt = 0, einmal = false;
  const miss = () => { const r = c.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(W * D); c.height = Math.round(H * D); };
  const lage = (r, u) => {
    const e = r.schnell ? 1 - Math.pow(1 - u, 4) : u * u * (3 - 2 * u), a = lerp(...r.a, e) * G, h = (lerp(...r.h, e) * Math.PI) / 180, d = (lerp(...r.d, e) * Math.PI) / 180, qx = r.quer ? lerp(...r.quer, e) * G : 0; let f = (42 + (r.f ? lerp(...r.f, e) : 0)) * Math.PI / 180;
    if (r.halten) f = 2 * Math.atan((Math.tan((52 * Math.PI) / 360) * r.a[0] * G) / a); return {o: [ZIEL[0] + Math.sin(d) * Math.cos(h) * a + qx, Math.max(0.12, ZIEL[1] + Math.sin(h) * a), ZIEL[2] + Math.cos(d) * Math.cos(h) * a], f};
  };
  const mal = (j) => {
    const r = KAMERAS[k], T = RUHE ? 1 : Math.min(1, Math.max(0, (j - t0) / 2600)), {o, f} = lage(r, T), vor = norm(minus(ZIEL, o)), re = norm(kreuz(vor, [0, 1, 0])), ho = kreuz(re, vor), s = Math.min(W, H * 1.1) / 2 / Math.tan(f / 2), cx = W / 2, cy = H * 0.5, w = wuerfel(RUHE ? 7 : 7 + Math.floor(j / 125) % 5 * 131);
    const P = (p) => { const q = minus(p, o), t = punkt(q, vor); return [cx + (punkt(q, re) / t) * s, cy - (punkt(q, ho) / t) * s, t]; };
    z.setTransform(D, 0, 0, D, 0, 0); z.fillStyle = PAPIER; z.fillRect(0, 0, W, H); z.lineCap = z.lineJoin = 'round';
    const zug = (a, b, zi = 1.1) => { if (a[2] < 0.15 || b[2] < 0.15) return ''; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 4000 ? '' : strich(a[0], a[1], b[0], b[1], w, zi, 46); };
    let ring = ''; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, b = ((i + 0.62) / 40) * 6.283; ring += zug(P([Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4]), P([Math.cos(b) * 3.4, 0, Math.sin(b) * 3.4]), 0.8); } z.strokeStyle = 'rgba(23,24,25,.5)'; z.lineWidth = 1.6; z.stroke(new Path2D(ring));
    let weg = ''; for (const x of [-0.22, 0.22]) weg += zug(P([x, 0, 0.7]), P([x * 1.6, 0, 2.1]), 1) + zug(P([x * 1.6, 0, 2.1]), P([x * 1.6 + 0.5, 0, 3.3]), 1); z.stroke(new Path2D(weg));
    const flaechen = F.map((q) => { const p = q.p.map(P), m = q.p.reduce((a, b) => a + Math.hypot(...minus(b, o)), 0) / p.length; return {q, p, t: m - (q.vor ? 0.35 : 0)}; }).filter((a) => a.p.every((b) => b[2] > 0.15)).sort((a, b) => b.t - a.t);
    for (const {q, p} of flaechen) {
      const n = punkt(kreuz(minus(q.p[1], q.p[0]), minus(q.p[2], q.p[0])), minus(o, q.p[0])); if (q.p.length === 4 && n < 0) continue;
      z.beginPath(); p.forEach((a, i) => (i ? z.lineTo(a[0], a[1]) : z.moveTo(a[0], a[1]))); z.closePath(); z.fillStyle = PAPIER; z.fill();
      if (q.s) { let d = ''; for (let i = 1; i < q.s; i++) { const u = i / q.s, [a, b, e, g] = q.p.length === 4 ? q.p : [q.p[0], q.p[1], q.p[2], q.p[2]]; d += zug(P(misch(a, g, u)), P(misch(b, e, u)), 0.7); } z.strokeStyle = q.f ?? TINTE; z.lineWidth = 1.1; z.stroke(new Path2D(d)); }
      let d = ''; p.forEach((a, i) => { d += zug(a, p[(i + 1) % p.length]); }); z.strokeStyle = q.f ?? TINTE; z.lineWidth = 2; z.stroke(new Path2D(d));
    }
    // Draufsicht: wo die Kamera steht und welchen Weg sie nimmt
    const g = Math.min(118, W * 0.25), mx = W - g / 2 - 18, my = g / 2 + 18, u = g / 2 / (5.2 * G); z.fillStyle = 'rgba(251,248,239,.94)'; z.strokeStyle = TINTE; z.lineWidth = 1.8; z.beginPath(); z.arc(mx, my, g / 2, 0, 7); z.fill(); z.stroke(); z.lineWidth = 1.6; z.strokeRect(mx - 0.75 * u * 1.4, my - 0.6 * u * 1.4, 1.5 * u * 1.4, 1.2 * u * 1.4);
    z.strokeStyle = ROT; z.lineWidth = 2; z.setLineDash([4, 4]); z.beginPath(); for (let i = 0; i <= 20; i++) { const q = lage(r, i / 20).o; z.lineTo(mx + q[0] * u, my + q[2] * u); } z.stroke(); z.setLineDash([]); z.fillStyle = ROT; const kx = mx + o[0] * u, ky = my + o[2] * u, wi = Math.atan2(-o[2], -o[0]); z.save(); z.translate(kx, ky); z.rotate(Math.hypot(o[0], o[2]) > 0.3 ? wi : -1.57); z.beginPath(); z.moveTo(-5, -4); z.lineTo(2, -4); z.lineTo(8, -7); z.lineTo(8, 7); z.lineTo(2, 4); z.lineTo(-5, 4); z.fill(); z.restore();
  };
  let zuletzt = 0; const bild = (j) => { lauf = 0; if (!RUHE && j - zuletzt < 30) return los(); zuletzt = j; if (j - t0 > 3500 && !RUHE) t0 = j; mal(j); if (da && !RUHE) los(); }, los = () => { if (!lauf) lauf = requestAnimationFrame(bild); };
  const waehl = (i) => { k = i; t0 = performance.now(); const g = document.createElement('b'), w = document.createElement('span'); g.textContent = KAMERAS[i].gut; w.textContent = KAMERAS[i].text; text.replaceChildren(g, w); [...liste.children].forEach((b, q) => b.setAttribute('aria-pressed', q === i)); los(); };
  KAMERAS.forEach((r, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = r.name; b.addEventListener('click', () => waehl(i)); liste.append(b); });
  miss(); waehl(0); let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; miss(); los(); } });
  new IntersectionObserver((e) => { const vorher = da; da = e[0].isIntersecting; if (da && !vorher) { t0 = performance.now(); los(); } }).observe(c);
}
