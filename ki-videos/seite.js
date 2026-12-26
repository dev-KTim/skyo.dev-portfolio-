import './kasse.js'; import {rollt} from './rollen.js'; import {schau} from './schau.js'; import {film} from './film.js'; import {kamera} from './kamera.js'; import {NS, strich, wuerfel, zeichne, kasten, schraffur} from './krakel.js'; import {TAGE} from './daten.js';
const RUHE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, a = document) => [...a.querySelectorAll(s)], el = (s) => document.querySelector(s);
const sicher = (n, f) => { try { f(); } catch (e) { console.error(n, e); } }; // fällt ein Teil aus, laufen die anderen weiter

// Große Wörter: jeder Buchstabe wächst einzeln von dünn nach fett. Vorgelesen wird das ganze Wort.
for (const h of $('.wachs')) sicher('wachs', () => {
  const text = h.textContent.replace(/\s+/g, ' ').trim(); let i = 0;
  const teile = (k) => { for (const n of [...k.childNodes]) { if (n.nodeType === 1) { teile(n); continue; } if (n.nodeType !== 3) continue; const neu = document.createDocumentFragment(); for (const w of n.textContent.split(/(\s+)/)) { if (!w.trim()) { neu.append(w ? ' ' : ''); continue; } const s = document.createElement('span'); s.className = 'w'; for (const q of w) { const b = document.createElement('span'); b.className = 'b'; b.textContent = q; b.style.setProperty('--i', i++); s.append(b); } neu.append(s); } n.replaceWith(neu); } };
  teile(h); const huelle = document.createElement('span'), lesen = document.createElement('span'); huelle.setAttribute('aria-hidden', 'true'); huelle.append(...h.childNodes); lesen.className = 'nur-vorlesen'; lesen.textContent = text; h.append(lesen, huelle);
  if (RUHE) return;
  document.fonts.ready.then(() => { const b = $('.b', h), breit = b.map((x) => x.getBoundingClientRect().width); b.forEach((x, k) => { x.style.width = breit[k] + 'px'; });
    const io = new IntersectionObserver((e) => { if (!e[0].isIntersecting) return; io.disconnect(); h.classList.add('los'); b[b.length - 1].addEventListener('animationend', () => { h.classList.remove('los'); b.forEach((x) => { x.style.width = ''; }); }); }, {threshold: 0.4}); io.observe(h); });
});

