// Ein Raum: Wand, Filmtafel, Buchstaben, Glaskörper-Zustand, Kamera. Gebaut aus einem Eintrag in daten.js.
import {
  Scene,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  PerspectiveCamera,
  Vector2,
  Vector3,
  Vector4,
  DataTexture,
  FloatType,
  RGBAFormat,
  NearestFilter,
} from '../lib/three.module.min.js';
import { setze } from './schrift3d.js';
import { WAND, TAFEL, BUCHSTABEN, SILHOUETTE } from './shader.js';
import { Koerper, Federn } from './physik.js';
import { FORM, FELDER, TAFEL as PLATZ } from './daten.js';
import { LICHT, FELD } from './kaustik.js';
const TAN = Math.tan((15 * Math.PI) / 180),
  MEHR = 128,
  weich = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
export class Raum {
  constructor(def, nr, werk) {
    this.def = def;
    this.nr = nr;
    this.werk = werk;
    this.form = FORM[def.form];
    this.istWand = def.art !== 'film';
    this.bild = def.bild ?? null; // was gerade auf Platz 6 liegt
    this.film = def.bild ? (FELDER.includes(def.bild) ? FELDER.indexOf(def.bild) : PLATZ) : 0;
    this.auf = 1;
    this.zer = 0;
    this.auftritt = 1;
    this.aufV = 0;
    const w = (v) => ({ value: v }),
      t = werk.texturen;
    this.stand = new Float32Array(MEHR * 3 * 4);
    const st = (this.standT = new DataTexture(this.stand, MEHR, 3, RGBAFormat, FloatType));
    st.minFilter = st.magFilter = NearestFilter; // je Buchstabe: Versatz + Stärke, Kippen + Größe, Mitte
    this.u = {
      uZeit: w(0),
      uAuge: w(new Vector3()),
      uLicht: w(new Vector3(...def.licht)),
      uFarbe: w(new Vector3(...def.farbe)),
      uBoden: w(new Vector3(...def.boden)),
      uL: w(new Vector3(...LICHT)),
      uKugel: w(new Vector4(0, 0, 1, 1)),
      uTafel: w(new Vector4(0, 0, 1, 1)),
      uHalb: w(new Vector2(5, 3)),
      uFeld: w(new Vector3(FELD.x, FELD.y, FELD.r)),
      uKlein: w(null),
      uKaus: w(werk.kaustik),
      uWand: w(this.istWand ? 0 : 1),
      uGlasig: w(0),
      uLack: w(def.lack ?? 0),
      uHellboden: w(def.hellboden ?? 0),
      uHell: w(def.filmhell ?? 1),
      uKugelDa: w(1),
      uDicke: w(0.4),
      uRaster: w(new Vector2(3, 2)),
      uFilm: w(def.reihum?.[0] ?? this.film),
      uFilm2: w(def.reihum?.[0] ?? this.film),
      uWechsel: w(1),
      uFilmM: w(new Vector2()),
      uSchleier: w(0),
      f6: w(null),
      uFinger: w(new Vector3()),
      uZug: w(0),
      uAuf: w(1),
      uSchatten: w(null),
      uSV: w(werk.schattenVP),
      uStand: w(st),
      ...werk.gemeinsam,
    };
    t.forEach((q, i) => {
      this.u['f' + i] = w(q);
    });
    this.szene = new Scene();
    this.kamera = new PerspectiveCamera(30, 1, 0.1, 80);
    this.wand = new Mesh(
      new PlaneGeometry(60, 60),
      new ShaderMaterial({ vertexShader: WAND.v, fragmentShader: WAND.f, uniforms: this.u }),
    );
    this.szene.add(this.wand);
    if (!this.istWand) {
      this.tafel = new Mesh(
        new PlaneGeometry(2, 2),
        new ShaderMaterial({ vertexShader: TAFEL.v, fragmentShader: TAFEL.f, uniforms: this.u, transparent: true }),
      );
      this.tafel.renderOrder = 1;
      this.szene.add(this.tafel);
    }
    this.mBuch = new ShaderMaterial({
      vertexShader: BUCHSTABEN.v,
      fragmentShader: BUCHSTABEN.f,
      uniforms: this.u,
      side: 2,
    });
    this.mSil = new ShaderMaterial({
      vertexShader: SILHOUETTE.v,
      fragmentShader: SILHOUETTE.f,
      uniforms: this.u,
      side: 2,
      depthTest: false,
    });
    for (const o of this.szene.children) o.frustumCulled = false;
  }
  /** Fenstergröße -> Anordnung. karte = Oberkante der Textkarte in Pixeln: Die Schrift bleibt immer darüber. Weltmaß: sichtbare Höhe quer 6.25, hoch 10 */
  lege(b, h, karte, sprache) {
    const s = b / h,
      hoch = (this.hoch = s < 0.9),
      d = this.def,
      H = (this.H = hoch ? 10 : Math.max(6.25, (10 / s) * 0.98)),
      B = (this.B = H * s),
      px = H / h,
      Y = (p) => H / 2 - p * px,
      zeilen = (d.zeilen[sprache] ?? d.zeilen.de)[hoch ? 1 : 0],
      n1 = zeilen.length,
      woerter = d.art === 'woerter',
      plakat = d.art === 'plakat';
    this.u.uHalb.value.set(B / 2, H / 2);
    this.u.uRaster.value.set(hoch ? 2 : 3, hoch ? 3 : 2);
    let oben = hoch ? 62 : this.istWand ? (plakat ? 34 : woerter ? 86 : 74) : 26,
      unten = karte - (hoch ? 14 : 22),
      breite,
      mx = 0,
      r;
    const opt = { dicke: woerter ? 0.22 : hoch ? 0.5 : 0.55, luecke: 0.07, rund: woerter ? 2 : 5 };
    if (this.istWand) {
      breite = B * (woerter ? 0.93 : hoch ? 0.95 : 0.965);
      r = hoch
        ? B * (woerter ? 0.19 : d.reihum ? 0.21 : plakat ? 0.25 : 0.145)
        : Math.min(H * (woerter ? 0.15 : plakat ? 0.205 : 0.135), B * 0.16);
    } else if (hoch) {
      const th = Math.min(H * 0.84, ((B * 16) / 9) * 1.02),
        tb = (th * 9) / 16;
      this.u.uTafel.value.set(0, H / 2 - th / 2 + 0.1, (tb / 2) * 1.02, (th / 2) * 1.02);
      breite = B * 0.94;
      r = B * 0.21 * (d.kleinHoch ?? 1);
      oben = Math.max(oben + (r / px) * 1.15, unten - h * 0.27);
    } else {
      const th = H,
        tb = (th * 9) / 16;
      this.u.uTafel.value.set(B * 0.5 - tb * 0.5 - B * 0.075, 0, tb / 2, th / 2);
      breite = B * (n1 === 1 ? 0.64 : 0.56);
      opt.links = true;
      mx = -B / 2 + breite / 2 + B * 0.02;
      if (d.lage[0] < 0) {
        breite *= 0.94;
        mx = -B / 2 + breite / 2 + B * 0.055;
      }
      r = H * 0.19;
    }
    if (d.art === 'liste') {
      breite = B * (hoch ? 0.9 : 0.8);
      opt.links = true;
      if (!hoch) mx = -B * 0.075;
    }
    if (hoch) r = Math.min(r, (unten - 62) * px * (this.istWand ? 0.23 : 0.27)); // wenig Platz: kleinerer Glaskörper
    opt.luecke = (((woerter ? 0.16 : 0.2) * 5) / breite) * (hoch ? 1.1 : 1);
    const spalt = (opt.luecke * breite) / 5,
      platz = Math.max((unten - oben) * px, 1);
    opt.gesamt = Math.max(platz - spalt * (n1 - 1), 0.5);
    opt.maxHoehe = opt.gesamt;
    this.u.uSchleier.value = hoch ? 1 : d.schleier ?? 0;
    const n = setze(this.werk.glyphen, zeilen, breite, opt),
      my = this.istWand
        ? Y((oben + unten) / 2)
        : hoch
          ? Y(unten) + n.hoehe / 2
          : n1 === 1
            ? Y((oben + unten) / 2)
            : Y(oben) - n.hoehe / 2;
    const schrift = { oben: my + n.hoehe / 2, unten: my - n.hoehe / 2 };
    this.heim =
      plakat && !d.reihum
        ? null
        : plakat
          ? { x: B * (hoch ? 0.2 : 0.3), y: my - (hoch ? 0 : H * 0.07) }
          : woerter
            ? null
            : this.istWand
              ? { x: B * (hoch ? 0.3 : 0.4), y: hoch ? schrift.oben - r * 0.55 : my - r * 0.25 }
              : hoch
                ? {
                    x: B * (d.heimHoch ?? 0.18),
                    y: Math.min(schrift.oben + r * (d.heimHoch ? 1.1 : 0.45), H / 2 - 62 * px - r),
                  }
                : { x: B * (d.heim?.[0] ?? 0.262), y: H * (d.heim?.[1] ?? -0.12) };
    this.heimCode = hoch ? { x: 0, y: H * 0.2 } : { x: -B * 0.17, y: Math.max(my, H * 0.16) };
    for (const nme of ['pf', 'pd']) {
      const a = n.geo.attributes[nme];
      for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) + mx, a.getY(i) + my);
    }
    for (const f of n.felder) {
      f.x += mx;
      f.y += my;
    }
    if (this.buch) {
      this.szene.remove(this.buch);
      this.buch.geometry.dispose();
    }
    this.buch = new Mesh(n.geo, this.mBuch);
    this.buch.frustumCulled = false;
    this.szene.add(this.buch);
    this.federn = new Federn(n.felder);
    this.dicke = n.dicke;
    this.u.uDicke.value = n.dicke;
    n.felder.forEach((f, i) => this.stand.set([f.x, f.y, 0, 0], (2 * MEHR + i) * 4));
    this.woerter = woerter ? this.wortliste(this.federn.f) : null;
    const k = this.koerper ?? new Koerper(r);
    k.r = r;
    k.heim = this.heim;
    if (!this.koerper) {
      if (this.heim) {
        k.x = this.heim.x;
        k.y = this.heim.y;
      } else {
        k.x = B * (hoch ? -0.07 : 0.17);
        k.y = H * (hoch ? 0.12 : 0.1);
        k.phase = Math.asin(Math.min(0.9, k.x / (B * 0.31)));
      }
      k.z = this.dicke + r;
    }
    this.koerper = k;
    this.schau(0, 0, 1);
  }
  wortliste(felder) {
    const m = new Map();
    for (const f of felder) {
      const w = m.get(f.wort) ?? { text: '', l: 1e9, r: -1e9, y: f.y, h: f.h, felder: [] };
      w.text += f.z;
      w.l = Math.min(w.l, f.x - f.b / 2);
      w.r = Math.max(w.r, f.x + f.b / 2);
      w.felder.push(f);
      m.set(f.wort, w);
    }
    return [...m.values()];
  }
  /** Das Wort, auf dem die Kugel gerade liegt. */
  wortUnter() {
    const k = this.koerper;
    let b = null,
      best = 1e9;
    for (const w of this.woerter) {
      const dx = Math.max(w.l - k.x, 0, k.x - w.r),
        dy = Math.max(Math.abs(k.y - w.y) - w.h / 2, 0),
        d = Math.hypot(dx, dy * 1.4);
      if (d < best) {
        best = d;
        b = w;
      }
    }
    return b;
  }
  schau(zx, zy, nah) {
    // Kamera schräg über der Wand, folgt leicht dem Zeiger
    const [gier, nick, roll] = this.def.lage,
      D = (this.H / 2 / TAN) * nah * 1.0,
      k = this.kamera,
      m = this.hoch ? 0.5 : this.istWand && this.def.art !== 'plakat' ? 0.8 : 1,
      a = gier * m + zx * 0.07,
      b = nick * m + zy * 0.06;
    k.aspect = this.B / this.H;
    k.position.set(Math.sin(a) * Math.cos(b) * D, Math.sin(b) * D, Math.cos(a) * Math.cos(b) * D);
    const r = roll * m;
    k.up.set(Math.sin(r), Math.cos(r), 0);
    k.lookAt(0, 0, 0);
    k.updateProjectionMatrix();
    k.updateMatrixWorld();
    this.u.uAuge.value.copy(k.position);
  }
  fuell(t, da) {
    // Zustand der Federn + Auf-/Abbau in die Textur, die der Vertex-Shader liest
    const { u, koerper: k, federn, stand: s } = this;
    u.uZeit.value = t;
    u.uKugel.value.set(k.x, k.y, k.z, k.r);
    {
      const a = u.uAuge.value,
        q = k.z / Math.max(a.z - k.z, 0.1);
      u.uFilmM.value.set(k.x + (k.x - a.x) * q, k.y + (k.y - a.y) * q);
    }
    u.uKugelDa.value = da * (this.form ? 0.72 : 1);
    const n = federn.f.length;
    federn.f.forEach((f, i) => {
      const e = weich((i / n) * 0.45, 0.55 + (i / n) * 0.45, this.auf),
        r = 1 - e,
        z = this.zer * this.zer,
        dx = f.x - k.x,
        dy = f.y - k.y,
        l = Math.hypot(dx, dy) || 1,
        w = (i * 2.399) % 6.28,
        o = i * 4,
        p = (MEHR + i) * 4;
      s[o] = r * Math.cos(w) * 3 + (dx / l) * z * 5;
      s[o + 1] = r * (Math.sin(w) * 3 - 3) + (dy / l) * z * 5;
      s[o + 2] = f.a[0] + r * r * 3.2 + z * 3.2;
      s[o + 3] = 0.6 + f.a[4] - r * 0.6;
      s[p] = f.a[1] + r * 2.2 * Math.sin(w) - (dy / l) * z * 1.5;
      s[p + 1] = f.a[2] + r * 2.6 * Math.cos(w) + (dx / l) * z * 1.5;
      s[p + 2] = f.a[3] + r * 1.4 * Math.sin(w * 2) + z * 0.8 * Math.sin(w);
      s[p + 3] = 1;
    });
    const glut = 1 - Math.exp(-Math.max(0, t - (this.zuletzt ?? t)) * 9);
    this.zuletzt = t;
    if (this.wort)
      federn.f.forEach((f, i) => {
        const o = (2 * MEHR + i) * 4 + 2;
        s[o] += ((f.wort === this.wort.felder[0].wort ? 1 : 0) - s[o]) * glut;
      });
    this.standT.needsUpdate = true;
    u.uAuf.value = weich(0.1, 0.85, this.auf);
  }
}
