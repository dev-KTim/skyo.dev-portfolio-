// Gemeinsame GLSL-Teile und die Materialien der Räume (Wand, Filmtafel, Buchstaben).
export const GEMEINSAM = `
precision highp float;
uniform float uZeit;
uniform vec3 uAuge, uLicht, uFarbe, uBoden, uL;
uniform vec4 uKugel;
uniform vec4 uTafel;
uniform vec2 uHalb;
uniform vec4 uFeld;
uniform sampler2D uKlein, uKaus;
uniform float uWand, uGlasig, uLack, uHellboden, uHell, uKugelDa, uDicke;
uniform sampler2D f0, f1, f2, f3, f4, f5, f6, uCodeT;
uniform float uCode, uDraht;
uniform vec2 uRaster;
uniform float uFilm, uFilm2, uWechsel;
uniform vec2 uFilmM;
uniform float uSchleier;
vec3 lin(vec3 c) {
  return c*c*(c*.305306+.682171)+c*.012523;
}

float zahm(float n) {
  return abs(n-4.)<.5 ? .55 : 1.;
}

// helle Oberflächen dämpfen, sonst brennt die Kugel aus
vec3 film(float n, vec2 u) {
  vec3 c;
  if (n<.5) c = textureLod(f0, u, 0.).rgb;
  else if (n<1.5) c = textureLod(f1, u, 0.).rgb;
  else if (n<2.5) c = textureLod(f2, u, 0.).rgb;
  else if (n<3.5) c = textureLod(f3, u, 0.).rgb;
  else if (n<4.5) c = textureLod(f4, u, 0.).rgb;
  else if (n<5.5) c = textureLod(f5, u, 0.).rgb;
  else c = textureLod(f6, u, 0.).rgb;
  return lin(c);
}

vec2 spiegel(vec2 u) {
  return 1.-abs(mod(u, 2.)-1.);
}

// Die andere Welt: auf der Startwand sechs Felder mit je einem Bild, im Projekt das Bild selbst (außerhalb gespiegelt weitergeführt)
vec3 wand(vec2 p) {
  if (uCode>.5 && uGlasig>.5) return lin(texture2D(uCodeT, spiegel(p/uHalb*.5+.5)).rgb)*1.25+uLicht*.012;
  if (uWand<.5 && uGlasig>.5) {
    vec2 q = (p-uFilmM)/uKugel.w;
    vec2 u = q/vec2(1.55, 2.76)+vec2(.5, .56);
    float w = smoothstep(-.12, .12, uWechsel*5.4-2.7-q.x-q.y*.35);
    vec3 a = film(uFilm, spiegel(u))*zahm(uFilm);
    return uWechsel>.999 ? a : mix(film(uFilm2, spiegel(u))*zahm(uFilm2), a, w)+uLicht*1.2*w*(1.-w);
  }
  if (uWand<.5) {
    vec2 g = (p/uHalb*.5+.5);
    g = spiegel(g)*uRaster;
    vec2 z = min(floor(g), uRaster-1.), u = g-z;
    float n = (uRaster.y-1.-z.y)*uRaster.x+z.x;
    vec2 feld = 2.*uHalb/uRaster;
    float a = feld.x/feld.y, v = 432./768.;
    u -= .5;
    if (a>v) u.y *= v/a;
    else u.x *= a/v;
    vec2 uu = u+vec2(.5, .56);
    vec3 c = film(n, uu);
    return c;
  }
  vec2 u = (p-uTafel.xy)/uTafel.zw*.5+.5;
  return film(uFilm, spiegel(u))*uHell;
}

vec3 klein(vec2 u) {
  u = u*vec2(8., 14.)-.5;
  vec2 i = floor(u), f = u-i;
  f = f*f*(3.-2.*f);
  return texture2D(uKlein, (i+f+.5)/vec2(8., 14.)).rgb;
}

float kasten(vec2 p, vec2 h, float r, float w) {
  vec2 d = abs(p)-h+r;
  return smoothstep(w, -w, length(max(d, 0.))+min(max(d.x, d.y), 0.)-r);
}

// Studio: Lichtwannen im dunklen Raum, dazu der Film als farbiges Licht von unten rechts
vec3 studio(vec3 d, float rauh) {
  vec3 c = vec3(.012);
  float w = .03+rauh;
  if (d.z>-.2) {
    vec2 u = d.xy/(1.05+d.z);
    c += vec3(1., .97, .93)*3.2*kasten(mat2(.94, .34, -.34, .94)*(u-vec2(-.42, .40)), vec2(.34, .10), .04, w);
    c += mix(vec3(1.), uLicht, .75)*2.2*kasten(mat2(.94, .34, -.34, .94)*(u-vec2(-.20, .66)), vec2(.42, .022), .02, w);
    c += uLicht*2.0*kasten(mat2(.80, -.6, .6, .80)*(u-vec2(.62, -.34)), vec2(.05, .40), .04, w*1.4);
    c += vec3(.55, .75, 1.)*1.1*kasten(u-vec2(.80, .30), vec2(.02, .28), .02, w);
  }
  c += uLicht*.10*smoothstep(.2, -1., d.z);
  return c;
}

// Licht der Kugel: Schatten und gebündeltes Licht aus der vorberechneten Karte
vec3 kugellicht(vec2 p, float z) {
  if (uKugelDa<.01) return vec3(1.);
  float r = uKugel.w;
  float ab = max(uKugel.z-r-z, 0.)/r;
  vec2 q = (p-uKugel.xy)/r-uL.xy/-uL.z*ab;
  q = q/(1.+ab*.35);
  vec2 u = (q-uFeld.xy)/uFeld.z*.5+.5;
  vec2 e = smoothstep(vec2(0.), vec2(.06), u)*smoothstep(vec2(1.), vec2(.94), u);
  vec3 k = texture2D(uKaus, clamp(u, 0., 1.)).rgb;
  k = min(k, vec3(3.2, 2.9, 2.6));
  k = mix(k, vec3(1.), smoothstep(.2, 1.6, ab));
  return mix(vec3(1.), k, e.x*e.y*uKugelDa);
}

float teich(vec2 p) {  // Lichtkegel: hell um die Kugel und oben links, zum Rand fast schwarz
  vec2 d = (p-uKugel.xy)/uHalb.y;
  vec2 m = p/uHalb;
  return mix(.07, 1.05, exp(-dot(d, d)*1.5))+mix(.22, .50, step(1., uHalb.x/uHalb.y))*exp(-dot(m-vec2(-.5, .8), m-vec2(-.5, .8))*1.9);
}

vec3 tafellicht(vec3 P, vec3 N) {
  if (uWand<.5) return vec3(0.);
  vec2 q = clamp(P.xy, uTafel.xy-uTafel.zw, uTafel.xy+uTafel.zw), d = q-P.xy;
  float l = length(d);
  vec3 c = klein(((q-uTafel.xy)/uTafel.zw*.5+.5));
  float n = max(dot(N, normalize(vec3(d, .35))), 0.);
  return uHell*min(c, vec3(.8))*(n*1.3+.10)*exp(-l*1.7);
}
`;
const NETZ = `
attribute vec2 pf, pd, nf, nd;
attribute float nr;
uniform sampler2D uStand;
uniform vec3 uFinger;
uniform float uZug;
varying vec3 vP, vN;
varying float vH, vNr, vNah, vGlut;
void main() {
  int i = int(nr+.5);
  vec4 a = texelFetch(uStand, ivec2(i, 0), 0), b = texelFetch(uStand, ivec2(i, 1), 0), m = texelFetch(uStand, ivec2(i, 2), 0);  // a: Versatz xyz + Stärke, b: Kippen x/y, Drehung, Größe
  vec2 h = mix(pd, pf, .9);
  vec2 k = (h-uKugel.xy)/uKugel.w;
  float r2 = dot(k, k), nah = exp(-r2*.75)*uKugelDa, f = exp(-dot(h-uFinger.xy, h-uFinger.xy)*1.6)*uFinger.z;
  float w = min(a.w+nah*.55+f*.28, 1.16);
  vec2 p = mix(pd, pf, w), n = normalize(mix(nd, nf, clamp(w, 0., 1.)));
  float ein = position.x, ho = position.y, sw = position.z;
  p -= n*ein;
  vec3 N = vec3(n*sw, sqrt(max(0., 1.-sw*sw)));
  float druck = -.48*exp(-r2*2.6)*uKugelDa+.20*exp(-(sqrt(r2)-1.05)*(sqrt(r2)-1.05)*7.)*uKugelDa+.10*f;
  float oben = smoothstep(0., uDicke, ho);
  vec3 q = vec3(p-m.xy, ho+druck*uKugel.w*.55*oben-uDicke*.5);
  q.xy *= b.w;
  q.z *= b.w;
  vec2 g = k*(2.*2.6*.48*exp(-r2*2.6)*uKugelDa)*.55;
  if (sw<.5) N = normalize(N+vec3(-g*.5, 0.));
  q.y *= 1.+uZug*.55;
  q.x *= 1.-uZug*.12;
  float cx = cos(b.x), sx = sin(b.x), cy = cos(b.y), sy = sin(b.y), cz = cos(b.z), sz = sin(b.z);
  mat3 M = mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.)*mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy)*mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx);
  vP = M*q+vec3(m.xy, uDicke*.5)+a.xyz;
  vN = M*N;
  vH = ho;
  vNr = nr;
  vGlut = m.z;
  vNah = nah;
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}
`;
export const BUCHSTABEN = {
  v: GEMEINSAM + NETZ,
  f:
    GEMEINSAM +
    `
varying vec3 vP, vN;
varying float vH, vNr, vNah, vGlut;
void main() {
  vec3 N = normalize(vN), V = normalize(uAuge-vP), R = reflect(-V, N);
  float nv = max(dot(N, V), 0.), F = pow(1.-nv, 5.);
  if (uDraht>.5) {
    gl_FragColor = vec4(uGlasig>.5 ? vec3(.02) : uFarbe*(.35+.9*smoothstep(0., uDicke, vH))+uLicht*.10, 1.);
    return;
  }
  if (uGlasig>.5 && uCode>.5) discard;  // Code-Ansicht: nichts steht zwischen Glas und Quelltext
  if (uGlasig>.5) {  // durch das Glas gesehen: Buchstaben sind selbst aus Glas, dahinter läuft der Film
    vec3 d = refract(-V, N, .72);
    float l = (vP.z+.15)/max(-d.z, .25);
    vec2 q = vP.xy+d.xy*l*.62;
    vec3 c;
    c.r = wand(q+N.xy*.05).r;
    c.g = wand(q).g;
    c.b = wand(q-N.xy*.05).b;
    float k = 1.-N.z*N.z;
    c = c*mix(1.18, .62, k)+studio(R, .02)*(.10+.75*k)+uLicht*.10*k;
    c *= .55+.45*smoothstep(0., uDicke, vH);
    gl_FragColor = vec4(c, 1.);
    return;
  }
  vec3 kl = kugellicht(vP.xy, vP.z);
  float te = teich(vP.xy), nl = max(dot(N, -uL), 0.), tief = smoothstep(-.05, uDicke, vH);
  vec3 zk = uKugel.xyz-vP;
  float dk = length(zk);
  vec3 vf = klein(vec2(.5)+N.xy*.3)*uKugelDa;
  vec3 a = mix(uFarbe, vec3(1., .125, .03), vGlut);  // getroffenes Werkzeug glüht orange
  vec3 c = a*(.030+.04*tief)+a*nl*1.6*mix(vec3(1.), uLicht, .10)*te*kl*mix(.35, 1., tief);
  c += (a*.8+.05*step(uLack, .5))*vf*max(dot(N, zk/dk), 0.)*1.25*exp(-max(dk-uKugel.w, 0.)*1.5/uKugel.w);
  c += (a*.9+.04)*tafellicht(vP, N)*(uHalb.x<uHalb.y ? .13 : .40);  // hochkant steht der Film direkt hinter der Schrift
  vec3 s = studio(R, .035+.05*(1.-uLack)*(1.-F));
  s = mix(s*(uFarbe*1.5+.12), s*(1.+1.6*(1.-min(uLack, 1.))), clamp(max(uLack, max(F, 1.-N.z*N.z)), 0., 1.));
  float f0 = mix(.11, .055, uLack);
  c += s*(f0+(1.-f0)*F)*mix(1.15, 1.5, uLack)*mix(.5, 1., te)*mix(vec3(1.), min(kl, 1.4), .55);
  if (uLack>1.5) {
    vec3 b = reflect(-V, normalize(N+.34*vec3(sin(vP.y*1.7+vP.x*.9+uZeit*.15), cos(vP.x*1.3-vP.y*.7), 0.)));
    c = c*.25+uFarbe*(studio(R, .03)*1.1+studio(b, .12)*.60+smoothstep(-.1, .7, b.y-b.x*.4)*.10*te+tafellicht(vP, N)*.9)*mix(vec3(1.), min(kl, 1.5), .8)*(.55+.6*te);
  } else if (uLack>.5) c += uBoden*(.006+.5*(1.-tief)*(1.-N.z))*te;  // schwarzer Lack nimmt die Farbe des Bodens an
  gl_FragColor = vec4(c*mix(.45, 1., smoothstep(-.02, uDicke*.8, vH)), 1.);
}
`,
};
export const WAND = {
  v:
    GEMEINSAM +
    `
varying vec3 vP;
void main() {
  vP = position;
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}
`,
  f:
    GEMEINSAM +
    `
uniform sampler2D uSchatten;
uniform mat4 uSV;
varying vec3 vP;
void main() {
  vec2 p = vP.xy;
  if (uGlasig>.5) {
    gl_FragColor = vec4(wand(p)*1.12, 1.);
    return;
  }
  vec4 s = uSV*vec4(p, 0., 1.);
  vec2 u = s.xy/s.w*.5+.5;
  float sch = texture2D(uSchatten, u).r, ao = texture2D(uSchatten, u).g;
  vec3 kl = kugellicht(p, 0.), V = normalize(uAuge-vP), R = reflect(-V, vec3(0., 0., 1.));
  float te = teich(p);
  vec3 c = uBoden*(uHellboden>.5 ? 1.5*min(te, .95)*mix(.16, 1., 1.-sch)*kl+.10 : te*(1.-.8*sch)*kl*1.6+.35);
  if (uWand<.5 && uHellboden<.5) c += wand(p)*.36*te*(1.-.6*sch);  // die Bilder schimmern in den Fugen
  c += tafellicht(vec3(p, 0.), vec3(0., 0., 1.))*.34*(1.-.5*sch);
  c += studio(R, .22)*.018*te;
  gl_FragColor = vec4(c*(1.-.55*ao), 1.);
}
`,
};
export const TAFEL = {
  v:
    GEMEINSAM +
    `
varying vec2 vU;
varying vec3 vP;
uniform float uAuf;
void main() {
  vU = position.xy;
  vP = vec3(uTafel.xy+position.xy*uTafel.zw, .10+(1.-uAuf)*2.5);
  vP.y += (1.-uAuf)*uHalb.y*1.6;
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}
`,
  f:
    GEMEINSAM +
    `
varying vec2 vU;
varying vec3 vP;
void main() {
  if (uCode>.5 && uGlasig>.5) discard;
  vec2 q = abs(vU)*uTafel.zw-uTafel.zw+.16;
  float d = length(max(q, 0.))+min(max(q.x, q.y), 0.)-.16;
  float a = smoothstep(.0, -.012, d);
  if (a<.01) discard;
  vec3 c = film(uFilm, vU*.5+.5)*uHell;
  c *= mix(1., .22, uSchleier*smoothstep(-.02, -.42, vU.y));
  if (uGlasig<.5) {
    vec3 kl = kugellicht(vP.xy, .1);
    c *= mix(vec3(1.), min(kl, 2.2), .5)*1.05;
    vec3 V = normalize(uAuge-vP);
    c += studio(reflect(-V, vec3(0., 0., 1.)), .05)*.035;
    c += vec3(1.)*.35*smoothstep(-.02, -.004, d)*smoothstep(-.4, 1., vU.y-vU.x*.4);
  }
  gl_FragColor = vec4(c, a);
}
`,
};
// flache Silhouette der Buchstaben, versetzt und weichgezeichnet = Schatten (r) und Raumdunkel (g) auf der Wand
export const SILHOUETTE = {
  v: BUCHSTABEN.v,
  f: `
precision highp float;
void main() {
  gl_FragColor = vec4(1.);
}
`,
};