// Videos: höchstens zwei laufen gleichzeitig, und zwar die, die am besten zu sehen sind
const Regie = (() => {
  const alle = new Set(); let wart = 0;
  const wert = ({v, e, w}) => { if (document.hidden) return 0; const k = e.getBoundingClientRect(); if (!k.width) return 0; const h = Math.max(0, Math.min(innerHeight, k.bottom) - Math.max(0, k.top)) / Math.min(k.height, innerHeight), b = Math.max(0, Math.min(innerWidth, k.right) - Math.max(0, k.left)) / k.width; return h > 0.12 && b > 0.3 ? h * b * w() : 0; };
  const pruefe = () => { wart = 0; if (RUHE) return; const l = [...alle].map((q) => [wert(q), q.v]).sort((a, b) => b[0] - a[0]); l.forEach(([g, v], i) => { const an = g > 0 && i < 2; if (an) { if (!v.src && v.dataset.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); }); };
  const bald = () => { if (!wart) wart = setTimeout(pruefe, 120); };
  addEventListener('scroll', bald, {passive: true}); addEventListener('resize', bald); document.addEventListener('visibilitychange', bald); setInterval(bald, 1500);
  return {dazu: (v, e = v, w = () => 1) => { alle.add({v, e, w}); bald(); }, bald};
})();

// Glaslupe im Kopf: Video links = Ergebnis, rechts = Skizze. Der Shader bricht das Ergebnis in der Linse.
sicher('lupe', () => {
  const c = el('#lupe'), knopf = el('#fertig'), hinweis = el('.karte figcaption span'), sag = (an, ohne) => { knopf.setAttribute('aria-pressed', an); knopf.textContent = an ? 'Zurück zur Skizze' : 'Fertig rendern'; hinweis.textContent = an ? 'So sieht es fertig aus' : ohne ? 'So sieht die Skizze aus' : 'Beweg die Lupe über die Skizze'; }, gl = c.getContext('webgl', {alpha: false, antialias: false});
  if (!gl) { sag(false, true); c.hidden = true; knopf.addEventListener('click', () => { const an = knopf.getAttribute('aria-pressed') !== 'true'; el('.blatt').style.backgroundPosition = an ? '0 50%' : '100% 50%'; sag(an, true); }); return; }
  sag(false); const v = document.createElement('video'); Object.assign(v, {muted: true, loop: true, playsInline: true, preload: 'none'}); v.setAttribute('playsinline', ''); v.dataset.src = 'medien/lupe.mp4';
  const bau = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
  gl.attachShader(p, bau(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, bau(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 m;uniform float r;
    const vec2 K=vec2(1.,1.7778);
    vec3 echt(vec2 q){q=clamp(q,.003,.997);return texture2D(t,vec2(q.x*.5,q.y)).rgb;}
    vec3 skizze(vec2 q){q=clamp(q,.003,.997);return texture2D(t,vec2(.5+q.x*.5,q.y)).rgb;}
    void main(){
      vec2 p=(u-m)*K; float d=length(p)/r; vec2 n=p/max(length(p),1e-4);
      float s=smoothstep(1.35,.9,length((u-m-vec2(.012,.02))*K)/r);
      vec3 f=skizze(u)*(1.-.34*s);
      if(d<1.){
        float h=sqrt(1.-d*d), v=smoothstep(.5,1.7,r), b=mix(.8+.2*h-.95*pow(d,7.),1.,v), z=.035*d*d*(1.-v);
        vec2 o=p/K; vec3 g;
        g.r=echt(m+o*(b-z)).r; g.g=echt(m+o*b).g; g.b=echt(m+o*(b+z)).b;
        float l=dot(n,normalize(vec2(-.6,-.8)));
        g+=pow(d,9.)*(.62*max(l,0.)*max(l,0.)+.26*max(-l,0.));
        g+=.5*smoothstep(.055,.0,abs(d-.8))*pow(max(l,0.),6.);
        g*=1.-.28*smoothstep(.8,.97,d)*(1.-max(l,0.));
        f=mix(f,g,smoothstep(1.,.985,d));
      }
      gl_FragColor=vec4(f,1.);
    }`)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  const um = gl.getUniformLocation(p, 'm'), ur = gl.getUniformLocation(p, 'r'), bild = new Image(); let bereit = false;
  const GROSS = 0.36, HALT = [0.47, 0.47]; let x = HALT[0], y = HALT[1], zx = x, zy = y, R = GROSS, hand = 0, voll = false, sicht = true, lauf = 0, alt = 0;
  bild.onload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bild); bereit = true; los(); }; bild.src = 'medien/lupe.jpg';
  const mal = (t) => {
    lauf = 0; const dt = Math.min(0.05, (t - alt) / 1000 || 0.016); alt = t; const f = Math.min(devicePixelRatio, 2), w = Math.round(c.clientWidth * f), h = Math.round(c.clientHeight * f); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    if (!RUHE && t - hand > 2600) { const q = (Math.max(t - 6000, 0) / 1000) % 11, w = q < 5 ? Math.sin((q / 5) * Math.PI) ** 2 : 0; zx = HALT[0] + 0.05 * Math.sin(t / 1300) + 0.16 * w; zy = HALT[1] + 0.02 * Math.sin(t / 1700) + 0.22 * w; } // bleibt auf Augen und Mund, fährt ab und zu über Mantel und Hände
    const Z = voll ? 2.6 : GROSS, k = 1 - Math.exp(-dt * 9); x += (zx - x) * k; y += (zy - y) * k; R += (Z - R) * (1 - Math.exp(-dt * (voll ? 3 : 7)));
    if (v.readyState >= 2 && !v.paused) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.uniform2f(um, x, y); gl.uniform1f(ur, R); if (bereit) gl.drawArrays(gl.TRIANGLES, 0, 3); if (sicht && (!RUHE || Math.abs(R - Z) + Math.abs(zx - x) + Math.abs(zy - y) > 0.002)) los();
  };
  const los = () => { if (!lauf) lauf = requestAnimationFrame(mal); }, zeig = (e) => { const b = c.getBoundingClientRect(); zx = (e.clientX - b.left) / b.width; zy = (e.clientY - b.top) / b.height; hand = performance.now(); los(); };
  c.addEventListener('pointermove', zeig); c.addEventListener('pointerdown', zeig); c.addEventListener('webglcontextlost', () => { c.hidden = true; });
  knopf.addEventListener('click', () => { voll = !voll; sag(voll); los(); });
  new IntersectionObserver((e) => { sicht = e[0].isIntersecting; if (sicht) los(); }).observe(c); addEventListener('resize', los); Regie.dazu(v, c, () => 1.4);
});

$('[data-kugel]').forEach((h) => sicher('kugel', () => rollt(h, h.dataset.kugel === 'hell')));
sicher('schau', () => schau(el('#schau'))); sicher('film', () => film(el('#film'))); sicher('kamera', () => kamera(el('#kamera')));

// Fächer: sechs Szenen, seitlich ziehen oder antippen
sicher('faecher', () => {
  const f = el('.faecher'), k = $('figure', f), n = k.length, v = k.map((x) => x.querySelector('video')); f.classList.add('an'); let p = 0, z = 0, hand = null, weg = 0, lauf = 0, alt = 0, s = 0;
  const um = (d) => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
  const leg = () => { const b = k[0].offsetWidth; k.forEach((x, i) => { const d = um(i - p), a = Math.abs(d); x.style.transform = `translate(-50%,-50%) translateX(${Math.sign(d) * (Math.min(a, 1) * b * 0.80 + Math.max(0, a - 1) * b * 0.52)}px) translateY(${a * a * b * 0.045}px) rotate(${d * 5.5 + s * 0.012}deg) scale(${1 - Math.min(a, 3) * 0.13})`; x.style.zIndex = 50 - Math.round(a * 10); x.style.setProperty('--dunkel', Math.min(0.72, a * 0.34)); x.classList.toggle('vorn', a < 0.5); x.style.visibility = a > 2.7 ? 'hidden' : ''; }); };
  const bild = (t) => { lauf = 0; const dt = Math.min(0.034, (t - alt) / 1000 || 0.016); alt = t; if (RUHE && !hand) { p = z; s = 0; } else { const d = (z - p) * 130 - s * 0; s += ((z - p) * 150 - s * (hand ? 30 : 17)) * dt; p += s * dt; } leg(); if (hand || Math.abs(z - p) + Math.abs(s) > 0.002) los(); else { p = z; s = 0; leg(); Regie.bald(); } }, los = () => { if (!lauf) { if (performance.now() - alt > 60) alt = performance.now() - 16; lauf = requestAnimationFrame(bild); } };
  const geh = (d) => { z = Math.round(z) + d; los(); Regie.bald(); };
  f.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; hand = [e.clientX, z, performance.now()]; weg = 0; f.setPointerCapture(e.pointerId); });
  f.addEventListener('pointermove', (e) => { if (!hand) return; weg = e.clientX - hand[0]; z = hand[1] - weg / (k[0].offsetWidth * 0.8); los(); });
  f.addEventListener('pointerup', (e) => { if (!hand) return; const schnell = weg / Math.max(16, performance.now() - hand[2]); if (Math.abs(weg) < 6) { const r = f.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, b = k[0].offsetWidth; z = Math.round(hand[1]) + (Math.abs(x) < b * 0.5 ? 0 : Math.abs(x) < b * 1.15 ? Math.sign(x) : 2 * Math.sign(x)); } else z = Math.abs(schnell) > 0.45 ? Math.round(hand[1] - Math.sign(schnell) * Math.max(1, Math.abs(weg) / k[0].offsetWidth)) : Math.round(z); hand = null; los(); Regie.bald(); });
  f.addEventListener('pointercancel', () => { hand = null; z = Math.round(z); los(); }); f.addEventListener('keydown', (e) => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { e.preventDefault(); geh(d); } });
  el('#zurueck').addEventListener('click', () => geh(-1)); el('#weiter').addEventListener('click', () => geh(1)); addEventListener('resize', leg); leg(); v.forEach((x, i) => Regie.dazu(x, k[i], () => { const a = Math.abs(um(i - p)); return a < 0.5 ? 2 : a < 1.5 && um(i - p) > 0 ? 0.9 : 0; }));
});

// Ziehharmonika: eine Fläche offen, die anderen schmal
sicher('zieh', () => { const a = $('.zieh figure'); const auf = (x) => { a.forEach((q) => { const an = q === x; q.classList.toggle('offen', an); q.querySelector('button').setAttribute('aria-expanded', an); }); Regie.bald(); setTimeout(Regie.bald, 650); }; a.forEach((x) => { x.querySelector('button').addEventListener('click', () => auf(x)); x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') auf(x); }); Regie.dazu(x.querySelector('video'), x, () => (x.classList.contains('offen') ? 1 : 0)); }); });
sicher('preis', () => Regie.dazu(el('#glasvideo')));

// Handskizzen (Koordinaten je 100 × 100)
const SKIZZEN = {
  skript: ['L 18 8 18 92', 'L 18 92 82 92', 'L 82 92 82 26', 'L 82 26 64 8', 'L 64 8 18 8', 'L 64 8 64 26', 'L 64 26 82 26', 'L 28 36 72 36', 'L 28 47 66 47', 'L 28 58 72 58', 'L 28 69 60 69', 'oL 28 80 52 80', 'oP 56 80 88 48 94 54 62 86 54 88 56 80', 'oL 82 54 88 60'],
  klappe: ['R 12 36 76 52', 'L 12 36 88 36', 'P 12 34 10 22 84 6 88 18 12 34', 'L 26 31 32 17', 'L 44 27 50 13', 'L 62 23 68 9', 'H 14 38 72 12', 'oL 24 62 74 62', 'oL 24 74 56 74'],
  bilder: ['R 8 30 46 58', 'L 18 28 18 20', 'L 18 20 66 20', 'L 66 20 66 78', 'L 66 78 56 78', 'L 30 18 30 10', 'L 30 10 80 10', 'L 80 10 80 68', 'L 80 68 68 68', 'oP 14 78 26 58 34 70 42 54 50 78', 'oC 40 42 5', 'L 86 26 92 26', 'L 86 40 92 40', 'L 86 54 92 54'],
  uhr: ['C 50 56 35', 'C 50 56 29', 'oR 43 4 14 9', 'L 47 13 47 21', 'L 53 13 53 21', 'P 78 20 84 26 78 32 72 26 78 20', 'L 50 30 50 35', 'L 50 77 50 82', 'L 24 56 29 56', 'L 71 56 76 56', 'oL 50 56 66 42', 'oC 50 56 2'],
  regler: ['L 22 12 22 88', 'L 50 12 50 88', 'L 78 12 78 88', 'R 13 56 18 12', 'oR 41 28 18 12', 'oH 41 28 18 12', 'R 69 66 18 12', 'R 5 5 90 90', 'L 12 30 16 30', 'L 12 70 16 70', 'L 40 60 44 60', 'L 40 78 44 78', 'L 68 30 72 30', 'L 68 48 72 48'],
  handy: ['P 30 6 72 6 78 12 78 88 72 94 30 94 24 88 24 12 30 6', 'L 42 12 60 12', 'R 30 18 42 62', 'oL 42 34 42 64', 'oL 42 64 66 49', 'oL 66 49 42 34', 'oL 46 42 46 57', 'oL 50 44 50 55', 'oL 54 46 54 52', 'L 44 87 58 87'],
  steine: ['R 8 58 40 30', 'R 48 58 40 30', 'R 28 28 40 30', 'H 9 59 38 28', 'oH 29 29 38 28', 'P 15 58 15 52 25 52 25 58', 'P 32 58 32 52', 'P 55 58 55 52 65 52 65 58', 'P 72 58 72 52 82 52 82 58', 'oP 34 28 34 22 44 22 44 28', 'oP 51 28 51 22 61 22 61 28'],
  haken: ['L 58 4 58 22', 'C 58 26 4', 'P 58 30 58 50 58 64 54 82 38 88 24 80 20 64 22 54', 'P 22 54 14 66 22 54 32 62', 'oP 58 4 62 0 78 2 92 10', 'oP 70 60 84 56 92 64 84 72 70 68', 'oC 87 63 1', 'oL 70 60 64 54', 'oL 70 68 64 74'],
  hochkant: ['R 8 22 32 57', 'R 50 22 32 57', 'oL 14 32 34 32', 'oL 14 40 30 40', 'H 10 50 28 26', 'C 66 44 9', 'oP 54 76 58 60 74 60 78 76', 'P 88 28 94 28 94 84 60 84', 'L 8 88 40 88', 'L 12 84 8 88', 'L 12 92 8 88', 'L 36 84 40 88', 'L 36 92 40 88'],
  hoch: ['oP 20 92 62 88 78 60 56 44 36 52 44 72 70 60 70 30 60 8', 'oL 60 8 44 24', 'oL 60 8 80 20'],
  kamera: ['R 14 34 48 34', 'P 62 44 84 34 84 68 62 58', 'C 28 24 10', 'C 50 22 12', 'H 15 35 46 32', 'L 30 68 18 92', 'L 46 68 58 92', 'L 38 68 38 90', 'oP 88 20 94 40 92 66 80 86 66 94', 'oL 66 94 72 86', 'oL 66 94 76 96'],
};
$('svg[data-skizze]').forEach((s, i) => sicher('skizze', () => { s.setAttribute('viewBox', '0 0 100 100'); zeichne(s, SKIZZEN[s.dataset.skizze], 11 + i * 7); }));
// Kästchen, Durchstreichen, Einkreisen
$('.haken svg').forEach((s, i) => { s.setAttribute('viewBox', '0 0 40 40'); zeichne(s, ['R 5 8 26 26', 'oP 9 20 17 30 38 3'], 40 + i * 3); });
$('.weg-damit li').forEach((l, i) => { const b = l.querySelector('b'), s = document.createElementNS(NS, 'svg'), z = wuerfel(70 + i * 9), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 100 20'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', strich(0, 11 + z() * 3, 100, 7 + z() * 4, z, 1.6, 18)); p.setAttribute('pathLength', 1); s.append(p); b.append(s); });

// Orange Spur zwischen den Stationen, zeichnet sich beim Scrollen
sicher('weg', () => {
  const w = el('.stationen'), s = document.createElementNS(NS, 'svg'), m = document.createElementNS(NS, 'path'), p = document.createElementNS(NS, 'path'), k = document.createElementNS(NS, 'mask'); s.setAttribute('class', 'spur'); s.setAttribute('aria-hidden', 'true'); k.id = 'spurmaske'; k.setAttribute('maskUnits', 'userSpaceOnUse'); m.setAttribute('class', 'masche'); m.setAttribute('pathLength', 1); k.append(m); p.setAttribute('mask', 'url(#spurmaske)'); s.append(k, p); w.prepend(s);
  const bau = () => { const r = w.getBoundingClientRect(), o = $('li', w).map((l) => { const q = l.querySelector('svg').getBoundingClientRect(); return [q.left - r.left + q.width / 2, q.top - r.top + q.height / 2]; }); s.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); for (const a of ['x', 'y']) k.setAttribute(a, -20); k.setAttribute('width', r.width + 40); k.setAttribute('height', r.height + 40);
    let d = `M${o[0]}`; for (let i = 1; i < o.length; i++) { const [a, b] = [o[i - 1], o[i]], q = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? [[a[0] + (i % 2 ? 70 : -70), a[1] + (b[1] - a[1]) * 0.4], [b[0] + (i % 2 ? 70 : -70), a[1] + (b[1] - a[1]) * 0.6]] : [[a[0] + (b[0] - a[0]) * 0.35, a[1] + (i % 2 ? 90 : -90)], [a[0] + (b[0] - a[0]) * 0.65, b[1] + (i % 2 ? 90 : -90)]]; d += `C${q[0]} ${q[1]} ${b}`; } m.setAttribute('d', d); p.setAttribute('d', d); };
  const zieh = () => { const r = w.getBoundingClientRect(), t = RUHE ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.72 - r.top) / r.height)); m.style.strokeDashoffset = 1 - t; }; bau(); zieh(); addEventListener('resize', bau); addEventListener('scroll', zieh, {passive: true}); document.fonts.ready.then(bau);
});

// Gezeichnete Balken: gespeicherte Änderungen pro Tag
sicher('arbeit', () => {
  const svg = el('#arbeit'), g = svg.appendChild(document.createElementNS(NS, 'g')), z = wuerfel(7), n = TAGE.length, max = Math.max(...TAGE), X = (d) => 14 + (d * 612) / n, Y = (v) => 320 - (v * 262) / max, b = (612 / n) * 0.64; let i = 0;
  const pfad = (d, k = '') => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', 1); p.setAttribute('class', k); p.style.setProperty('--i', i++); g.append(p); }, text = (x, y, s, k = '', a = 'start') => { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('class', k); t.setAttribute('text-anchor', a); t.textContent = s; t.style.setProperty('--i', i); g.append(t); };
  pfad(strich(4, 321, 634, 320, z, 1.5, 60)); TAGE.forEach((v, d) => { if (!v) return; const o = v === max ? 'o' : ''; pfad(kasten(X(d), Y(v), b, 320 - Y(v), z, 0.8), o); if (v > 6) pfad(schraffur(X(d) + 1, Y(v) + 2, b - 2, 316 - Y(v), z, 9), o); });
  text(X(TAGE.indexOf(max)) - 14, Y(max) + 16, `${max} an Heiligabend`, 'o', 'end'); text(6, 356, '1. November'); text(634, 356, `${TAGE.reduce((a, v) => a + v, 0)} insgesamt`, '', 'end');
});

// „Brauchst du selbst“: abhaken, was schon da ist. Wird nirgends gespeichert.
sicher('liste', () => { const f = el('#braucht'), a = $('input', f), aus = el('#fehlt'); $('label svg', f).forEach((s, i) => { s.setAttribute('viewBox', '0 0 40 40'); zeichne(s, ['R 5 8 26 26', 'oP 9 20 17 30 38 3'], 90 + i * 5); });
  f.addEventListener('change', () => { const r = a.filter((x) => !x.checked && x.dataset.pflicht !== undefined).map((x) => x.dataset.name); aus.textContent = r.length ? `Dir fehlt noch: ${r.join(', ')}.` : 'Alles da. Mehr brauchst du nicht.'; }); });

// Umrisszeilen laufen gegeneinander
sicher('band', () => { const b = el('.band'), l = $('p', b); if (RUHE) return; const f = () => { const r = b.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; const t = (innerHeight - r.top) / (innerHeight + r.height) - 0.5; l.forEach((x, i) => { x.style.transform = `translateX(${(i % 2 ? 1 : -1) * t * 26 - 8}%)`; }); }; addEventListener('scroll', f, {passive: true}); f(); });

// Einblenden, sobald sichtbar
$('.block li').forEach((l, i) => l.style.setProperty('--n', i));
{ const io = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('da'); io.unobserve(x.target); } }), {threshold: 0.3}); $('.block, svg[data-skizze], .weg-damit li, #arbeit, .karte, .bon').forEach((x) => io.observe(x)); }
