// Kommandozeile und Regler. Beide stellen dieselben Werte, die direkt als Uniforms bzw. in der Physik landen.
import { RAEUME, WERKZEUGE, ortName, nummer } from './daten.js';
import { sprache, setzeSprache, t } from './sprache.js';
import { rate } from './zahlenraten.js';
const $ = (s) => document.querySelector(s),
  klemm = (x, a, b) => Math.min(b, Math.max(a, x));

export const NORMAL = { brechung: 1.186, saum: 1, schwerkraft: 1, draht: false, code: false };
export const WERTE = { ...NORMAL }; // liest start.js in jedem Bild
const GRENZE = { brechung: [1, 1.6], saum: [0, 8], schwerkraft: [0, 3] },
  UNIFORM = { brechung: 'uBrech', saum: 'uSaum', schwerkraft: 'g' };
const ANDERE = {
  'ai-videos': 'ki-videos',
  ki: 'ki-videos',
  lindenhain: 'ritter',
  knight: 'ritter',
  site: 'seite',
  skyo: 'seite',
  'skyo.dev': 'seite',
  aegiscrypt: 'aegis',
  archive: 'archiv',
  'c-weather': 'archiv',
  now: 'jetzt',
  job: 'jetzt',
  path: 'weg',
  projects: 'projekte',
  contact: 'kontakt',
};

