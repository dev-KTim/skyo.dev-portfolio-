// Linien wie von Hand gezogen. Gleicher Startwert ergibt immer dieselbe Zeichnung.
export const NS = 'http://www.w3.org/2000/svg';
export const wuerfel = (saat) => () => ((saat = (saat * 16807) % 2147483647) / 2147483647);

// Weiche Kurve durch eine Punktliste [[x, y], …] als SVG-Pfad
export function glatt(p) {
  const f = (v) => v.toFixed(1);
  if (p.length < 3) return `M${f(p[0][0])} ${f(p[0][1])}L${f(p[1][0])} ${f(p[1][1])}`;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i][0])} ${f(p[i][1])} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
  const e = p[p.length - 1]; return d + `L${f(e[0])} ${f(e[1])}`;
}
export function strich(x1, y1, x2, y2, z, zitter = 1.4, stueck = 26) {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(2, Math.round(l / stueck)), nx = -(y2 - y1) / l, ny = (x2 - x1) / l, p = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (z() - 0.5) * 2 * zitter; p.push([x1 + (x2 - x1) * t + nx * a, y1 + (y2 - y1) * t + ny * a]); }
  return glatt(p);
}
export function kreis(cx, cy, r, z, zitter = 1.6) {
  const p = [], n = Math.max(10, Math.round(r / 3)), a0 = z() * 6.28;
  for (let i = 0; i <= n + 1; i++) { const a = a0 + (i / n) * 6.283, q = r + (z() - 0.5) * 2 * zitter; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
  return glatt(p);
}
export const kasten = (x, y, b, h, z, zi = 1.3) => { const u = 2; return strich(x - u * z(), y, x + b + u * z(), y, z, zi) + strich(x + b, y - u * z(), x + b, y + h + u * z(), z, zi) + strich(x + b + u * z(), y + h, x - u * z(), y + h, z, zi) + strich(x, y + h + u * z(), x, y - u * z(), z, zi); };
export function schraffur(x, y, b, h, z, abstand = 7) {
  let d = ''; for (let s = abstand; s < b + h; s += abstand) { const x1 = Math.min(s, b), y1 = Math.max(0, s - b), x2 = Math.max(0, s - h), y2 = Math.min(s, h); if (Math.abs(x1 - x2) > 2) d += strich(x + x1, y + y1, x + x2, y + y2, z, 0.6, 40); }
  return d;
}

/* Kleine Zeichensprache für die Skizzen. Vorn „o“ = orange.
   L x1 y1 x2 y2 · R x y b h · C cx cy r · H x y b h (schraffiert) · P x y x y … (Kurve) */
export function zeichne(svg, befehle, saat = 11) {
  const z = wuerfel(saat), g = svg.appendChild(document.createElementNS(NS, 'g')); let i = 0;
  for (const zeile of befehle) {
    const o = zeile[0] === 'o', [a, ...w] = (o ? zeile.slice(1) : zeile).trim().split(/\s+/), n = w.map(Number);
    const d = a === 'L' ? strich(...n, z) : a === 'R' ? kasten(...n, z) : a === 'C' ? kreis(...n, z) : a === 'H' ? schraffur(...n, z) : glatt(n.reduce((p, v, k) => (k % 2 ? p[p.length - 1].push(v) : p.push([v]), p), []));
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', 1); if (o) p.setAttribute('class', 'o'); p.style.setProperty('--i', i++); g.append(p);
  }
  return g;
}
