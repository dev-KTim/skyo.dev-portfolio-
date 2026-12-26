// Code-Ansicht: lädt die echten Dateien dieser Seite, sucht die Stelle, malt sie auf eine Leinwand (für das Glas) und als Text (zum Lesen).
import { CanvasTexture, LinearFilter, NoColorSpace } from '../lib/three.module.min.js';
const dateien = new Map();
const lade = (d) => {
  if (!dateien.has(d))
    dateien.set(
      d,
      fetch(d)
        .then((a) => a.text())
        .then((s) => s.split('\n')),
    );
  return dateien.get(d);
};

/** Liefert {name, zeilen: [[nummer, text], ...]} ab der gesuchten Stelle. */
export async function stelle({ datei, ab, zeige }, anzahl = 400) {
  const z = await lade(datei),
    i = Math.max(
      0,
      z.findIndex((l) => l.includes(ab)),
    );
  return { name: zeige ?? datei, zeilen: z.slice(i, i + anzahl).map((l, k) => [i + k + 1, l]) };
}

const FARBE = {
  kommentar: '#8d8378',
  text: '#ffc27a',
  zahl: '#ff9a5c',
  wort: '#ff6a3d',
  ruf: '#ffe3cf',
  rest: '#d8d0c8',
};
const WORT =
  /^(?:const|let|var|function|return|if|else|for|while|break|continue|new|class|export|import|from|async|await|this|true|false|null|try|catch|throw|of|in|private|public|string|using|void|int|float|bool|byte|vec2|vec3|vec4|mat3|mat4|uniform|varying|attribute|highp|precision|sampler2D)$/;
const TEIL =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d*\.?\d+(?:e-?\d+)?\b\.?)|([A-Za-z_$][\w$]*)(\s*\()?|([^A-Za-z_$\d"'`/]+|\/|["'`])/g;
export function faerbe(zeile) {
  // -> [[text, farbe], ...]
  const o = [];
  for (const m of zeile.matchAll(TEIL)) {
    if (m[1]) o.push([m[1], FARBE.kommentar]);
    else if (m[2]) o.push([m[2], FARBE.text]);
    else if (m[3]) o.push([m[3], FARBE.zahl]);
    else if (m[4]) {
      o.push([m[4], WORT.test(m[4]) ? FARBE.wort : m[5] ? FARBE.ruf : FARBE.rest]);
      if (m[5]) o.push([m[5], FARBE.rest]);
    } else o.push([m[0], FARBE.rest]);
  }
  return o;
}

/** Bricht lange Zeilen um: [[nummer oder '', text], ...] */
function umbruch(zeilen, breite) {
  const o = [];
  for (const [n, l] of zeilen) {
    const ein = Math.min(l.match(/^ */)[0].length, 12) + 2;
    let r = l,
      erste = true;
    do {
      let k = r.length;
      if (k > breite) {
        k = r.lastIndexOf(' ', breite);
        if (k < ein + 8) k = breite;
      }
      o.push([erste ? n : '', r.slice(0, k)]);
      r = r.slice(k).trimStart();
      if (r) r = ' '.repeat(ein) + r;
      erste = false;
    } while (r.trim());
  }
  return o;
}

export function textur(leinwand) {
  const t = new CanvasTexture(leinwand);
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  t.colorSpace = NoColorSpace;
  return t;
}

/** Die ganze Wand voll Code. Rückgabe: Textur und eine Funktion, die zu einem Punkt (0..1, 0..1 von oben) die Zeilennummer nennt. */
export async function codewand(quelle, b, h, dpr) {
  const g = Math.min(dpr, 2600 / Math.max(b, h)),
    c = document.createElement('canvas');
  c.width = Math.round(b * g);
  c.height = Math.round(h * g);
  const x = c.getContext('2d'),
    hoch = b < 700,
    px = hoch ? 12.5 : Math.max(16, b / 92),
    zh = px * 1.5,
    sp = Math.max(1, Math.round(b / (px * 47))),
    sb = b / sp,
    zeichen = Math.floor((sb - px * 4.4) / (px * 0.6));
  const { name, zeilen } = await stelle(quelle),
    reihen = Math.ceil(h / zh);
  let u = umbruch(zeilen, zeichen);
  while (u.length < reihen * sp) u = u.concat(u);
  await document.fonts.load(`500 ${px}px Mono`);
  x.scale(g, g);
  x.font = `500 ${px}px Mono, monospace`;
  x.textBaseline = 'middle';
  for (let s = 0; s < sp; s++)
    for (let r = 0; r < reihen; r++) {
      const [n, l] = u[s * reihen + r],
        y = (r + 0.5) * zh;
      let xx = s * sb + px * 0.8;
      x.fillStyle = '#7c5a48';
      x.fillText(String(n).padStart(3), xx, y);
      xx += px * 2.6;
      for (const [wort, farbe] of faerbe(l)) {
        x.fillStyle = farbe;
        x.fillText(wort, xx, y);
        xx += wort.length * px * 0.6;
      }
    }
  return {
    t: textur(c),
    name,
    zeile: (fx, fy) => {
      let i =
        Math.min(sp - 1, Math.max(0, Math.floor(fx * sp))) * reihen +
        Math.min(reihen - 1, Math.max(0, Math.floor((fy * h) / zh)));
      while (i > 0 && u[i][0] === '') i--;
      return u[i][0];
    },
  };
}

/** Lesbare Fassung als DOM (nur Text, kein innerHTML aus der Datei). */
export async function schreibe(kasten, quelle) {
  const { name, zeilen } = await stelle(quelle, 160),
    code = kasten.querySelector('code'),
    kopf = kasten.querySelector('p');
  kopf.children[0].textContent = name;
  kopf.children[1].textContent = `${zeilen[0][0]}–${zeilen.at(-1)[0]}`;
  code.replaceChildren();
  kasten.querySelector('pre').scrollTop = 0;
  for (const [n, l] of zeilen) {
    const z = document.createElement('span');
    z.className = 'z';
    const nr = document.createElement('i');
    nr.textContent = n;
    z.append(nr);
    for (const [w, f] of faerbe(l)) {
      const s = document.createElement('span');
      s.style.color = f;
      s.textContent = w;
      z.append(s);
    }
    z.append('\n');
    code.append(z);
  }
}
