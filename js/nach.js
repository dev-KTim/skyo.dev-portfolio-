// Nachbearbeitung: Leuchten (Bloom über 5 Stufen), Fahrtunschärfe, Flüssigglas-Bedienelemente, Tonwert, Korn.
import {
  WebGLRenderTarget,
  HalfFloatType,
  LinearFilter,
  ShaderMaterial,
  Mesh,
  PlaneGeometry,
  Scene,
  Camera,
  Vector2,
  Vector4,
  NoBlending,
} from '../lib/three.module.min.js';
export const ziel = (b, h, o = {}) =>
  new WebGLRenderTarget(Math.max(1, b | 0), Math.max(1, h | 0), {
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
    ...o,
  });
const VOLL = `
varying vec2 v;
void main() {
  v = position.xy*.5+.5;
  gl_Position = vec4(position.xy, 0., 1.);
}
`;
export const GLASZAHL = 10;
export class Vollbild {
  // ein Dreieckspaar, wechselnde Materialien
  constructor(r) {
    this.r = r;
    this.s = new Scene();
    this.k = new Camera();
    this.m = new Mesh(new PlaneGeometry(2, 2));
    this.m.frustumCulled = false;
    this.s.add(this.m);
  }
  mal(mat, z, leeren = false) {
    this.m.material = mat;
    this.r.setRenderTarget(z);
    if (leeren) this.r.clear();
    this.r.render(this.s, this.k);
  }
}
export const flach = (f, u) =>
  new ShaderMaterial({
    vertexShader: VOLL,
    fragmentShader: f,
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
export class Nach {
  constructor(r, voll) {
    this.r = r;
    this.voll = voll;
    this.runter = [];
    this.hoch = [];
    this.mRunter = flach(
      `
precision highp float;
varying vec2 v;
uniform sampler2D t;
uniform vec2 d;
uniform float s;
void main() {
  vec3 c = vec3(0.);
  for (int i = 0; i<4; i++) {
    vec2 o = vec2(i == 0 || i == 3 ? -1. : 1., i<2 ? -1. : 1.);
    c += texture2D(t, v+o*d).rgb;
  }
  c *= .25;
  if (s>0.) {
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(s*.6, s*1.7, l);
    c = min(c, vec3(6.));
  }
  gl_FragColor = vec4(c, 1.);
}
`,
      { t: { value: null }, d: { value: new Vector2() }, s: { value: 0 } },
    );
    this.mHoch = flach(
      `
precision highp float;
varying vec2 v;
uniform sampler2D t, g;
uniform vec2 d;
void main() {
  vec3 c = texture2D(t, v).rgb*4.;
  for (int i = 0; i<4; i++) {
    vec2 o = vec2(i == 0 || i == 3 ? -1. : 1., i<2 ? -1. : 1.);
    c += texture2D(t, v+o*d).rgb*2.;
  }
  for (int i = 0; i<4; i++) {
    vec2 o = i == 0 ? vec2(2., 0.) : i == 1 ? vec2(-2., 0.) : i == 2 ? vec2(0., 2.) : vec2(0., -2.);
    c += texture2D(t, v+o*d).rgb;
  }
  gl_FragColor = vec4(texture2D(g, v).rgb+c/16.*.82, 1.);
}
`,
      { t: { value: null }, g: { value: null }, d: { value: new Vector2() } },
    );
    this.u = {
      t: { value: null },
      l: { value: null },
      w: { value: null },
      gr: { value: new Vector2() },
      m: { value: new Vector2(0.5, 0.5) },
      stoss: { value: 0 },
      zug: { value: 0 },
      zeit: { value: 0 },
      leucht: { value: 0.5 },
      licht: { value: null },
      k: { value: Array.from({ length: GLASZAHL }, () => new Vector4()) },
      e: { value: Array.from({ length: GLASZAHL }, () => new Vector4()) },
      blitz: { value: 0 },
    };
    this.mEnde = flach(
      `
precision highp float;
varying vec2 v;
uniform sampler2D t, l, w;
uniform vec2 gr, m;
uniform float stoss, zug, zeit, leucht, blitz;
uniform vec3 licht;
uniform vec4 k[${GLASZAHL}], e[${GLASZAHL}];
float zuf(vec2 p) {
  return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715))));
}

vec3 bild(vec2 u) {
  vec2 r = u-m;
  float a = dot(r, r);
  vec2 s = r*(stoss*.34)+vec2(0., zug*.05);
  if (abs(stoss)+abs(zug)<.004) {
    vec2 c = (u-.5)*dot(u-.5, u-.5)*.006;
    return vec3(texture2D(t, u+c).r, texture2D(t, u).g, texture2D(t, u-c).b);
  }
  float j = zuf(gl_FragCoord.xy+zeit*60.);
  vec3 c = vec3(0.);
  for (int i = 0; i<10; i++) {
    float f = (float(i)+j)/10.-.5;
    vec2 q = u+s*f;
    c += vec3(texture2D(t, q+s*.03).r, texture2D(t, q).g, texture2D(t, q-s*.03).b);
  }
  return c*.1;
}

vec3 ton(vec3 x) {
  float h = max(x.r, max(x.g, x.b));
  float n = h<.72 ? h : .72+.28*(1.-exp(-(h-.72)/.28*.8));
  vec3 c = x*(n/max(h, 1e-4));
  return mix(c, vec3(n), smoothstep(1.1, 5., h)*.75);
}

void main() {
  vec2 u = v;
  vec2 P = vec2(v.x, 1.-v.y)*gr;
  float milch = 0., dunkel = 0., glanz = 0., in_ = 0.;
  vec3 zus = vec3(0.);
  for (int i = 0; i<${GLASZAHL}; i++) {
    vec4 a = k[i];
    if (e[i].y<.004) continue;
    vec2 q = P-a.xy;
    if (abs(q.x)>a.z+26. || abs(q.y)>a.w+34.) continue;
    float r = min(e[i].x, min(a.z, a.w)), A = e[i].y;
    vec2 d = abs(q)-a.zw+r;
    float s = length(max(d, 0.))+min(max(d.x, d.y), 0.)-r;
    float sch = smoothstep(26., 0., s-0.)*.35*A;
    if (s>0.) {
      zus -= sch*.0;
      dunkel = max(dunkel, sch*step(0., s)*.55);
      continue;
    }
    vec2 n = d.x>0. && d.y>0. ? normalize(d)*sign(q) : (d.x>d.y ? vec2(sign(q.x), 0.) : vec2(0., sign(q.y)));
    float br = min(min(a.z, a.w)*.9, 30.), z = clamp(1.+s/br, 0., 1.), bieg = 1.-sqrt(max(0., 1.-z*z));
    u += vec2(-n.x, n.y)*bieg*br*1.5/gr*A;
    in_ = max(in_, A);
    milch = mix(milch, mix(e[i].w, 0., smoothstep(.55, 1., z)), A);
    dunkel = e[i].z*A;
    float ka = smoothstep(-1.6, -.4, s)*smoothstep(.0, -.5, s);
    vec2 lr = normalize(vec2(-.55, -.83));
    float f = dot(n, lr);
    zus += A*(ka*(vec3(1.)*pow(abs(f), 2.5)*(f>0. ? .95 : .5)+.10)+vec3(1.)*.10*smoothstep(.6, 1., z)*max(f, 0.)+licht*.16*smoothstep(.6, 1., z)*max(-f, 0.));
  }
  vec3 c = bild(u);
  vec3 lo = texture2D(l, u).rgb;
  if (milch>0.) c = mix(c, texture2D(w, u).rgb*.8+c*.2, milch);
  c += lo*leucht*mix(1., .5, in_);
  c *= 1.-max(dunkel, 0.);
  c = mix(c, vec3(.90), max(-dunkel, 0.));
  c += zus;
  vec2 q = v-.5;
  c *= 1.-dot(q, q)*.55*(1.-in_);
  c += licht*blitz;
  c = ton(c);
  c = pow(max(c, 0.), vec3(1./2.2));
  c += (zuf(gl_FragCoord.xy+fract(zeit)*113.)-.5)*.022;
  gl_FragColor = vec4(c, 1.);
}
`,
      this.u,
    );
  }
  groesse(b, h) {
    for (const z of [...this.runter, ...this.hoch]) z.dispose();
    this.runter = [];
    this.hoch = [];
    for (let i = 1; i <= 6; i++) {
      this.runter.push(ziel(b / 2 ** i, h / 2 ** i));
      if (i < 6) this.hoch.push(ziel(b / 2 ** i, h / 2 ** i));
    }
    this.weich = [ziel(b / 4, h / 4), ziel(b / 8, h / 8)];
  }
  mal(bild, aus) {
    const { voll, mRunter: R, mHoch: H, runter: a, hoch: o } = this;
    let q = bild;
    const setz = (t, s) => {
      R.uniforms.t.value = t.texture;
      R.uniforms.d.value.set(1 / t.width, 1 / t.height);
      R.uniforms.s.value = s;
    };
    setz(bild, 0);
    voll.mal(R, this.weich[0]);
    setz(this.weich[0], 0);
    voll.mal(R, this.weich[1]);
    for (let i = 0; i < 6; i++) {
      setz(q, i ? 0 : 0.95);
      voll.mal(R, a[i]);
      q = a[i];
    }
    for (let i = 4; i >= 0; i--) {
      H.uniforms.t.value = q.texture;
      H.uniforms.g.value = a[i].texture;
      H.uniforms.d.value.set(1 / q.width, 1 / q.height);
      voll.mal(H, o[i]);
      q = o[i];
    }
    this.u.t.value = bild.texture;
    this.u.l.value = o[0].texture;
    this.u.w.value = this.weich[1].texture;
    voll.mal(this.mEnde, aus);
  }
}
