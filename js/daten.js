// Alles, was sich pro Raum unterscheidet. Ein neuer Raum = ein Eintrag hier + ein <section> in index.html mit derselben id.
// art: plakat (Schrift füllt das Bild), film (Schrift links, Tafel rechts), liste (Schrift oben, Karte darunter), woerter (Toolbox)
// zeilen: [quer, hoch] je Sprache · farbe: Buchstaben · licht: Raumlicht · form: Glaskörper (glas.js) · quelle: was die Code-Ansicht zeigt
const h = (x) => [1, 3, 5].map((i) => Math.pow(parseInt(x.slice(i, i + 2), 16) / 255, 2.2));

// Felder der Startwand, zeilenweise: Name des Bildes (bilder.js) und wohin ein Tipp führt. Alle anderen Bilder liegen auf Platz 6, je Raum eins.
export const FELDER = ['quelltext', 'ritter', 'schau', 'aegiscode', 'leitstand', 'weg'];
export const FELDZIEL = ['seite', 'ritter', 'seite', 'aegis', 'leitstand', 'weg'];
export const TAFEL = 6;
export const FORM = { kugel: 0, wuerfel: 1, klammer: 2, kristall: 3, tafel: 4, frage: 5, schloss: 6 };

const js = (datei, ab, name) => ({ datei: 'js/' + datei, ab, name });
export const RAEUME = [
  {
    id: 'start',
    art: 'plakat',
    zeilen: {
      de: [
        ['SKYO', '.DEV'],
        ['SK', 'YO', '.DEV'],
      ],
    },
    farbe: h('#ff6030'),
    licht: h('#ff8a5c'),
    boden: [0.01, 0.01, 0.011],
    form: 'kugel',
    lage: [-0.13, -0.2, 0.085],
    quelle: js('glas.js', '// Lichtbrechung', 'Lichtbrechung der Kugel'),
  },
  {
    id: 'jetzt',
    art: 'film',
    bild: 'jetzt',
    zeilen: { de: [['JETZT'], ['JETZT']], en: [['NOW'], ['NOW']] },
    farbe: h('#ffe8d2'),
    licht: h('#ff8a4a'),
    boden: [0.012, 0.01, 0.009],
    form: 'kugel',
    heim: [0.17, 0.02],
    heimHoch: -0.1,
    lage: [0.16, -0.16, -0.05],
    quelle: { datei: 'index.html', ab: '"@context"' },
  },
  {
    id: 'projekte',
    art: 'liste',
    zeilen: { de: [['PROJEKTE'], ['PRO', 'JEKTE']], en: [['PROJECTS'], ['PRO', 'JECTS']] },
    farbe: h('#ff6030'),
    licht: h('#ff8a5c'),
    boden: [0.01, 0.01, 0.011],
    form: 'kugel',
    lage: [-0.1, -0.12, 0.03],
    quelle: js('daten.js', 'export const RAEUME'),
  },
  {
    id: 'ki-videos',
    name: { de: 'ki-videos' },
    art: 'film',
    bild: 'ki-videos',
    zeilen: {
      de: [
        ['KI', 'VIDEOS'],
        ['KI', 'VIDEOS'],
      ],
      en: [
        ['AI', 'VIDEOS'],
        ['AI', 'VIDEOS'],
      ],
    },
    farbe: h('#f4f6ff'),
    licht: h('#ff6a3d'),
    boden: [0.01, 0.01, 0.012],
    form: 'wuerfel',
    schleier: 0.7,
    lage: [0.16, -0.16, -0.05],
    quelle: js('bilder.js', 'export class Bilder'),
  },
  {
    id: 'leitstand',
    name: { de: 'Leitstand' },
    art: 'film',
    bild: 'leitstand',
    heim: [0.32, -0.21],
    heimHoch: 0.34, // hoch: Titel einzeilig und Glas klein, damit das Schema frei bleibt
    kleinHoch: 0.76,
    zeilen: { de: [['LEIT', 'STAND'], ['LEITSTAND']] },
    farbe: h('#1f6dff'),
    licht: h('#8fbaff'),
    boden: [0.006, 0.009, 0.016],
    form: 'tafel',
    filmhell: 0.62,
    lage: [-0.17, -0.14, 0.06],
    quelle: js('szenen.js', 'const leitstand'),
  },
  {
    id: 'ritter',
    name: { de: 'Ritter von Lindenhain' },
    art: 'film',
    bild: 'ritter',
    zeilen: {
      de: [
        ['RIT', 'TER'],
        ['RIT', 'TER'],
      ],
    },
    farbe: h('#ffb400'),
    licht: h('#ffd36a'),
    boden: [0.014, 0.01, 0.005],
    form: 'kristall',
    lage: [0.17, -0.18, -0.06],
    quelle: js('glas.js', 'float form('),
  },
  {
    id: 'seite',
    name: { de: 'Diese Seite', en: 'This site' },
    art: 'film',
    bild: 'quelltext',
    zeilen: {
      de: [
        ['DIESE', 'SEITE'],
        ['DIESE', 'SEITE'],
      ],
      en: [
        ['THIS', 'SITE'],
        ['THIS', 'SITE'],
      ],
    },
    farbe: h('#ff6030'),
    licht: h('#ff9a6a'),
    boden: [0.012, 0.009, 0.008],
    form: 'klammer',
    lage: [0.16, -0.16, -0.05],
    quelle: js('start.js', 'function male()'),
  },
  {
    id: 'aegis',
    name: { de: 'AegisCrypt' },
    art: 'film',
    bild: 'aegis',
    zeilen: {
      de: [
        ['AEGIS', 'CRYPT'],
        ['AEGIS', 'CRYPT'],
      ],
    },
    farbe: h('#ff2a2a'),
    licht: h('#ff8078'),
    boden: [0.015, 0.006, 0.006],
    form: 'schloss',
    lage: [-0.17, -0.15, 0.06],
    quelle: { datei: 'daten/aegis.cs.txt', zeige: 'MainWindow.xaml.cs', ab: 'private void EncryptFile' },
  },
  {
    id: 'archiv',
    name: { de: 'Frühere Repos', en: 'Earlier repos' },
    art: 'film',
    bild: 'archiv',
    heim: [0.3, -0.2],
    zeilen: { de: [['ARCHIV'], ['ARCHIV']], en: [['ARCHIVE'], ['ARCHIVE']] },
    farbe: h('#fff4e6'),
    licht: h('#ffa04a'),
    boden: [0.013, 0.01, 0.007],
    form: 'frage',
    lage: [0.16, -0.18, -0.05],
    lack: 2,
    filmhell: 0.7,
    quelle: js('zahlenraten.js', 'export const spiel'),
  },
  {
    id: 'toolbox',
    art: 'woerter',
    zeilen: {
      de: [
        [
          'JAVASCRIPT TYPESCRIPT',
          'THREE.JS WEBGL GLSL C#',
          'PYTHON REMOTION RUST',
          'NODE.JS BLENDER GIT',
          'PLAYWRIGHT HTML CSS',
          '.NET WPF LINUX SEO',
        ],
        [
          'JAVASCRIPT',
          'TYPESCRIPT',
          'PYTHON C#',
          'WEBGL GLSL',
          'THREE.JS GIT',
          'REMOTION',
          'BLENDER SEO',
          'NODE.JS .NET',
          'PLAYWRIGHT',
          'HTML CSS WPF',
          'RUST LINUX',
        ],
      ],
    },
    farbe: h('#cfc8c1'),
    licht: h('#ff7a45'),
    boden: [0.01, 0.01, 0.011],
    form: 'kugel',
    lage: [-0.12, -0.14, 0.04],
    quelle: js('daten.js', 'export const WERKZEUGE'),
  },
  {
    id: 'weg',
    art: 'film',
    bild: 'weg',
    heim: [0.19, 0.07],
    zeilen: { de: [['WEG'], ['WEG']], en: [['PATH'], ['PATH']] },
    farbe: h('#ff1f7a'),
    licht: h('#ff6fb0'),
    boden: [0.016, 0.006, 0.012],
    form: 'kugel',
    lage: [0.15, -0.15, -0.04],
    quelle: js('physik.js', 'export class Federn'),
  },
  {
    id: 'shop',
    art: 'film',
    bild: 'shop',
    heim: [0.29, -0.33],
    kleinHoch: 0.8,
    zeilen: { de: [['SHOP'], ['SHOP']] },
    farbe: h('#f1fff7'),
    licht: h('#5effb4'),
    boden: [0.005, 0.014, 0.01],
    form: 'wuerfel',
    lage: [-0.15, -0.16, 0.05],
    quelle: js('szenen.js', 'const shop'),
  },
  {
    id: 'kontakt',
    art: 'plakat',
    reihum: [2, 0, 5], // Felder, die in der Kugel wechseln
    zeilen: {
      de: [
        ['SER', 'VUS'],
        ['SE', 'RV', 'US'],
      ],
    },
    farbe: [0.01, 0.009, 0.009],
    licht: h('#ffb79c'),
    boden: h('#ff6430'),
    form: 'kugel',
    lage: [0.14, -0.2, -0.07],
    lack: 1,
    hellboden: 1,
    quelle: js('kaustik.js', 'export function kaustik'),
  },
];

