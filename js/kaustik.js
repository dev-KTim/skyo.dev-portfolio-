// Echte Kaustik: schickt einmalig rund eine Million Strahlen durch eine Glaskugel auf die Ebene darunter und zählt, wo das Licht landet (je Farbe eigene Brechzahl).
// Ergebnis ist ein Licht-Faktor: 0 = Schatten, 1 = ungestört, >1 = gebündelt. Kugelradius 1, Ebene bei z = -1.
import { DataTexture, RGBAFormat, HalfFloatType, LinearFilter, DataUtils } from '../lib/three.module.min.js';
export const LICHT = (() => {
  const l = [0.62, -0.66, -1],
    n = Math.hypot(...l);
  return l.map((x) => x / n);
})(); // Richtung, in die das Hauptlicht fliegt
export const FELD = { x: 0.62, y: -0.66, r: 1.7 };
export function kaustik(G = 192, S = 620) {
  const feld = [0, 1, 2].map(() => new Float32Array(G * G)),
    [lx, ly, lz] = LICHT,
    IOR = [1.4, 1.44, 1.49];
  const ul = Math.hypot(lz, lx),
    ux = -lz / ul,
    uz = lx / ul,
    vx = ly * uz,
    vy = lz * ux - lx * uz,
    vz = -ly * ux; // zwei Achsen quer zum Licht
  const brich = (dx, dy, dz, nx, ny, nz, e) => {
    const c = dx * nx + dy * ny + dz * nz,
      k = 1 - e * e * (1 - c * c);
    if (k < 0) return null;
    const f = e * c + Math.sqrt(k);
    return [e * dx - f * nx, e * dy - f * ny, e * dz - f * nz];
  };
  const pixel = (2 * FELD.r) / G,
    menge = ((4 / (S * S)) * Math.abs(1 / lz)) / (pixel * pixel);
  for (let i = 0; i < S; i++)
    for (let j = 0; j < S; j++) {
      const a = (2 * (i + 0.5)) / S - 1,
        b = (2 * (j + 0.5)) / S - 1,
        q = a * a + b * b;
      if (q >= 0.998) continue;
      const h = Math.sqrt(1 - q);
      const x = ux * a + vx * b - lx * h,
        y = vy * b - ly * h,
        z = uz * a + vz * b - lz * h;
      for (let f = 0; f < 3; f++) {
        const d = brich(lx, ly, lz, x, y, z, 1 / IOR[f]);
        if (!d) continue;
        const t = -2 * (d[0] * x + d[1] * y + d[2] * z),
          X = x + d[0] * t,
          Y = y + d[1] * t,
          Z = z + d[2] * t;
        const e = brich(d[0], d[1], d[2], -X, -Y, -Z, IOR[f]);
        if (!e || e[2] > -0.05) continue;
        const w = (Z + 1) / -e[2],
          gx = (X + e[0] * w - FELD.x + FELD.r) / pixel - 0.5,
          gy = (Y + e[1] * w - FELD.y + FELD.r) / pixel - 0.5;
        const ix = Math.floor(gx),
          iy = Math.floor(gy),
          fx = gx - ix,
          fy = gy - iy;
        if (ix < 0 || iy < 0 || ix > G - 2 || iy > G - 2) continue;
        const m = feld[f],
          o = iy * G + ix;
        m[o] += menge * (1 - fx) * (1 - fy);
        m[o + 1] += menge * fx * (1 - fy);
        m[o + G] += menge * (1 - fx) * fy;
        m[o + G + 1] += menge * fx * fy;
      }
    }
  for (const m of feld) {
    // Flächen außerhalb des Kugelschattens bekommen volles Licht, danach leicht glätten
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const x = (i + 0.5) * pixel - FELD.r + FELD.x,
          y = (j + 0.5) * pixel - FELD.r + FELD.y,
          wz = -1,
          s = -(x * lx + y * ly + wz * lz),
          px = x + lx * s,
          py = y + ly * s,
          pz = wz + lz * s,
          r = Math.hypot(px, py, pz);
        m[j * G + i] += Math.min(1, Math.max(0, (r - 0.97) / 0.06));
      }
    const t = new Float32Array(m);
    for (let j = 1; j < G - 1; j++)
      for (let i = 1; i < G - 1; i++) {
        const o = j * G + i;
        m[o] =
          (4 * t[o] +
            2 * (t[o - 1] + t[o + 1] + t[o - G] + t[o + G]) +
            t[o - G - 1] +
            t[o - G + 1] +
            t[o + G - 1] +
            t[o + G + 1]) /
          16;
      }
  }
  const d = new Uint16Array(G * G * 4);
  for (let i = 0; i < G * G; i++) {
    for (let f = 0; f < 3; f++) d[4 * i + f] = DataUtils.toHalfFloat(Math.min(feld[f][i], 14));
    d[4 * i + 3] = 15360;
  }
  const t = new DataTexture(d, G, G, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
