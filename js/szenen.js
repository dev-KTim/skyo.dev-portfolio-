// Gezeichnete Bilder der Räume, auf 720 x 1280. Echt sind: Quelltext, strukturierte Daten und Git-Verlauf dieser Seite, öffentlicher C#-Code.
// Der Leitstand ist ein Ablaufschema und als Beispiel beschriftet. Jede Szene: lade() einmal, mal(x, zeit) je Bild, ruhe = Zeitpunkt für reduzierte Bewegung.
import { stelle, faerbe } from './quelltext.js';
import { t as sag } from './sprache.js';
import { spiel } from './zahlenraten.js';
export const B = 720,
  H = 1280;
const FREI = 88, // oben frei: Dort liegt die Leiste der Seite
  TAU = Math.PI * 2;
/** Hochformat: Titel und Karte liegen unten auf der Tafel, das Leitstand-Schema rückt nach oben zusammen. */
export const HOCH = matchMedia('(max-aspect-ratio: 9/10)');
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  stufe = (a, b, x) => {
    x = klemm((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };

// --- Zeichenhilfen ---
function grund(x, oben, unten) {
  const v = x.createLinearGradient(0, 0, B * 0.5, H);
  v.addColorStop(0, oben);
  v.addColorStop(1, unten);
  x.globalAlpha = 1;
  x.fillStyle = v;
  x.fillRect(0, 0, B, H);
  x.textBaseline = 'middle';
  x.textAlign = 'left';
}
function text(x, s, px, py, groesse, farbe, { dick = 700, art = 'Inter', mitte = false } = {}) {
  x.font = `${dick} ${groesse}px ${art}`;
  x.fillStyle = farbe;
  x.textAlign = mitte ? 'center' : 'left';
  x.fillText(s, px, py);
  x.textAlign = 'left';
}
function kasten(x, l, o, b, h, r, farbe, rand) {
  x.beginPath();
  x.roundRect(l, o, b, h, r);
  if (farbe) {
    x.fillStyle = farbe;
    x.fill();
  }
  if (rand) {
    x.strokeStyle = rand;
    x.stroke();
  }
}
function punkt(x, px, py, r, farbe) {
  x.fillStyle = farbe;
  x.beginPath();
  x.arc(px, py, r, 0, TAU);
  x.fill();
}
function kopf(x, titel, y, farbe = '#ff6a3d', schrift = '#efe6de', flaeche = '#ffffff14') {
  x.fillStyle = flaeche;
  x.fillRect(0, y, B, 78);
  punkt(x, 44, y + 39, 9, farbe);
  text(x, titel, 70, y + 40, 24, schrift, { dick: 600, art: 'Mono' });
}
function code(x, zeilen, y, px, hoehe, farben) {
  const lang = Math.floor((B - 60) / px / 0.6);
  x.font = `500 ${px}px Mono`;
  for (const [n, l] of zeilen) {
    if (y > hoehe) break;
    let xx = 34,
      rest = lang - 4;
    x.fillStyle = farben?.nummer ?? '#6f5648';
    x.fillText(String(n).padStart(3), xx, y);
    xx += px * 2.5;
    for (const [w, f] of faerbe(l)) {
      if (rest <= 0) break;
      const s = w.slice(0, rest);
      rest -= s.length;
      x.fillStyle = farben?.[f] ?? f;
      x.fillText(s, xx, y);
      xx += s.length * px * 0.6;
    }
    y += px * 1.55;
  }
  return y;
}
const blatt = (h) => {
  const c = document.createElement('canvas');
  c.width = B;
  c.height = h;
  const x = c.getContext('2d');
  x.textBaseline = 'middle';
  return [c, x];
};

// --- Quelltext dieser Seite, läuft durch ---
const BLAU = {
  nummer: '#6f93ff',
  '#8d8378': '#8fb2ff',
  '#ffc27a': '#ffd84a',
  '#ff9a5c': '#ffb27a',
  '#ff6a3d': '#ffd84a',
  '#ffe3cf': '#ffffff',
  '#d8d0c8': '#dbe6ff',
};
const quelltext = {
  ruhe: 0,
  async lade() {
    const { zeilen } = await stelle({ datei: 'js/glas.js', ab: '// Lichtbrechung' }, 112);
    this.zh = 26 * 1.55;
    this.h = Math.round(zeilen.length * this.zh);
    const [c, x] = blatt(this.h);
    code(x, zeilen, this.zh / 2, 26, this.h, BLAU);
    this.c = c;
  },
  mal(x, t) {
    grund(x, '#1a49ff', '#0a1c8c');
    const weg = (t * 46) % this.h,
      y = 520 + Math.sin(t * 0.8) * 190,
      zeile = Math.round((y + weg) / this.zh) * this.zh - weg; // Balken rastet auf der Zeile ein
    x.fillStyle = '#ff5a26';
    x.fillRect(0, zeile - this.zh, B, this.zh);
    for (let o = -weg; o < H; o += this.h) x.drawImage(this.c, 0, o);
  },
};

// --- Strukturierte Daten dieser Seite ---
const jetzt = {
  still: true,
  mal(x) {
    grund(x, '#1c1714', '#0c0a0a');
    kopf(x, 'application/ld+json', FREI);
    const z = document.querySelector('#person').textContent.trim().split('\n');
    code(
      x,
      z.map((l, i) => [i + 1, l]),
      FREI + 114,
      17.9,
      H,
    );
  },
};

// --- AegisCrypt: Fenster und öffentlicher Code ---
const aegis = {
  still: true,
  async lade() {
    this.bild = new Image();
    this.bild.src = 'filme/aegis.png';
    await this.bild.decode();
    this.code = await stelle({ datei: 'daten/aegis.cs.txt', ab: 'private void EncryptFile' }, 40);
  },
  mal(x) {
    grund(x, '#1c1714', '#0c0a0a');
    const h = (B * this.bild.height) / this.bild.width;
    x.drawImage(this.bild, 0, FREI, B, h);
    kopf(x, 'MainWindow.xaml.cs', FREI + h);
    code(
      x,
      this.code.zeilen.map(([n, l]) => [n, l.replace(/^ {8}/, '')]),
      FREI + h + 118,
      20,
      H,
    );
  },
};

// --- AegisCrypt für die Wand: nur der Code, läuft durch ---
const GRUEN = {
  nummer: '#4fd69a',
  '#8d8378': '#7fe0b4',
  '#ffc27a': '#ffe45c',
  '#ff9a5c': '#ffd9a0',
  '#ff6a3d': '#ffe45c',
  '#ffe3cf': '#ffffff',
  '#d8d0c8': '#d6ffe9',
};
const aegiscode = {
  ruhe: 0,
  async lade() {
    const { zeilen } = await stelle({ datei: 'daten/aegis.cs.txt', ab: 'private void EncryptFile' }, 80);
    this.zh = 27 * 1.55;
    this.h = Math.round(zeilen.length * this.zh);
    const [c, x] = blatt(this.h);
    const kurz = zeilen.map(([n, l]) => [n, l.replace(/^ {8}/, '')]);
    code(x, kurz, this.zh / 2, 27, this.h, GRUEN);
    this.c = c;
  },
  mal(x, t) {
    grund(x, '#00a562', '#04492f');
    for (let o = -((t * 34) % this.h); o < H; o += this.h) x.drawImage(this.c, 0, o);
  },
};

// --- Git-Verlauf dieser Seite ---
const weg = {
  ruhe: 1,
  async lade() {
    this.log = await (await fetch('daten/verlauf.json')).json();
    const [c, x] = blatt(H);
    grund(x, '#e8146c', '#5c0634');
    kopf(x, 'git log --graph skyo.dev', FREI, '#fff', '#fff', '#00000030');
    this.oben = FREI + 118;
    this.zh = (H - FREI - 146) / this.log.length;
    x.fillStyle = '#ffffff70';
    x.fillRect(48, this.oben, 4, this.zh * (this.log.length - 1));
    this.log.forEach(([sha, tag, was], i) => {
      const y = this.oben + i * this.zh;
      punkt(x, 50, y, 10, '#fff');
      text(x, sha, 84, y - 12, 20, '#ffe08a', { dick: 600, art: 'Mono' });
      text(x, tag, 188, y - 12, 20, '#ffc4dd', { dick: 600, art: 'Mono' });
      x.font = '600 22px Inter';
      let s = was;
      while (x.measureText(s).width > B - 112) s = s.slice(0, -2);
      text(x, s === was ? s : s.trimEnd() + '…', 84, y + 14, 22, '#fff', { dick: 600 });
    });
    this.c = c;
  },
  mal(x, t) {
    x.globalAlpha = 1;
    x.drawImage(this.c, 0, 0);
    // älteste Änderung unten, der Punkt klettert zur neuesten
    const n = this.log.length,
      p = n - 1 - ((t * 2.2) % n),
      i = Math.max(0, Math.round(p)),
      y = this.oben + i * this.zh;
    x.fillStyle = '#ffffff2e';
    x.fillRect(0, y - this.zh / 2, B, this.zh);
    x.fillStyle = '#ffe08a';
    x.fillRect(47, this.oben + Math.max(p, 0) * this.zh, 6, (n - 1 - Math.max(p, 0)) * this.zh);
    punkt(x, 50, y, 17, '#ffe08a');
  },
};

// --- Leitstand: Agenten melden Ereignisse, eine Freigabe geht ans Handy und zurück ---
const leitstand = {
  ruhe: 5.2,
  mal(x, zeit, hoch = HOCH.matches) {
    const oben = hoch ? 154 : 180, // Agenten
      unterkante = oben + 150,
      nabeY = hoch ? 400 : 545,
      ring = hoch ? 68 : 84,
      geraete = hoch ? 482 : 730, // Oberkante von iPhone und Browser
      kartenY = geraete + (hoch ? 22 : 100);
    const t = zeit % 10,
      dunkel = '#0b2a6b',
      blau = '#1f6dff',
      gelb = '#ff9d00',
      gruen = '#00a862';
    grund(x, '#eef4ff', '#9fc0ff');
    text(x, sag('Beispielablauf', 'Example flow'), 40, hoch ? 124 : 128, 30, dunkel);
    const wartet = t > 2.2 && t < 7,
      agent = [130, 360, 590],
      nabe = [360, nabeY],
      geraet = [535, 190];
    x.lineWidth = 7;
    x.lineCap = 'round';
    const bahn = (a, b, farbe) => {
      x.strokeStyle = farbe;
      x.beginPath();
      x.moveTo(...a);
      x.bezierCurveTo(a[0], (a[1] + b[1]) / 2, b[0], (a[1] + b[1]) / 2, ...b);
      x.stroke();
    };
    const ort = (a, b, s) => {
      const m = (a[1] + b[1]) / 2,
        u = 1 - s,
        f = (p, q, r, w) => u * u * u * p + 3 * u * u * s * q + 3 * u * s * s * r + s * s * s * w;
      return [f(a[0], a[0], b[0], b[0]), f(a[1], m, m, b[1])];
    };
    const a = agent.map((q) => [q, unterkante]),
      unten = geraet.map((p) => [p, geraete]);
    a.forEach((p, i) => bahn(p, nabe, i === 1 && wartet ? '#ffc766' : '#7fa9ff'));
    unten.forEach((p, i) => bahn(nabe, p, i === 1 && wartet ? '#ffc766' : '#7fa9ff'));
    // laufende Ereignisse
    for (let i = 0; i < 3; i++) {
      if (i === 1 && wartet) continue;
      for (let k = 0; k < 2; k++) {
        const s = (zeit * 0.55 + i * 0.37 + k * 0.5) % 1;
        punkt(x, ...ort(a[i], nabe, s), 13, blau);
        punkt(x, ...ort(nabe, unten[(i + k) % 2], s), 13, blau);
      }
    }
    // die Freigabe: hin (gelb), Antwort zurück (grün)
    const hin = klemm((t - 2.2) / 1.5),
      her = klemm((t - 5.8) / 1.2);
    if (hin > 0 && hin < 1)
      punkt(x, ...(hin < 0.5 ? ort(a[1], nabe, hin * 2) : ort(nabe, unten[1], hin * 2 - 1)), 21, gelb);
    if (her > 0 && her < 1)
      punkt(x, ...(her < 0.5 ? ort(nabe, unten[1], 1 - her * 2) : ort(a[1], nabe, 2 - her * 2)), 21, gruen);
    // Agenten
    agent.forEach((p, i) => {
      const w = i === 1 && wartet,
        f = i === 2 && t > 8 ? gruen : w ? gelb : blau;
      kasten(x, p - 105, oben, 210, 150, 28, w ? '#fff3d6' : '#ffffff', w ? gelb : '#ffffff');
      text(x, `Agent ${i + 1}`, p, oben + 46, 34, dunkel, { dick: 800, mitte: true });
      const s = f === gruen ? sag('fertig', 'done') : w ? sag('wartet', 'waiting') : sag('arbeitet', 'working');
      kasten(x, p - 78, oben + 82, 156, 46, 23, f);
      text(x, s, p, oben + 106, 25, '#fff', { mitte: true });
    });
    // Nabe
    x.lineWidth = 9;
    punkt(x, ...nabe, ring + 16, '#fff');
    x.strokeStyle = '#c3d7ff';
    x.beginPath();
    x.arc(...nabe, ring, 0, TAU);
    x.stroke();
    x.strokeStyle = wartet ? gelb : blau;
    x.beginPath();
    x.arc(...nabe, ring, zeit * 2.2, zeit * 2.2 + 1.9);
    x.stroke();
    text(x, 'Leitstand', nabe[0], nabe[1] - 10, hoch ? 25 : 29, dunkel, { dick: 800, mitte: true });
    text(x, 'Node.js', nabe[0], nabe[1] + 24, 21, blau, { dick: 600, art: 'Mono', mitte: true });
    // Browser und iPhone
    kasten(x, 390, geraete, 290, hoch ? 700 : 400, 26, '#fff');
    x.fillStyle = '#d5e3ff';
    x.fillRect(390, geraete + 50, 290, 4);
    [414, 440, 466].forEach((p) => punkt(x, p + 6, geraete + 26, 8, '#b4ccff'));
    for (let i = 0; i < (hoch ? 12 : 6); i++) {
      const s = (zeit * 0.9 + i * 0.4) % 2.4 < 0.35;
      kasten(x, 416, geraete + 82 + i * 50, 130 + ((i * 67) % 105), 24, 12, s ? blau : '#cfdfff');
    }
    kasten(x, 50, geraete, 280, hoch ? 700 : 470, 52, dunkel);
    kasten(x, 64, geraete + 14, 252, hoch ? 672 : 442, 40, '#fff');
    text(x, 'iPhone', 190, geraete + (hoch ? 640 : 60), 26, dunkel, { mitte: true });
    const da = stufe(3.6, 3.95, t) * (1 - stufe(6.0, 6.3, t));
    if (da > 0) {
      const y = kartenY + (1 - da) * 60;
      x.globalAlpha = da;
      kasten(x, 78, y, 224, 250, 26, '#fff3d6', gelb);
      text(x, 'Agent 2', 190, y + 40, 28, dunkel, { dick: 800, mitte: true });
      text(x, sag('braucht dich', 'needs you'), 190, y + 76, 23, dunkel, { dick: 600, mitte: true });
      const druck = t > 5.5 ? 1 : 0;
      kasten(x, 96 + druck * 5, y + 108 + druck * 3, 188 - druck * 10, 56 - druck * 6, 26, druck ? '#007a47' : gruen);
      text(x, sag('Erlauben', 'Allow'), 190, y + 137, 25, '#fff', { mitte: true });
      kasten(x, 96, y + 176, 188, 50, 25, '#ffe0a3');
      text(x, sag('Ablehnen', 'Deny'), 190, y + 202, 23, dunkel, { mitte: true });
      x.globalAlpha = 1;
    } else
      text(x, sag('alles ruhig', 'all quiet'), 190, geraete + (hoch ? 110 : 210), 25, '#7d9bd8', {
        dick: 600,
        mitte: true,
      });
  },
};

// --- Archiv: Zahlenraten, der Stand kommt aus zahlenraten.js ---
const archiv = {
  ruhe: 0,
  mal(x, t) {
    const { von, bis, tipps, lage } = spiel,
      dunkel = '#2a0d00',
      treffer = lage === 'treffer';
    grund(x, treffer ? '#7dff6a' : '#ffc21f', treffer ? '#00a862' : '#ff6a1a');
    kopf(x, 'Number-Guesser', FREI, dunkel, dunkel, '#ffffff38');
    const gross = lage === 'offen' ? String(1 + ((Math.floor(t * 9) * 37) % 100)) : String(tipps.at(-1));
    text(x, gross, 400, 395, 340, dunkel, { dick: 900, mitte: true });
    const s = {
      offen: sag('Rate mal', 'Take a guess'),
      klein: sag('zu klein', 'too low'),
      gross: sag('zu groß', 'too high'),
      treffer: sag('Treffer', 'Got it'),
    }[lage];
    text(x, s, 56, 606, 82, treffer ? dunkel : '#fff', { dick: 900 });
    // Was noch übrig ist
    const l = 60,
      b = 600,
      p = (n) => l + ((n - 1) / 99) * b;
    kasten(x, l - 8, 690, b + 16, 44, 22, '#00000030');
    kasten(x, p(von) - 8, 690, Math.max(p(bis) - p(von) + 16, 44), 44, 22, '#fff');
    if (lage === 'offen') punkt(x, p(1) + (0.5 + 0.5 * Math.sin(t * 1.7)) * b, 712, 14, '#ff6a1a');
    for (const n of tipps) {
      x.fillStyle = dunkel;
      x.fillRect(p(n) - 3, 678, 6, 68);
    }
    text(x, String(von), l, 776, 32, dunkel, { art: 'Mono', dick: 600 });
    x.textAlign = 'right';
    x.font = '600 32px Mono';
    x.fillText(String(bis), l + b, 776);
    x.textAlign = 'left';
    tipps.slice(-5).forEach((n, i) => {
      kasten(x, 60 + i * 122, 850, 106, 84, 24, '#ffffff66');
      text(x, String(n), 113 + i * 122, 893, 38, dunkel, { dick: 800, mitte: true });
    });
  },
};

// --- Shop: ein Satz wird getippt, darunter hakt sich ab, was daraus entsteht. Ein Ablaufbild, keine echte Ausgabe. ---
const shop = {
  ruhe: 8,
  mal(x, zeit) {
    const t = zeit % 11,
      dunkel = '#03301e',
      satz = sag(['Richte alles ein und', 'bau mit mir mein', 'erstes Video.'], ['Set everything up', 'and build my first', 'video with me.']),
      schritte = sag(['Skript', 'Stimme', '3D-Szene', 'Prüfung'], ['Script', 'Voice', '3D scene', 'Check']);
    grund(x, '#12e08a', '#007a4a');
    kasten(x, 36, FREI + 24, 648, 236, 34, dunkel);
    let rest = Math.floor(t * 24);
    satz.forEach((z, i) => {
      const s = z.slice(0, Math.max(rest, 0)),
        y = FREI + 78 + i * 62;
      if (i === 0) text(x, '>', 66, y, 36, '#5effb4', { art: 'Mono' });
      text(x, s, 106, y, 36, '#fff', { art: 'Mono', dick: 600 });
      if (rest >= 0 && (rest < z.length || i === 2) && (rest < z.length || t % 1 < 0.6)) {
        x.fillStyle = '#5effb4';
        x.fillRect(110 + s.length * 21.6, y - 20, 18, 38);
      }
      rest -= z.length;
    });
    schritte.forEach((s, i) => {
      const da = stufe(2.6 + i * 0.7, 2.9 + i * 0.7, t),
        l = 36 + (i % 2) * 332,
        o = FREI + 290 + Math.floor(i / 2) * 104;
      kasten(x, l, o, 316, 84, 26, da > 0.5 ? '#fff' : '#ffffff38');
      punkt(x, l + 44, o + 42, 18, da > 0.5 ? '#00a862' : '#ffffff60');
      if (da > 0.5) {
        x.strokeStyle = '#fff';
        x.lineWidth = 5;
        x.beginPath();
        x.moveTo(l + 36, o + 43);
        x.lineTo(l + 42, o + 49);
        x.lineTo(l + 53, o + 36);
        x.stroke();
      }
      text(x, s, l + 78, o + 44, 34, da > 0.5 ? dunkel : '#eafff5', { dick: 800 });
    });
    if (HOCH.matches) return; // hoch: Dort liegen Titel und Karte, der Preis steht in der Karte
    // Preisschild, wippt leicht
    x.save();
    x.translate(330, 770);
    x.rotate(-0.05 + Math.sin(zeit * 1.6) * 0.025);
    kasten(x, -270, -150, 540, 300, 60, '#fff');
    text(x, sag('15 €', '€15'), 0, -14, 200, dunkel, { dick: 900, mitte: true });
    text(x, sag('bald', 'soon'), 0, 104, 44, '#00a862', { dick: 800, mitte: true });
    x.restore();
  },
};

export const SZENEN = { quelltext, jetzt, aegis, weg, leitstand, aegiscode, archiv, shop };
