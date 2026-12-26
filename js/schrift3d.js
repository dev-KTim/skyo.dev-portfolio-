// Baut aus den Umrissen (dünn und fett, gleiche Punktzahl) ein einziges Netz je Wort. Stärke, Beulen und Kippen rechnet der Vertex-Shader.
import { BufferGeometry, BufferAttribute } from '../lib/three.module.min.js';
const KAP = 0.7275;
export const FASE = 0.021; // Versalhöhe, Rundungsradius in Geviert
export const flaeche = (p) => {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i += 2) {
    const j = (i + 2) % n;
    a += p[i] * p[j + 1] - p[j] * p[i + 1];
  }
  return a / 2;
};
export const normalen = (p, s) => {
  const n = p.length,
    o = new Float32Array(n);
  for (let i = 0; i < n; i += 2) {
    const a = (i - 2 + n) % n,
      b = (i + 2) % n;
    let x = 0,
      y = 0;
    for (const [u, v] of [
      [a, i],
      [i, b],
    ]) {
      const dx = p[v] - p[u],
        dy = p[v + 1] - p[u + 1],
        l = Math.hypot(dx, dy);
      if (l > 1e-5) {
        x += dy / l;
        y -= dx / l;
      }
    }
    const l = Math.hypot(x, y) || 1;
    o[i] = (s * x) / l;
    o[i + 1] = (s * y) / l;
  }
  return o;
};
export const drin = (x, y, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};

/** Setzt Zeilen auf Blockbreite. Ergebnis: {geo, felder:[{z,x,y,b,h,wort}], breite, hoehe} – Block ist um (0,0) zentriert. */
export function setze(
  glyphen,
  zeilen,
  breite,
  { luecke = 0.05, dicke = 0.42, eng = 0.035, maxHoehe = 99, gesamt = 99, links = false, rund: RUND = 5 } = {},
) {
  const felder = [],
    z2 = [];
  for (const zeile of zeilen) {
    const g = [...zeile].map((c) => glyphen[c] ?? null);
    const kanten = g.map((q) => {
      if (!q) return [0, 0.2];
      let a = 9,
        b = -9;
      for (const k of q.k)
        for (let i = 0; i < k.f.length; i += 2) {
          a = Math.min(a, k.f[i]);
          b = Math.max(b, k.f[i]);
        }
      return [a, b];
    });
    const em = kanten.reduce((s, k) => s + k[1] - k[0], 0) + eng * (g.length - 1);
    z2.push({ zeile, g, kanten, s: Math.min(breite / em, maxHoehe / KAP), em });
  }
  const ganz = z2.reduce((s, q) => s + q.s * KAP, 0);
  if (ganz > gesamt) {
    const gr = Math.max(...z2.map((q) => q.s));
    let lo = 0,
      hi = gr;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      if (z2.reduce((s, q) => s + Math.min(q.s, m) * KAP, 0) > gesamt) hi = m;
      else lo = m;
    }
    for (const q of z2) q.s = Math.min(q.s, lo);
  }
  const hoehe = z2.reduce((s, q) => s + q.s * KAP, 0) + ((luecke * breite) / 10) * (z2.length - 1) * 2;
  let y = hoehe / 2;
  const v = { pf: [], pd: [], nf: [], nd: [], pr: [], nr: [] },
    idx = [];
  let nr = 0,
    wort = 0;
  for (const q of z2) {
    const s = q.s;
    y -= s * KAP;
    let x = links ? -breite / 2 : (-q.em * s) / 2;
    wort++;
    q.g.forEach((gl, i) => {
      if (!gl) {
        x += (0.2 + eng) * s;
        wort++;
        return;
      }
      const [k0, k1] = q.kanten[i],
        ox = x - k0 * s,
        oy = y,
        ko = gl.k.map((k) => ({ f: k.f, d: k.d })),
        ver = (gl.wf - gl.wd) / 2;
      for (const k of ko) {
        k.nf = normalen(k.f, -1);
        k.nd = normalen(k.d, -1);
      }
      for (const gruppe of gl.g) {
        const teile = gruppe.k.map((i) => ko[i]),
          start = [];
        for (const k of teile) {
          const n = k.f.length / 2,
            basis = v.nr.length;
          start.push(basis);
          for (let r = 0; r <= RUND + 1; r++)
            for (let j = 0; j < n; j++) {
              const w = ((Math.min(r, RUND) / RUND) * Math.PI) / 2,
                ein = FASE * s * (1 - Math.sin(w)),
                hz = r > RUND ? 0 : dicke - FASE * s * (1 - Math.cos(w));
              v.pf.push(ox + k.f[2 * j] * s, oy + k.f[2 * j + 1] * s);
              v.pd.push(ox + (k.d[2 * j] + ver) * s, oy + k.d[2 * j + 1] * s);
              v.nf.push(k.nf[2 * j], k.nf[2 * j + 1]);
              v.nd.push(k.nd[2 * j], k.nd[2 * j + 1]);
              v.pr.push(ein, hz, Math.sin(w));
              v.nr.push(nr);
            }
          for (let r = 0; r <= RUND; r++)
            for (let j = 0; j < n; j++) {
              const A = basis + r * n + j,
                B = basis + r * n + ((j + 1) % n),
                C = A + n,
                D = B + n;
              idx.push(A, B, C, B, D, C);
            }
        }
        const alle = teile.flatMap((k, t) => Array.from({ length: k.f.length / 2 }, (_, j) => start[t] + j));
        for (const i of gruppe.t) idx.push(alle[i]);
      }
      felder.push({
        z: q.zeile[i],
        wort,
        x: x + ((k1 - k0) * s) / 2,
        y: y + (s * KAP) / 2,
        b: (k1 - k0) * s,
        h: s * KAP,
      });
      x += (k1 - k0 + eng) * s;
      nr++;
    });
    y -= ((luecke * breite) / 10) * 2;
  }
  const geo = new BufferGeometry(),
    att = (n, a, g) => geo.setAttribute(n, new BufferAttribute(new Float32Array(a), g));
  att('position', v.pr, 3);
  att('pf', v.pf, 2);
  att('pd', v.pd, 2);
  att('nf', v.nf, 2);
  att('nd', v.nd, 2);
  att('nr', v.nr, 1);
  geo.setIndex(idx);
  return { geo, felder, breite, hoehe, dicke };
}