export function richteEin({ fliege, wecke, messung, wechsel, platz }) {
  const konsole = $('#konsole'),
    regler = $('#regler'),
    ausgabe = konsole.querySelector('.ausgabe'),
    feld = $('#befehl'),
    kKonsole = $('#k-konsole'),
    kRegler = $('#k-regler'),
    kCode = $('#k-code');
  const frueher = [];
  let blick = 0,
    begruesst = false;
  const zeig = (kasten, knopf, an) => {
    kasten.hidden = !an;
    knopf.setAttribute('aria-expanded', an);
    platz();
    wecke();
  };
  const auf = (an) => {
    zeig(konsole, kKonsole, an);
    if (an) {
      zeig(regler, kRegler, false);
      if (!begruesst) {
        begruesst = true;
        sage(t('help zeigt alle Befehle.', 'help lists all commands.'));
      }
      feld.focus({ preventScroll: true });
    } else if (document.activeElement === feld) kKonsole.focus();
  };
  const reglerAuf = (an) => {
    zeig(regler, kRegler, an);
    if (an) zeig(konsole, kKonsole, false);
  };
  function sage(text, art = '') {
    for (const z of [].concat(text)) {
      const p = document.createElement('p');
      p.textContent = z;
      if (art) p.className = art;
      ausgabe.append(p);
    }
    while (ausgabe.children.length > 200) ausgabe.firstChild.remove();
    ausgabe.scrollTop = ausgabe.scrollHeight;
  }
  function setze(name, wert) {
    if (name in GRENZE) wert = klemm(wert, ...GRENZE[name]);
    WERTE[name] = wert;
    zeichne();
    if (name === 'code') wechsel();
    wecke();
    return wert;
  }
  function zeichne() {
    regler.querySelectorAll('input').forEach((e) => {
      const n = e.dataset.wert,
        v = WERTE[n];
      e.value = v;
      e.style.setProperty('--voll', (v - e.min) / (e.max - e.min));
      e.parentElement.querySelector('output').textContent = `${UNIFORM[n]} = ${v.toFixed(n === 'brechung' ? 3 : 2)}`;
    });
    document.querySelectorAll('[data-tat=draht]').forEach((e) => e.setAttribute('aria-pressed', WERTE.draht));
    kCode.setAttribute('aria-pressed', WERTE.code);
  }
  const zahl = (s) => {
    const v = parseFloat(String(s ?? '').replace(',', '.'));
    return Number.isFinite(v) ? v : null;
  };
  const stelle = (name, s) => {
    const v = zahl(s);
    if (v === null) return `${UNIFORM[name]} = ${WERTE[name]}  (${GRENZE[name].join(' … ')})`;
    return `${UNIFORM[name]} = ${setze(name, v)}`;
  };
  const gehe = (id) => {
    fliege(nummer(id));
    return null;
  };
  const projekte = () => RAEUME.filter((r) => r.name).map((r) => `${r.id.padEnd(11)} ${ortName(r.id, sprache)}`);

  const BEFEHLE = {
    help: [
      () =>
        Object.entries(BEFEHLE)
          .filter(([, b]) => b[1])
          .map(([n, b]) => `${(n + ' ' + (b[2] ?? '')).padEnd(18)} ${b[1][sprache]}`),
      { de: 'diese Liste', en: 'this list' },
    ],
    projekte: [
      () => {
        gehe('projekte');
        return projekte();
      },
      { de: 'alle Projekte', en: 'all projects' },
    ],
    open: [
      (name) => {
        const n = (name ?? '').toLowerCase(),
          id = ANDERE[n] ?? n,
          i = nummer(id);
        if (i < 0)
          return [
            t(`„${name ?? ''}“ kenne ich nicht. Es gibt:`, `Never heard of "${name ?? ''}". There is:`),
            ...projekte(),
          ];
        fliege(i);
        return t('Kopf einziehen.', 'Mind your head.');
      },
      { de: 'hinfliegen, z. B. open ritter', en: 'fly there, e.g. open ritter' },
      '<name>',
    ],
    toolbox: [
      () => {
        gehe('toolbox');
        return WERKZEUGE.map((w) => w[0]).join(', ');
      },
      { de: 'womit ich baue', en: 'what I build with' },
    ],
    kontakt: [
      () => {
        gehe('kontakt');
        return 'application@skyo.dev';
      },
      { de: 'Mailadresse', en: 'mail address' },
    ],
    shop: [
      () => {
        gehe('shop');
        return t('Noch nicht zu kaufen. Bald 15 €.', 'Not on sale yet. Soon €15.');
      },
      { de: 'das Repository, bald zu kaufen', en: 'the repository, soon for sale' },
    ],
    code: [
      () =>
        setze('code', !WERTE.code)
          ? t('Quelltext liegt hinter dem Glas.', 'Source is behind the glass.')
          : t('Vorhang zu.', 'Curtain closed.'),
      { de: 'Quelltext durchs Glas sehen', en: 'see the source through the glass' },
    ],
    wireframe: [
      () =>
        setze('draht', !WERTE.draht) ? t('Nur noch Kanten.', 'Edges only.') : t('Wieder angezogen.', 'Dressed again.'),
      { de: 'Drahtgitter an/aus', en: 'toggle wireframe' },
    ],
    gravity: [
      (v) => {
        const a = stelle('schwerkraft', v);
        return zahl(v) === 0
          ? [a, t('Jetzt schwebt alles. Zurück mit gravity 1.', 'Everything floats. gravity 1 brings it back.')]
          : a;
      },
      { de: 'Schwerkraft, 0 bis 3', en: 'gravity, 0 to 3' },
      '<g>',
    ],
    ior: [(v) => stelle('brechung', v), { de: 'Brechung, 1 bis 1.6', en: 'refraction, 1 to 1.6' }, '<n>'],
    fringe: [(v) => stelle('saum', v), { de: 'Farbsaum, 0 bis 8', en: 'colour fringe, 0 to 8' }, '<n>'],
    reset: [
      () => {
        for (const n in NORMAL) setze(n, NORMAL[n]);
        return t('Alles wie vorher.', 'As it was.');
      },
      { de: 'alles zurücksetzen', en: 'reset everything' },
    ],
    raten: [
      (n) => {
        if (n === undefined) return t('Zahl von 1 bis 100, z. B. raten 50', 'A number from 1 to 100, e.g. raten 50');
        return rate(n);
      },
      { de: 'Zahlenraten, z. B. raten 50', en: 'number game, e.g. raten 50' },
      '<zahl>',
    ],
    stats: [() => messung(), { de: 'gemessene Werte', en: 'measured values' }],
    github: [() => 'https://github.com/dev-KTim', { de: 'Adresse', en: 'address' }],
    english: [
      () => {
        setzeSprache('en');
        return 'English it is.';
      },
      { de: 'auf Englisch', en: 'English' },
    ],
    deutsch: [
      () => {
        setzeSprache('de');
        return 'Jetzt auf Deutsch.';
      },
      { de: 'auf Deutsch', en: 'German' },
    ],
    clear: [
      () => {
        ausgabe.replaceChildren();
        return null;
      },
      { de: 'leeren', en: 'clear' },
    ],
    exit: [
      () => {
        auf(false);
        return null;
      },
      { de: 'schließen', en: 'close' },
    ],
    sudo: [() => t('Netter Versuch.', 'Nice try.')],
    ls: [
      () =>
        projekte()
          .map((z) => z.split(' ')[0])
          .join('  '),
    ],
    whoami: [() => t('Besuch.', 'A visitor.')],
  };
  Object.assign(BEFEHLE, {
    hilfe: [BEFEHLE.help[0]],
    projects: [BEFEHLE.projekte[0]],
    contact: [BEFEHLE.kontakt[0]],
    jetzt: [() => gehe('jetzt')],
    now: [() => gehe('jetzt')],
    weg: [() => gehe('weg')],
    path: [() => gehe('weg')],
    start: [() => gehe('start')],
    cd: [BEFEHLE.open[0]],
    schwerkraft: [BEFEHLE.gravity[0]],
    drahtgitter: [BEFEHLE.wireframe[0]],
    guess: [BEFEHLE.raten[0]],
    german: [BEFEHLE.deutsch[0]],
    englisch: [BEFEHLE.english[0]],
  });
  function fuehreAus(zeile) {
    const [wort, ...rest] = zeile.trim().split(/\s+/),
      n = (wort ?? '').toLowerCase();
    if (!n) return;
    sage('$ ' + zeile.trim(), 'eingabe');
    const b = Object.hasOwn(BEFEHLE, n) ? BEFEHLE[n] : null,
      a = b
        ? b[0](rest.join(' ') || undefined)
        : t(`${wort}: gibt es nicht. help hilft.`, `${wort}: no such command. Try help.`);
    if (a) sage(a, b ? '' : 'fehler');
  }

  konsole.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const z = feld.value;
    feld.value = '';
    if (z.trim()) {
      frueher.push(z);
      blick = frueher.length;
    }
    fuehreAus(z);
  });
  feld.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      blick = klemm(blick + (e.key === 'ArrowUp' ? -1 : 1), 0, frueher.length);
      feld.value = frueher[blick] ?? '';
    } else if (e.key === 'Tab' && feld.value) {
      const [a, b] = feld.value.split(/\s+/),
        liste = b === undefined ? Object.keys(BEFEHLE) : RAEUME.map((r) => r.id),
        g = liste.filter((x) => x.startsWith(b ?? a));
      if (g.length) {
        e.preventDefault();
        feld.value = b === undefined ? g[0] + ' ' : `${a} ${g[0]}`;
      }
    }
  });
  kKonsole.addEventListener('click', () => auf(konsole.hidden));
  kRegler.addEventListener('click', () => reglerAuf(regler.hidden));
  kCode.addEventListener('click', () => setze('code', !WERTE.code));
  regler.addEventListener('input', (e) => {
    if (e.target.dataset.wert) setze(e.target.dataset.wert, +e.target.value);
  });
  addEventListener('click', (e) => {
    const a = e.target.closest?.('[data-tat]')?.dataset.tat;
    if (a === 'code') setze('code', !WERTE.code);
    else if (a === 'regler') reglerAuf(true);
    else if (a === 'draht') setze('draht', !WERTE.draht);
    else if (a === 'normal') for (const n of ['brechung', 'saum', 'schwerkraft', 'draht']) setze(n, NORMAL[n]);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!konsole.hidden) auf(false);
      else if (!regler.hidden) {
        reglerAuf(false);
        kRegler.focus();
      } else if (WERTE.code) setze('code', false);
    } else if (e.key === '/' && e.target !== feld) {
      e.preventDefault();
      auf(true);
    }
  });
  addEventListener('sprache', zeichne);
  zeichne();
  return { fuehreAus, auf, reglerAuf, setze };
}
