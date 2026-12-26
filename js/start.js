// Ablauf der Seite: Zustand (von, nach, t), Bedienung, Bildaufbau. Prüfuhr: ?pruef -> window.__glas.bild(t)
import {
  WebGLRenderer,
  Vector2,
  Vector3,
  Vector4,
  Matrix3,
  Matrix4,
  Quaternion,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Scene,
  Camera,
  NoBlending,
  NormalBlending,
  Color,
  Raycaster,
  Plane,
} from '../lib/three.module.min.js';
import { RAEUME, TAFEL, FELDER, FELDZIEL, nummer, ortName, werkzeug } from './daten.js';
import { sprache, t as sag } from './sprache.js';
import { WERTE, richteEin } from './konsole.js';
import { codewand, schreibe } from './quelltext.js';
import { Bilder } from './bilder.js';
import { starteOhne } from './ohne.js';
import { kaustik } from './kaustik.js';
import { Raum } from './raum.js';
import { GLAS } from './glas.js';
import { Nach, Vollbild, flach, ziel, GLASZAHL } from './nach.js';

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  frage = new URLSearchParams(location.search),
  PRUEF = frage.has('pruef');
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  stufe = (a, b, x) => {
    x = klemm((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const leinwand = $('#welt');
let R;
try {
  if (!document.createElement('canvas').getContext('webgl2')) throw 0;
  R = new WebGLRenderer({ canvas: leinwand, antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (
    !R.capabilities.isWebGL2 ||
    (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float'))
  )
    throw 0;
} catch {
  R = null;
}
const ohneGl = () => {
  document.documentElement.classList.remove('gl');
  starteOhne();
};
if (R)
  los().catch((e) => {
    console.error(e);
    ohneGl();
  });
else starteOhne();

async function los() {
  const wurzel = document.documentElement;
  wurzel.classList.add('gl');
  if (ruhig) wurzel.classList.add('ruhig');
  history.scrollRestoration = 'manual';
  R.outputColorSpace = 'srgb-linear';
  R.toneMapping = 0;
  R.autoClear = false;
  R.debug.checkShaderErrors = frage.has('fehler');
  R.setClearColor(new Color(0, 0, 0), 1);
  const leichtgeraet = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const glyphen = await (await fetch('daten/glyphen.json')).json(),
    bilder = new Bilder(ruhig, leichtgeraet);
  await Promise.all([document.fonts.load('600 20px Mono'), document.fonts.load('700 22px Inter')]);
  await bilder.lade();
  const sk = new OrthographicCamera(-11, 11, 7, -7, -20, 20);
  sk.position.set(0, 0, 0);
  sk.updateMatrixWorld();
  sk.updateProjectionMatrix();
  const gemeinsam = {
    uCode: { value: 0 },
    uCodeT: { value: null },
    uDraht: { value: 0 },
    uBrech: { value: 1.186 },
    uSaum: { value: 1 },
  };
  R.info.autoReset = false;
  const werk = {
    gemeinsam,
    glyphen,
    kaustik: kaustik(),
    texturen: FELDER.map((n) => bilder.textur(n)),
    schattenVP: new Matrix4().multiplyMatrices(sk.projectionMatrix, sk.matrixWorldInverse),
  };
  const raeume = RAEUME.map((d, i) => new Raum(d, i, werk)),
    voll = new Vollbild(R),
    nach = new Nach(R, voll);
  // --- Bildspeicher ---
  let A,
    B,
    C,
    S = [],
    K = [],
    breite,
    hoehe,
    dpr,
    mass = 1;
  const silhouette = [ziel(352, 224), ziel(352, 224)],
    klein = [ziel(8, 14), ziel(8, 14)],
    schatten = [ziel(352, 224), ziel(352, 224)];
  const mWeich = flach(
    `
precision highp float;
varying vec2 v;
uniform sampler2D t;
uniform vec2 d;
void main() {
  float a = 0., b = 0., s = 0.;
  for (int i = -6; i <= 6; i++) {
    float f = float(i), w = exp(-f*f*.07);
    a += texture2D(t, v+d*f*1.7).r*w;
    b += texture2D(t, v+d*f*.7).g*w;
    s += w;
  }
  gl_FragColor = vec4(a/s, b/s, 0., 1.);
}
`,
    { t: { value: null }, d: { value: new Vector2() } },
  );
  const mSchieb = flach(
    `
precision highp float;
varying vec2 v;
uniform sampler2D t;
uniform vec2 d;
void main() {
  float a = 0.;
  for (int i = 0; i<8; i++) a += texture2D(t, v-d*(float(i)/7.)).r;
  gl_FragColor = vec4(min(a/5., 1.), texture2D(t, v).r, 0., 1.);
}
`,
    { t: { value: null }, d: { value: new Vector2((0.62 * 0.45) / 22, (-0.66 * 0.45) / 14) } },
  );
  const mKlein = flach(
    `
precision highp float;
varying vec2 v;
uniform sampler2D t;
void main() {
  vec3 c = vec3(0.);
  for (int i = 0; i<16; i++) {
    vec2 o = (vec2(mod(float(i), 4.), floor(float(i)/4.))-1.5)/4.;
    vec3 q = texture2D(t, v+o/vec2(8., 14.)).rgb;
    c += q*q;
  }
  gl_FragColor = vec4(c/16., 1.);
}
`,
    { t: { value: null } },
  );
  const gu = {
    uNeu: { value: null },
    uB: { value: null },
    uC: { value: null },
    uInv: { value: new Matrix4() },
    uVPB: { value: new Matrix4() },
    uDreh: { value: new Matrix3() },
    uMitte: { value: new Vector3() },
    uR: { value: 1 },
    uForm: { value: 0 },
    uRund: { value: 0 },
    uNaechst: { value: 0 },
    uDurch: { value: 0 },
    uEbene: { value: 0.4 },
    uFilmN: { value: 0 },
    uFilmH: { value: 1 },
    uFlug: { value: 0 },
    uLichtN: { value: new Vector3() },
    uKasten: { value: new Vector4(0, 0, 1, 1) },
    uBlase: {
      value: [
        [0.3, 0.2, 0.5, 0.045],
        [-0.42, 0.3, 0.1, 0.03],
        [0.1, -0.5, -0.3, 0.055],
        [-0.2, -0.28, 0.6, 0.022],
        [0.55, -0.16, -0.25, 0.036],
      ].map((b) => new Vector4(...b)),
    },
  };
  const mGlas = new Map(),
    glasMat = (r) => {
      if (!mGlas.has(r))
        mGlas.set(
          r,
          new ShaderMaterial({
            vertexShader: GLAS.v,
            fragmentShader: GLAS.f,
            uniforms: { ...r.u, ...gu },
            depthTest: false,
            depthWrite: false,
            transparent: true,
            blending: NormalBlending,
          }),
        );
      return mGlas.get(r);
    };
  function groesse() {
    breite = innerWidth;
    hoehe = $('#mass').offsetHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, leichtgeraet ? 1.75 : 2) * mass;
    R.setPixelRatio(dpr);
    R.setSize(breite, hoehe, false);
    const b = Math.round(breite * dpr),
      h = Math.round(hoehe * dpr);
    for (const z of [A, B, C]) z?.dispose();
    const o = { depthBuffer: true, samples: 4 };
    A = ziel(b, h, o);
    C = ziel(b, h, { depthBuffer: true, samples: leichtgeraet ? 0 : 4 });
    const q = Math.min(1024, Math.round(Math.max(b, h) * 0.7));
    B = ziel(q, q, { depthBuffer: true, samples: leichtgeraet ? 0 : 4 });
    nach.groesse(b, h);
    nach.u.gr.value.set(breite, hoehe);
  }
  const spalte = $$('main > section'),
    karten = spalte.map((s) => s.querySelector('[data-karte]'));
  function lege() {
    groesse();
    raeume.forEach((r, i) => r.lege(breite, hoehe, karten[i].offsetTop, sprache));
  }
  bilder.grund(voll);
  for (const r of raeume) if (r.bild) r.u.f6.value = bilder.textur(r.bild);
  lege();
  const waehlt = (r) => r.istWand && !r.def.reihum,
    raumZu = (feld) => nummer(FELDZIEL[feld]);
  for (const r of raeume) if (waehlt(r)) r.u.uFilm.value = r.u.uFilm2.value = feldNr(r);
  /** Wohin führt der Glaskörper dieses Raums? */
  const zumGezeigten = () => {
    const r = aktiv();
    if (r.woerter) return fliege(nummer(r.fund[1][0]));
    fliege(raumZu(r.u.uFilm.value));
  };
  // --- Zustand ---
  const Z = {
      von: 0,
      nach: 0,
      t: 0,
      p: 0,
      zp: 0,
      flug: null,
      zug: 0,
      stoss: 0,
      blitz: 0,
      zeit: 0,
      zx: 0,
      zy: 0,
      mx: 0,
      my: 0,
      kraft: 0,
      schild: '',
      weg: 0,
    },
    N = RAEUME.length - 1;
  const dock = $$('#dock a'),
    etikett = $('#etikett'),
    glaeser = () => $$('[data-glas]');
  let glasListe = glaeser();
  const seite = () => spalte[1].offsetTop - spalte[0].offsetTop || hoehe,
    strahl = new Raycaster(),
    ebene = new Plane(new Vector3(0, 0, 1), 0),
    P = new Vector3(),
    nd = new Vector2();
  raeume.forEach((r, i) => {
    r.auftritt = i ? 0 : 1;
  });
  raeume[0].auf = PRUEF || ruhig ? 1 : 0.2;
  let einlass = PRUEF || ruhig ? 1 : 0.2;
  function treff(x, y, r, z) {
    nd.set((x / breite) * 2 - 1, 1 - (y / hoehe) * 2);
    strahl.setFromCamera(nd, r.kamera);
    ebene.constant = -z;
    return strahl.ray.intersectPlane(ebene, P) ? { x: P.x, y: P.y } : null;
  }
  function aufBild(r) {
    const k = r.koerper;
    P.set(k.x, k.y, k.z).project(r.kamera);
    const x = ((P.x + 1) / 2) * breite,
      y = ((1 - P.y) / 2) * hoehe,
      d = r.kamera.position.distanceTo(new Vector3(k.x, k.y, k.z));
    return { x, y, r: ((k.r / Math.sqrt(d * d - k.r * k.r) / Math.tan(Math.PI / 12)) * hoehe) / 2 };
  }
  function fliege(ziel) {
    ziel = klemm(ziel, 0, N);
    if (Z.flug || (ziel === Z.von && Z.t < 0.02)) return;
    if (ruhig) {
      Z.von = Z.nach = ziel;
      Z.t = 0;
      Z.p = Z.zp = ziel;
      scrollTo({ top: ziel * seite(), behavior: 'instant' });
      raeume[ziel].auftritt = 1;
      wach();
      return;
    }
    if (Z.t > 0.5) Z.von = Z.nach;
    Z.flug = { ziel, t: 0 };
    Z.nach = ziel;
    Z.t = 0;
  }
  function feldNr(r) {
    if (r.woerter) {
      const w = r.wortUnter();
      r.fund = werkzeug(w.text);
      r.wort = w;
      const o = raeume[nummer(r.fund[1][0])];
      if (o.film === TAFEL) {
        r.bild = o.bild;
        r.u.f6.value = o.u.f6.value;
      }
      return o.film;
    }
    if (r.def.reihum) return r.def.reihum[Math.floor(Z.zeit / 5) % r.def.reihum.length];
    const k = r.koerper,
      u = r.u,
      c = u.uRaster.value.x,
      z = u.uRaster.value.y,
      g = Math.floor(klemm((k.x / u.uHalb.value.x / 2 + 0.5) * c, 0, c - 0.01)),
      h = Math.floor(klemm((0.5 - k.y / u.uHalb.value.y / 2) * z, 0, z - 0.01));
    return h * c + g;
  }
  // --- Bedienung: Kugel greifen, werfen, antippen ---
  let griff = null;
  const aktiv = () => raeume[Z.von];
  const fass = (x, y) => {
    if (Z.t > 0.04 || Z.flug) return null;
    const r = aktiv(),
      b = aufBild(r),
      d = Math.hypot(x - b.x, y - b.y);
    return d < b.r * 1.08 ? r : null;
  };
  const runter = (e) => {
    if (e.target.closest?.('a,button,input,label,aside') || e.button > 0) return;
    Z.mx = e.clientX;
    Z.my = e.clientY;
    const r = fass(e.clientX, e.clientY);
    griff = { r, x: e.clientX, y: e.clientY, weg: 0, zeit: performance.now(), id: e.pointerId };
    if (r) {
      const p = treff(e.clientX, e.clientY, r, r.koerper.z);
      griff.dx = r.koerper.x - p.x;
      griff.dy = r.koerper.y - p.y;
      r.koerper.hand = { x: r.koerper.x, y: r.koerper.y };
      wurzel.classList.add('greift');
      if (e.pointerType !== 'touch') e.preventDefault();
    }
    wach();
  };
  const zieh = (e) => {
    Z.mx = e.clientX;
    Z.my = e.clientY;
    Z.zx = (e.clientX / breite) * 2 - 1;
    Z.zy = 1 - (e.clientY / hoehe) * 2;
    Z.kraft = e.pointerType === 'touch' ? 0 : 1;
    if (griff && griff.id === e.pointerId) {
      griff.weg = Math.max(griff.weg, Math.hypot(e.clientX - griff.x, e.clientY - griff.y));
      if (griff.r) {
        const p = treff(e.clientX, e.clientY, griff.r, griff.r.koerper.z);
        if (p)
          griff.r.koerper.hand = {
            x: klemm(p.x + griff.dx, -griff.r.B * 0.5, griff.r.B * 0.5),
            y: klemm(p.y + griff.dy, -griff.r.H * 0.5, griff.r.H * 0.5),
          };
      }
    } else wurzel.classList.toggle('ueber', !!fass(e.clientX, e.clientY));
    wach();
  };
  const hoch = (e) => {
    if (!griff || griff.id !== e.pointerId) return;
    const g = griff;
    griff = null;
    wurzel.classList.remove('greift');
    if (g.r) g.r.koerper.hand = null;
    if (e.type === 'pointercancel' || g.weg > 9 || performance.now() - g.zeit > 450) return;
    if (g.r) {
      if (waehlt(g.r)) zumGezeigten();
      else {
        const k = g.r.koerper;
        k.vx += (Math.random() - 0.5) * 7;
        k.vy += 6;
        k.vz += 9;
        g.r.federn.stupse(k.x, k.y, 1);
      }
    } else if (!e.target.closest?.('.tafel,aside') && Z.t < 0.04) {
      const r = aktiv(),
        p = treff(e.clientX, e.clientY, r, r.dicke);
      if (p) r.federn.stupse(p.x, p.y, 1.2);
    }
    wach();
  };
  addEventListener('pointerdown', runter);
  addEventListener('pointermove', zieh);
  addEventListener('pointerup', hoch);
  addEventListener('pointercancel', hoch);
  addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (e.touches.length === 1 && !e.target.closest?.('a,button,input,label,aside') && fass(t.clientX, t.clientY))
        e.preventDefault();
    },
    { passive: false },
  );
  addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === '/' || e.target.closest?.('input,pre')) return;
    const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d) {
      e.preventDefault();
      return fliege((Z.flug?.ziel ?? Math.round(Z.p)) + d);
    }
    if (e.key === 'Home') {
      e.preventDefault();
      return fliege(0);
    }
    if (e.key === 'End') {
      e.preventDefault();
      return fliege(N);
    }
    if (e.key.length === 1) {
      const r = aktiv();
      r.federn.f
        .filter((f) => f.z.toLowerCase() === e.key.toLowerCase())
        .forEach((f) => r.federn.stupse(f.x - 0.15, f.y + 0.1, 1.5));
      wach();
    }
  }); // Tippt man einen Buchstaben der Wand, springt er
  addEventListener('click', (e) => {
    const a = e.target.closest?.('[data-raum]');
    if (a) {
      e.preventDefault();
      fliege(nummer(a.dataset.raum));
    }
  });
  etikett.addEventListener('click', () => {
    if (WERTE.code) return;
    zumGezeigten();
  });
  let bt;
  addEventListener('resize', () => {
    if (leichtgeraet && innerWidth === breite) return;
    clearTimeout(bt);
    bt = setTimeout(() => {
      lege();
      wach();
    }, 80);
  });
  addEventListener('scroll', () => wach(), { passive: true });
  addEventListener('spiel', () => {
    bilder.alle.get('archiv').veraltet = true;
    wach();
  });
  addEventListener('sprache', () => {
    lege();
    Z.schild = '';
    wach();
  });
  // --- Werkbank: Code-Ansicht, Regler, Konsole ---
  const zahl = (x) => Math.round(x).toLocaleString(sprache === 'en' ? 'en-US' : 'de-DE'),
    messung = () => [
      werte.fps
        ? sag(`Bilder pro Sekunde  ${zahl(werte.fps)}`, `frames per second   ${zahl(werte.fps)}`)
        : sag('Bilder pro Sekunde  misst noch', 'frames per second   still measuring'),
      sag(`Zeichenaufrufe      ${zahl(werte.aufrufe)}`, `draw calls          ${zahl(werte.aufrufe)}`),
      sag(`Dreiecke            ${zahl(werte.dreiecke)}`, `triangles           ${zahl(werte.dreiecke)}`),
      sag(
        `Auflösung           ${leinwand.width} × ${leinwand.height}`,
        `resolution          ${leinwand.width} × ${leinwand.height}`,
      ),
    ];
  const quelltext = $('#quelltext'),
    offen = [quelltext, $('#regler'), $('#konsole')];
  let code = null,
    codeRaum = -1;
  /** Offene Tafeln rechts decken die Kugel zu. Dann rollt sie nach links, damit man sie greifen kann. */
  function platz() {
    const an = WERTE.code || (breite >= 700 && (!$('#konsole').hidden || !$('#regler').hidden));
    raeume.forEach((r) => {
      const heim = an ? r.heimCode : r.heim;
      if (r.koerper.heim === heim) return;
      r.koerper.heim = heim;
      r.koerper.frei = 3;
    });
  }
  async function codeAuf() {
    wurzel.classList.toggle('code', WERTE.code);
    quelltext.hidden = !WERTE.code;
    platz();
    if (!WERTE.code) {
      gemeinsam.uCode.value = 0;
      codeRaum = -1;
      Z.schild = '';
      return;
    }
    const i = Z.flug?.ziel ?? Z.von;
    if (codeRaum === i) return;
    codeRaum = i;
    const q = RAEUME[i].quelle;
    schreibe(quelltext, q);
    const neu = await codewand(q, breite, hoehe, dpr);
    if (codeRaum !== i) return neu.t.dispose();
    code?.t.dispose();
    code = neu;
    gemeinsam.uCodeT.value = code.t;
    gemeinsam.uCode.value = 1;
    wach();
  }
  const werkbank = richteEin({ fliege, wecke: wach, messung, wechsel: codeAuf, platz });
  // --- Ein Schritt ---
  function schritt(dt) {
    gemeinsam.uBrech.value = WERTE.brechung;
    gemeinsam.uSaum.value = WERTE.saum;
    if (gemeinsam.uDraht.value !== +WERTE.draht) {
      gemeinsam.uDraht.value = +WERTE.draht;
      for (const r of raeume) {
        r.mBuch.wireframe = WERTE.draht;
      }
    }
    Z.zeit += dt;
    const t = Z.zeit;
    if (Z.flug) {
      const f = Z.flug;
      f.t += dt / 1.75;
      Z.t = klemm(f.t);
      if (f.t > 0.5 && !f.gesprungen) {
        f.gesprungen = true;
        Z.p = Z.zp = f.ziel;
        if (!PRUEF) scrollTo({ top: f.ziel * seite(), behavior: 'instant' });
      }
      if (f.t >= 1) {
        Z.von = Z.nach = f.ziel;
        Z.t = 0;
        Z.flug = null;
        ankunft();
      }
    } else if (!ruhig) {
      if (!PRUEF) Z.zp = klemm(scrollY / seite(), 0, N);
      const alt = Z.p;
      Z.p += (Z.zp - Z.p) * (1 - Math.exp(-dt * 9));
      if (Math.abs(Z.zp - Z.p) < 0.0015) Z.p = Z.zp;
      Z.zug += (((Z.p - alt) / Math.max(dt, 0.001)) * 0.1 - Z.zug) * (1 - Math.exp(-dt * 14));
      const v = Math.min(Math.floor(Z.p + 1e-6), N);
      if (v !== Z.von) {
        const vorher = Z.von;
        Z.von = v;
        if (v > vorher) ankunft();
        else raeume[v].auftritt = 1;
      }
      Z.nach = Math.min(v + 1, N);
      Z.t = klemm(Z.p - v);
      if (Z.t < 0.0005) Z.t = 0;
    } else {
      const v = Math.round(scrollY / seite());
      if (v !== Z.von) {
        Z.von = Z.nach = v;
        Z.p = Z.zp = v;
        raeume[v].auftritt = 1;
      }
    }
    if (Z.flug) Z.zug *= Math.exp(-dt * 6);
    einlass = Math.min(1, einlass + dt / 1.25);
    if (einlass < 1 || raeume[0].auf < 1) raeume[0].auf = einlass;
    const tf = Z.t,
      r = raeume[Z.von],
      n = raeume[Z.nach];
    Z.stoss = Math.pow(Math.sin(Math.PI * klemm(tf * 1.05)), 1.5) * 0.42;
    Z.blitz = Math.pow(Math.max(0, 1 - Math.abs(tf - 0.52) / 0.2), 2) * 0.03;
    for (const q of new Set([r, n])) {
      const w = { hx: q.B / 2, hy: q.H / 2, oben: q.dicke, kugel: q.form === 0, treiben: !ruhig, g: WERTE.schwerkraft };
      const st = Math.max(1, Math.round(dt / 0.008));
      for (let i = 0; i < st; i++) {
        q.koerper.schritt(dt / st, t, w);
        q.federn.schritt(dt / st, q.koerper, q === r ? q.auftritt : 0, WERTE.schwerkraft, ruhig ? 0 : t);
      }
      if (q === r) {
        q.zer = stufe(0.12, 0.62, tf);
        q.auf = q.nr || einlass >= 1 ? 1 : einlass;
        if (q.auftritt < 1) {
          q.aufV += (60 * (1 - q.auftritt) - 9 * q.aufV) * dt;
          q.auftritt = Math.min(1.12, q.auftritt + q.aufV * dt);
          if (q.auftritt > 0.995 && Math.abs(q.aufV) < 0.05) q.auftritt = 1;
        }
      } else {
        q.zer = 0;
        q.auf = stufe(0.26, 0.97, tf);
      }
      q.u.uZug.value = klemm(Math.abs(Z.zug), 0, 1) * (tf > 0 || Z.flug ? 1 : 1);
    }
    for (const q of [r, n])
      if (waehlt(q) || q.def.reihum) {
        const vorher = q.fund,
          nr = feldNr(q),
          u = q.u;
        if (q.fund !== vorher && q === r)
          for (const f of q.wort.felder) {
            f.v[0] += 5;
            f.v[4] += 7;
          }
        if (u.uFilm.value !== nr && u.uWechsel.value >= 1) {
          u.uFilm2.value = u.uFilm.value;
          u.uFilm.value = nr;
          u.uWechsel.value = 0;
        }
        u.uWechsel.value = Math.min(1, u.uWechsel.value + dt / 0.32);
      }
    const f = r.u.uFinger.value,
      p = treff(Z.mx, Z.my, r, r.dicke);
    if (p) {
      f.x += (p.x - f.x) * (1 - Math.exp(-dt * 12));
      f.y += (p.y - f.y) * (1 - Math.exp(-dt * 12));
    }
    f.z += ((Z.kraft && !griff?.r ? 1 : 0) - f.z) * (1 - Math.exp(-dt * 6));
    Z.kx = (Z.kx ?? 0) + (Z.zx - (Z.kx ?? 0)) * (1 - Math.exp(-dt * 3.5));
    Z.ky = (Z.ky ?? 0) + (Z.zy - (Z.ky ?? 0)) * (1 - Math.exp(-dt * 3.5));
  }
  function ankunft() {
    const r = raeume[Z.von];
    r.auftritt = 0;
    r.aufV = 0;
    r.auf = 1;
    const k = r.koerper;
    if (r.heim) {
      k.x = r.heim.x;
      k.y = r.heim.y;
    }
    k.vx = k.vy = 0;
    k.frei = 0;
    platz();
    if (k.heim === r.heimCode) Object.assign(k, r.heimCode); // offene Tafel: gleich daneben ankommen
    if (WERTE.code) codeAuf();
    r.federn.stupse(k.x, k.y, 0.5);
  }
  // --- Ein Bild ---
  const V = new Vector3(),
    W = new Vector3(),
    Q = new Quaternion(),
    M4 = new Matrix4(),
    VP = new Matrix4();
  function kleinbild(r, i) {
    const nr = r.u.uFilm.value;
    mKlein.uniforms.t.value = nr === TAFEL ? r.u.f6.value : werk.texturen[nr];
    voll.mal(mKlein, klein[i]);
    r.u.uKlein.value = klein[i].texture;
  }
  function schattenbild(r, i) {
    r.buch.material = r.mSil;
    const s = silhouette[0];
    r.wand.visible = false;
    if (r.tafel) r.tafel.visible = false;
    const a = r.u.uSchatten.value;
    r.u.uSchatten.value = null;
    R.setRenderTarget(s);
    R.setClearColor(0, 1);
    R.clear();
    R.render(r.szene, sk);
    r.buch.material = r.mBuch;
    r.wand.visible = true;
    if (r.tafel) r.tafel.visible = true;
    mSchieb.uniforms.t.value = s.texture;
    voll.mal(mSchieb, silhouette[1]);
    mWeich.uniforms.t.value = silhouette[1].texture;
    mWeich.uniforms.d.value.set(1 / 352, 0);
    voll.mal(mWeich, s);
    mWeich.uniforms.t.value = s.texture;
    mWeich.uniforms.d.value.set(0, 1 / 224);
    voll.mal(mWeich, schatten[i]);
    r.u.uSchatten.value = schatten[i].texture;
  }
  function szene(r, z, glasig, kamera = r.kamera) {
    r.u.uGlasig.value = glasig;
    R.setRenderTarget(z);
    R.clear();
    R.render(r.szene, kamera);
  }
  function male() {
    const r = raeume[Z.von],
      n = raeume[Z.nach],
      tf = Z.t,
      fl = tf > 0 && n !== r;
    R.info.reset();
    r.schau(Z.kx, Z.ky, 1 + (1 - stufe(0, 1, einlass)) * 0.25 - 0.1 * stufe(0, 0.6, tf));
    r.fuell(Z.zeit, r.auftritt * (1 - stufe(0.05, 0.4, tf)));
    kleinbild(r, 0);
    schattenbild(r, 0);
    // Körper: Ruhelage -> vor die Kamera
    const k = r.koerper,
      kam = r.kamera,
      s = Math.pow(stufe(0, 0.6, tf), 1.15),
      R0 = k.r * Math.max(r.auftritt, 0.001);
    W.set(k.x, k.y, k.z).sub(kam.position);
    const d0 = W.length();
    kam.getWorldDirection(V);
    W.normalize()
      .lerp(V, stufe(0, 0.8, s))
      .normalize();
    const ent = d0 * Math.pow((k.r * 1.045) / d0, s);
    W.multiplyScalar(ent).add(kam.position);
    if (einlass < 1 && Z.von === 0) W.addScaledVector(V, -d0 * 0.55 * (1 - stufe(0.2, 0.95, einlass)));
    // Fenster der Glas-Fassung um den Körper
    V.copy(W).project(kam);
    const dist = W.distanceTo(kam.position),
      rp = (R0 / Math.sqrt(Math.max(dist * dist - R0 * R0, 1e-4)) / Math.tan(Math.PI / 12) / 2) * hoehe,
      cx = ((V.x + 1) / 2) * breite,
      cy = ((1 - V.y) / 2) * hoehe,
      fe = Math.min(rp * 2.5, Math.max(breite, hoehe) * 0.75);
    const zeigGlas = r.auftritt > 0.01 && tf < 0.999;
    if (zeigGlas && tf < 0.42) {
      kam.setViewOffset(breite, hoehe, cx - fe, cy - fe, 2 * fe, 2 * fe);
      kam.updateProjectionMatrix();
      gu.uVPB.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse);
      szene(r, B, 1);
      kam.clearViewOffset();
      kam.updateProjectionMatrix();
    }
    if (tf < 0.72 || !fl) szene(r, A, 0);
    else {
      R.setRenderTarget(A);
      R.clear();
    }
    if (fl) {
      n.schau(Z.kx, Z.ky, 1 - 0.3 * (1 - stufe(0.35, 1, tf)));
      n.fuell(Z.zeit, 0);
      kleinbild(n, 1);
      schattenbild(n, 1);
      szene(n, C, 0);
    }
    if (zeigGlas) {
      gu.uB.value = B.texture;
      gu.uC.value = C.texture;
      VP.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse);
      gu.uInv.value.copy(VP).invert();
      gu.uMitte.value.copy(W);
      gu.uR.value = R0;
      gu.uForm.value = r.form;
      gu.uRund.value = r.form ? stufe(0.02, 0.3, tf) : 0;
      gu.uDreh.value.setFromMatrix4(M4.makeRotationFromQuaternion(k.q));
      gu.uNaechst.value = stufe(0.06, 0.3, tf);
      gu.uDurch.value = stufe(0.36, 0.95, tf);
      gu.uFlug.value = stufe(0.12, 0.92, tf);
      gu.uFilmN.value = n.u.uFilm.value;
      gu.uNeu.value = n.u.f6.value;
      gu.uFilmH.value = n.u.uHell.value;
      gu.uLichtN.value.copy(n.u.uLicht.value);
      gu.uEbene.value = r.dicke * 0.8;
      const g = 1.33,
        ax = cx / breite,
        ay = 1 - cy / hoehe,
        bx = (rp * g) / breite,
        by = (rp * g) / hoehe;
      if (tf > 0.3) gu.uKasten.value.set(0, 0, 1, 1);
      else gu.uKasten.value.set(klemm(ax - bx), klemm(ay - by), klemm(ax + bx), klemm(ay + by));
      voll.mal(glasMat(r), A);
    }
    const u = nach.u;
    u.licht.value = r.u.uLicht.value;
    u.stoss.value = Z.stoss + k.stoss * 0.1;
    u.zug.value = Z.zug * (tf > 0 ? 1.4 : 1);
    u.zeit.value = Z.zeit % 100;
    u.m.value.set(cx / breite, 1 - cy / hoehe);
    if (tf > 0.3) u.m.value.set(0.5, 0.5);
    u.blitz.value = Z.blitz;
    u.leucht.value = 0.42;
    oberflaeche();
    nach.mal(A, null);
    werte.aufrufe = R.info.render.calls;
    werte.dreiecke = R.info.render.triangles;
  }
  // --- Bedienelemente: DOM liefert Lage und Text, der Shader das Glas ---
  let dockWahl = -1,
    dockNr = 0,
    wahlX = 0,
    wahlB = 0;
  function oberflaeche() {
    const tf = Z.t,
      k = nach.u.k.value,
      e = nach.u.e.value;
    let j = 0;
    const panel = offen.some((o) => !o.hidden),
      hoch = breite / hoehe < 0.9,
      weg =
        panel &&
        (hoch ||
          (['liste', 'woerter'].includes(RAEUME[tf > 0.5 ? Z.nach : Z.von].art) && !quelltext.hidden) ||
          RAEUME[Z.von].art === 'liste')
          ? 1
          : 0;
    Z.weg += (weg - Z.weg) * (PRUEF ? 1 : 0.25);
    if (Math.abs(weg - Z.weg) < 0.01) Z.weg = weg;
    spalte.forEach((s, i) => {
      const inh = s.firstElementChild,
        o = i === Z.von ? 1 - stufe(0.02, 0.2, tf) : i === Z.nach && tf > 0 ? stufe(0.82, 1, tf) : 0,
        oo = o * (1 - Z.weg);
      if (s._o !== oo) {
        s._o = oo;
        inh.style.opacity = oo;
        inh.style.visibility = oo > 0.01 ? 'visible' : 'hidden';
        inh.style.transform = `translate3d(0,${((1 - oo) * 34).toFixed(1)}px,0)`;
      }
    });
    const ziel = tf > 0.5 ? Z.nach : Z.von;
    if (ziel !== dockWahl) {
      dockWahl = ziel;
      const d = RAEUME[ziel],
        wo = d.name ? 'projekte' : d.id;
      dockNr = dock.findIndex((a) => a.dataset.raum === wo);
      dock.forEach((a, i) => {
        if (i === dockNr) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      wurzel.style.setProperty(
        '--licht',
        `rgb(${RAEUME[ziel].licht.map((c) => Math.round(Math.pow(c, 1 / 2.2) * 255)).join(' ')})`,
      );
    }
    const rj = raeume[Z.von],
      da = (code && gemeinsam.uCode.value > 0.5) || waehlt(rj);
    if (da && tf < 0.1 && einlass >= 1 && !(hoch && (!offen[2].hidden || RAEUME[Z.von].art === 'liste'))) {
      const b = aufBild(rj);
      let text = Z.schild;
      if (gemeinsam.uCode.value > 0.5) {
        const m = rj.u.uFilmM.value;
        text = `${code.name}|${sag('Zeile', 'line')} ${code.zeile(m.x / rj.B + 0.5, 0.5 - m.y / rj.H)}`;
      } else if (rj.woerter) text = `${rj.fund[0]}|${rj.fund[1].map((o) => ortName(o, sprache)).join(', ')}`;
      else if (rj.u.uWechsel.value > 0.55 || !text)
        text = `${ortName(RAEUME[raumZu(rj.u.uFilm.value)].id, sprache)}|${sag('antippen und rein', 'tap to enter')}`; // erst wechseln, wenn das neue Bild im Glas steht
      if (text !== Z.schild) {
        Z.schild = text;
        const [x, y] = text.split('|');
        etikett.children[0].textContent = x;
        etikett.children[1].textContent = y;
      }
      const eb = etikett.offsetWidth,
        x = klemm(b.x + b.r * 0.5, 12, (quelltext.hidden || hoch ? breite : quelltext.offsetLeft) - eb - 12),
        y = klemm(
          b.y + b.r * 0.72,
          70,
          Math.max(80, (hoch && panel ? offen.find((o) => !o.hidden).offsetTop : karten[Z.von].offsetTop) - 54),
        );
      etikett.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      etikett.style.opacity = 1 - tf * 10;
      etikett.style.visibility = 'visible';
    } else if (etikett.style.visibility !== 'hidden') {
      etikett.style.visibility = 'hidden';
    }
    for (const el of glasListe) {
      if (j >= GLASZAHL) break;
      const st =
        el === etikett
          ? etikett.style.visibility === 'hidden'
            ? 0
            : +etikett.style.opacity
          : el.closest('.inhalt')
            ? el.closest('section')._o
            : 1;
      if (!(st > 0.01)) continue;
      let q = el.getBoundingClientRect();
      if (!q.width) continue;
      const [rund, milch, dunkel] = el.dataset.glas.split(' ').map(Number);
      k[j].set(q.left + q.width / 2, q.top + q.height / 2, q.width / 2, q.height / 2);
      e[j].set(rund, st, dunkel, milch);
      j++;
    }
    const a = dock[dockNr]?.getBoundingClientRect();
    if (a && j < GLASZAHL) {
      if (!wahlB) {
        wahlX = a.left + a.width / 2;
        wahlB = a.width / 2;
      }
      const g = PRUEF && Z.t === 0 && Z.fest ? 1 : 0.2;
      wahlX += (a.left + a.width / 2 - wahlX) * g;
      wahlB += (a.width / 2 - wahlB) * g;
      k[j].set(wahlX, a.top + a.height / 2, wahlB, a.height / 2);
      e[j].set(99, 1, -0.96, 0.1);
      j++;
    }
    for (; j < GLASZAHL; j++) e[j].y = 0;
  }
  /** Namen der Bilder, die gerade zu sehen sind. */
  function sichtbar() {
    const m = new Set(),
      f = (r) => {
        const name = (nr) => (nr === TAFEL ? r.bild : FELDER[nr]);
        m.add(name(r.u.uFilm.value));
        if (r.u.uWechsel.value < 1) m.add(name(r.u.uFilm2.value));
      };
    f(raeume[Z.von]);
    if (Z.t > 0) f(raeume[Z.nach]);
    return m;
  }
  /** Die übrigen Felder der Wand laufen langsamer mit. */
  const nebenher = () =>
    raeume[Z.von].istWand && !raeume[Z.von].def.reihum ? FELDER.filter((n) => n !== 'ritter') : [];
  // --- Schleife ---
  let letzte = 0,
    laeuft = false,
    proben = [],
    rest = 0;
  const werte = { fps: 0, ms: 0 };
  let pannen = 0;
  /** Ein Fehler kostet ein Bild, nicht die ganze Seite. Hört er nicht auf, bleibt die Fassung ohne WebGL. */
  function schleife(jetzt) {
    try {
      takt(jetzt);
      pannen = 0;
    } catch (e) {
      if (!pannen++) console.error(e);
      if (pannen < 30) requestAnimationFrame(schleife);
      else ohneGl();
    }
  }
  function takt(jetzt) {
    const ms = jetzt - letzte;
    letzte = jetzt;
    const dt = klemm(ms / 1000, 0.001, 0.05);
    if (ruhig) {
      for (let i = 0; i < 2; i++) schritt(dt / 2);
      bilder.brauche(sichtbar(), nebenher(), Z.zeit, voll);
      male();
      if (rest-- > 0) requestAnimationFrame(schleife);
      else laeuft = false;
      return;
    }
    schritt(dt);
    bilder.brauche(sichtbar(), nebenher(), Z.zeit, voll);
    male();
    proben.push(ms);
    if (proben.length >= 50) {
      const s = [...proben].sort((a, b) => a - b),
        m = s[25];
      werte.ms = m;
      werte.fps = 1000 / (proben.reduce((a, b) => a + b, 0) / proben.length);
      werte.schlecht = s[47];
      proben = [];
      $('#werte').textContent = [
        `${zahl(werte.fps)} fps`,
        `${zahl(werte.aufrufe)} ${sag('Aufrufe', 'calls')}`,
        `${zahl(werte.dreiecke)} ${sag('Dreiecke', 'triangles')}`,
      ].join(breite < 700 ? '\n' : '  ');
      if (m > 19.5 && mass > 0.5 && !frage.has('fest')) {
        mass = Math.max(0.5, mass * 0.84);
        groesse();
      }
      werte.mass = mass;
    }
    requestAnimationFrame(schleife);
  }
  function wach() {
    if (PRUEF) return;
    if (ruhig) {
      rest = 240;
    }
    if (!laeuft) {
      laeuft = true;
      letzte = performance.now();
      requestAnimationFrame(schleife);
    }
  }
  window.__glas = {
    werkbank,
    WERTE,
    codeAuf,
    sag,
    Z,
    raeume,
    werte,
    fliege,
    setze: (p) => {
      Z.p = Z.zp = p;
      Z.von = Math.min(Math.floor(p), N);
      Z.nach = Math.min(Z.von + 1, N);
      Z.t = p - Z.von;
      Z.flug = null;
      raeume.forEach((r, i) => {
        r.auftritt = i <= p ? 1 : 0;
      });
    },
    zeiger: (x, y) => {
      Z.mx = x;
      Z.my = y;
      Z.zx = (x / breite) * 2 - 1;
      Z.zy = 1 - (y / hoehe) * 2;
      Z.kraft = 1;
    },
    ort: () => aufBild(raeume[Z.von]),
    intro: () => {
      einlass = 0.2;
    },
    async bild(dt = 1 / 30, n = 1) {
      Z.fest = n > 20;
      for (let i = 0; i < n; i++) schritt(dt);
      await bilder.springe(sichtbar(), nebenher(), Z.zeit + (Z.versatz ?? 0), voll);
      male();
      R.getContext().finish();
    },
  };
  /** Übersetzt alle Shader, bevor das erste Bild läuft. Sonst steht der Einflug auf manchen Rechnern sekundenlang. */
  async function waermeVor() {
    const [a, b] = raeume,
      stiller = [a.buch, b.buch].map((netz) => netz.material);
    R.setRenderTarget(A);
    const fertig = [R.compileAsync(a.szene, a.kamera), R.compileAsync(b.szene, b.kamera)];
    a.buch.material = a.mSil;
    fertig.push(R.compileAsync(a.szene, a.kamera));
    [a.buch.material] = stiller;
    for (const m of [bilder.schau.stoff, glasMat(a), mWeich, mSchieb, mKlein, nach.mRunter, nach.mHoch]) {
      voll.m.material = m;
      fertig.push(R.compileAsync(voll.s, voll.k));
    }
    R.setRenderTarget(null);
    voll.m.material = nach.mEnde;
    fertig.push(R.compileAsync(voll.s, voll.k));
    await Promise.all(fertig);
    const stand = { ...Z };
    Object.assign(Z, { von: 0, nach: 1, t: 0.5 }); // einmal mitten im Flug malen: lädt Texturen und Netze hoch
    male();
    Object.assign(Z, stand);
  }
  await document.fonts.ready;
  if (location.hash) {
    const i = nummer(location.hash.slice(1));
    if (i > 0) {
      window.__glas.setze(i);
      scrollTo({ top: i * seite(), behavior: 'instant' });
    }
  }
  leinwand.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ohneGl();
  });
  await waermeVor();
  wurzel.classList.add('da');
  if (PRUEF) {
    await window.__glas.bild(1 / 60, 30);
    window.__bereit = true;
  } else wach();
}
