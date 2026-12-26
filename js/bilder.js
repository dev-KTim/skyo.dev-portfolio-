// Alle bewegten Bilder als Texturen: gezeichnete Szenen (szenen.js), die Shader-Schau (schau.js) und zwei kurze Filme.
// Neu gemalt oder abgespielt wird nur, was gerade zu sehen ist.
import { CanvasTexture, Texture, LinearFilter, NoColorSpace } from '../lib/three.module.min.js';
import { SZENEN, HOCH, B, H } from './szenen.js';
import { Schau } from './schau.js';
import { sprache } from './sprache.js';

const FILME = ['ki-videos', 'ritter'];
const glatt = (t) => {
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  t.colorSpace = NoColorSpace;
  return t;
};

export class Bilder {
  constructor(ruhig, leicht) {
    this.ruhig = ruhig;
    this.takt = leicht ? 1 / 30 : 1 / 60;
    this.reihe = 0;
    this.alle = new Map();
    for (const n of FILME) this.alle.set(n, this.film(n));
    for (const n in SZENEN) {
      const c = document.createElement('canvas'),
        g = leicht ? 0.75 : 1;
      c.width = B * g;
      c.height = H * g;
      const x = c.getContext('2d');
      x.scale(g, g);
      this.alle.set(n, { n, t: glatt(new CanvasTexture(c)), x, szene: SZENEN[n], zuletzt: -1 });
    }
    this.schau = new Schau(leicht);
    this.alle.set('schau', { n: 'schau', t: this.schau.ziel.texture, zuletzt: -1 });
  }
  film(n) {
    const f = { n, t: glatt(new Texture()), film: null, an: false, zeit: -1 },
      bild = new Image();
    f.fertig = new Promise((ok) => {
      bild.onload = () => {
        if (!f.laeuft) {
          f.t.image = bild;
          f.t.needsUpdate = true;
        }
        ok();
      };
      bild.onerror = ok;
    });
    bild.src = `filme/${n}.jpg`;
    return f;
  }
  async lade() {
    await this.schau.lade();
    for (const f of this.alle.values()) await (f.fertig ?? f.szene?.lade?.());
  }
  textur(n) {
    return this.alle.get(n).t;
  }
  /** Szenen einmal malen, damit überall etwas steht. */
  grund(voll) {
    for (const f of this.alle.values()) if (!f.film && !f.fertig) this.mal(f, f.szene?.ruhe ?? 1.2, voll);
  }
  mal(f, zeit, voll) {
    f.zuletzt = zeit;
    f.sprache = sprache;
    f.hoch = HOCH.matches;
    if (!f.szene) return this.schau.mal(voll, zeit);
    f.szene.mal(f.x, zeit);
    f.t.needsUpdate = true;
  }
  /** namen = gerade sichtbar. nebenher = darf zwischendurch weiterlaufen (Startwand). */
  brauche(namen, nebenher, zeit, voll) {
    for (const n of FILME) {
      const f = this.alle.get(n),
        soll = namen.has(n) && !this.ruhig;
      if (soll && !f.film) this.starte(f);
      if (f.film && soll !== f.an) {
        f.an = soll;
        if (soll)
          f.film.play().catch(() => {
            f.an = false;
          });
        else f.film.pause();
      }
      const v = f.film;
      if (f.an && v.readyState >= 2 && v.currentTime !== f.zeit) {
        f.zeit = v.currentTime;
        this.nimm(f);
      }
    }
    for (const n of namen) this.vielleicht(this.alle.get(n), zeit, voll, this.takt);
    if (nebenher.length && !this.ruhig) {
      const f = this.alle.get(nebenher[(this.reihe = (this.reihe + 1) % nebenher.length)]);
      if (!namen.has(f.n)) this.vielleicht(f, zeit, voll, 0.12);
    }
  }
  vielleicht(f, zeit, voll, abstand) {
    if (f.fertig) return;
    const neu = f.sprache !== sprache || f.hoch !== HOCH.matches || f.veraltet;
    if (this.ruhig || f.szene?.still) {
      if (neu) this.mal(f, f.szene?.ruhe ?? 1.2, voll);
    } else if (neu || Math.abs(zeit - f.zuletzt) >= abstand * 0.9) this.mal(f, zeit, voll);
    f.veraltet = false;
  }
  starte(f) {
    const v = (f.film = document.createElement('video'));
    v.width = 432;
    v.height = 768;
    v.muted = v.loop = v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.src = `filme/${f.n}.mp4`;
  }
  nimm(f) {
    if (!f.laeuft) {
      f.laeuft = true;
      f.t.dispose();
      f.t.image = f.film;
    }
    f.t.needsUpdate = true;
  }
  /** Nur Prüfuhr: bildgenau. */
  async springe(namen, nebenher, t, voll) {
    for (const n of new Set([...namen, ...nebenher])) {
      const f = this.alle.get(n);
      if (!f.fertig) {
        this.mal(f, f.szene?.still ? 0 : t, voll);
        continue;
      }
      if (!f.film) {
        this.starte(f);
        await new Promise((ok) => {
          f.film.onloadeddata = f.film.onerror = ok;
        });
      }
      const z = t % (f.film.duration - 0.05);
      if (Math.abs(f.film.currentTime - z) > 0.004)
        await new Promise((ok) => {
          f.film.onseeked = ok;
          f.film.currentTime = z;
        });
      this.nimm(f);
    }
  }
}
