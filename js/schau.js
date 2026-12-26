// Shader-Schau: ein Abstandsfeld, vier Ansichten, wie man sie beim Bauen eines Shaders anschaltet. Läuft als echter Shader in ein kleines Bild.
import { UnsignedByteType } from '../lib/three.module.min.js';
import { flach, ziel } from './nach.js';
import { textur } from './quelltext.js';

const ZEILEN = ['farbe = n * .5 + .5;', 'farbe = streifen(d);', 'farbe = glut(schritte);', 'farbe = gitter(p);'];
const SHADER = `
precision highp float;
varying vec2 v;
uniform float uZeit;
uniform sampler2D uText;
float strich(vec2 p, vec2 a, vec2 b) {
  vec2 q = p-a, w = b-a;
  return length(q-w*clamp(dot(q, w)/dot(w, w), 0., 1.));
}

float reihe(float y) {
  return floor(y/2.3+.5);
}

vec3 dreh(vec3 p) {  // jede Reihe dreht sich etwas anders
  float i = reihe(p.y), a = sin(uZeit*.9+i*1.3)*.85, b = sin(uZeit*.7+i)*.35;
  p.y -= i*2.3;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*p.xz;
  p.yz = mat2(cos(b), -sin(b), sin(b), cos(b))*p.yz;
  return p;
}

float feld(vec3 p) {  // die Klammern </>
  p = dreh(p);
  float k = strich(abs(p.xy), vec2(1.05, 0.), vec2(.52, .56)), s = strich(p.xy, vec2(-.16, -.64), vec2(.16, .64));
  return length(vec2(min(k, s), p.z))-.19;
}

vec3 glut(float x) {
  return clamp(vec3(.16+x*2.2, x*x*1.9+.03, x*x*x*1.1+.10), 0., 1.);
}

vec3 ansicht(float m, vec2 q) {
  if (m>.5 && m<1.5) {  // Schnitt durchs Abstandsfeld
    float d = feld(vec3(q, 0.));
    vec3 c = d>0. ? vec3(1., .47, .16) : vec3(.20, .62, 1.);
    c *= 1.-exp(-7.*abs(d));
    c *= .78+.22*cos(70.*d-uZeit*5.);
    return mix(c, vec3(1.), 1.-smoothstep(0., .025, abs(d)));
  }
  float t = 0., n = 0.;
  bool da = false;
  for (int i = 0; i<44; i++) {
    float d = feld(vec3(q, 1.7-t));
    if (d<.003) {
      da = true;
      break;
    }
    t += d*.8;
    n += 1.;
    if (t>3.4) break;
  }
  if (m>1.5 && m<2.5) return glut(n/26.);
  vec3 p = vec3(q, 1.7-t);
  vec2 e = vec2(.004, -.004);
  vec3 N = normalize(e.xyy*feld(p+e.xyy)+e.yyx*feld(p+e.yyx)+e.yxy*feld(p+e.yxy)+e.xxx*feld(p+e.xxx));
  if (m<.5) return da ? N*.5+.5 : mix(vec3(.05, .62, .60), vec3(.02, .30, .55), v.y);
  vec3 g = da ? dreh(p)*7. : vec3(q, 0.)*3.;
  vec3 l = abs(fract(g)-.5);
  float li = smoothstep(.40, .47, max(l.x, l.y));
  return da ? mix(vec3(1., .32, .10), vec3(1., .95, .80), li) : mix(vec3(.98, .74, .10), vec3(1., .88, .42), li);
}

void main() {
  vec2 q = (v-vec2(.5, .58))*vec2(2.7, 4.8);
  float z = uZeit/2.6, m = mod(floor(z), 4.), w = fract(z)*2.6;  // alle 2,6 s die nächste Ansicht, schräg darübergezogen
  float kante = (v.x+v.y*.6)*.8-(w-2.1)*2.8;
  if (kante<0.) m = mod(m+1., 4.);
  vec3 c = ansicht(m, q);
  c += vec3(1.)*exp(-abs(kante)*60.)*step(2.05, w);
  vec2 u = vec2(v.x, (v.y-.355)/.075);
  if (u.y>0. && u.y<1.) c = mix(c*.12, vec3(1.), texture2D(uText, vec2(u.x, 1.-(m+1.-u.y)/4.)).r);
  gl_FragColor = vec4(c, 1.);
}
`;
export class Schau {
  constructor(leicht) {
    this.ziel = ziel(leicht ? 432 : 648, leicht ? 768 : 1152, { type: UnsignedByteType });
    this.stoff = flach(SHADER, { uZeit: { value: 0 }, uText: { value: null } });
  }
  async lade() {
    const c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = 1024;
    c.height = 4 * 136;
    x.fillStyle = '#fff';
    x.font = '600 66px Mono';
    x.textBaseline = 'middle';
    x.textAlign = 'center';
    ZEILEN.forEach((z, i) => x.fillText(z, 512, (i + 0.5) * 136));
    this.stoff.uniforms.uText.value = textur(c);
  }
  mal(voll, zeit) {
    this.stoff.uniforms.uZeit.value = zeit;
    voll.mal(this.stoff, this.ziel);
  }
}