// Werkzeug -> wo es steckt: [Name, Räume, Zusatz]. Reihenfolge = Reihenfolge in der Liste ohne WebGL.
export const WERKZEUGE = [
  ['JavaScript', ['seite', 'leitstand']],
  ['TypeScript', ['ki-videos']],
  ['WebGL', ['seite', 'ki-videos']],
  ['C#', ['aegis', 'archiv']],
  ['HTML', ['seite', 'jetzt']],
  ['CSS', ['seite', 'jetzt']],
  ['GLSL', ['seite', 'ki-videos']],
  ['Three.js', ['ki-videos', 'seite']],
  ['Remotion', ['ki-videos']],
  ['Python', ['ki-videos', 'ritter']],
  ['Node.js', ['leitstand']],
  ['.NET', ['aegis']],
  ['Git', ['weg']],
  ['Playwright', ['ki-videos']],
  ['WPF', ['aegis', 'archiv']],
  ['Linux', ['jetzt']],
  ['SEO', ['jetzt']],
  ['Blender', ['ki-videos']],
  ['Rust', ['ritter']],
];
const ORT = { jetzt: { de: 'ADMIN INTELLIGENCE', en: 'ADMIN INTELLIGENCE' }, weg: { de: 'überall', en: 'everywhere' } };
export const nummer = (id) => RAEUME.findIndex((r) => r.id === id);
export const ortName = (id, sprache) => {
  const n = ORT[id] ?? RAEUME[nummer(id)].name;
  return n[sprache] ?? n.de;
};
export const werkzeug = (wort) => WERKZEUGE.find((w) => w[0].toUpperCase() === wort.toUpperCase());
