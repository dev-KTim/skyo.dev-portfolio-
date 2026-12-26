// Der Glaskörper. Kugel wird exakt gerechnet, die Projektkörper als Abstandsfeld durchlaufen (Eintritt, höchstens eine innere Spiegelung, Austritt je Farbe).
// Was hinter dem Glas liegt, kommt aus zwei Bildern: uB = dieselbe Szene in "Glas-Fassung" (Fenster um den Körper), uC = nächster Raum (für den Flug hindurch).
import { GEMEINSAM } from './shader.js';
export const GLAS = {
  v: `
varying vec2 vS;
uniform vec4 uKasten;
void main() {
  vec2 p = mix(uKasten.xy, uKasten.zw, position.xy*.5+.5);
  vS = p;
  gl_Position = vec4(p*2.-1., 0., 1.);
}
`,
  f:
    GEMEINSAM +
    `
varying vec2 vS;
uniform sampler2D uB, uC, uNeu;
uniform mat4 uInv, uVPB;
uniform mat3 uDreh;
uniform vec3 uMitte;
uniform float uR, uForm, uRund, uNaechst, uDurch, uEbene, uFilmN, uFilmH, uFlug;
uniform vec3 uLichtN;
uniform float uBrech, uSaum;
uniform vec4 uBlase[5];
float smin(float a, float b, float k) {
  float h = max(k-abs(a-b), 0.)/k;
  return min(a, b)-h*h*k*.25;
}

float strich(vec2 p, vec2 a, vec2 b) {
  vec2 q = p-a, w = b-a;
  return length(q-w*clamp(dot(q, w)/dot(w, w), 0., 1.));
}

float dick(float d, float z, float h, float r) {
  vec2 w = vec2(d+r, abs(z)-h+r);
  return min(max(w.x, w.y), 0.)+length(max(w, 0.))-r;
}

float form(vec3 p) {
  if (uForm<.5) return length(p)-1.;
  if (uForm<1.5) {
    vec3 d = abs(p)-.70+.20;
    return length(max(d, 0.))+min(max(d.x, max(d.y, d.z)), 0.)-.20;
  }
  if (uForm<2.5) {
    float k = strich(vec2(abs(p.x), abs(p.y)), vec2(1.0, 0.), vec2(.50, .52)), s = strich(p.xy, vec2(-.15, -.60), vec2(.15, .60));
    return length(vec2(min(k, s), p.z*.8))-.185;
  }  // </>
  if (uForm<3.5) {
    vec3 a = abs(p);
    float k = max(a.x*.866+a.z*.5, a.z);
    float m = max(k-.56, (k*.86+a.y*.62)-.80);
    return m*.92-.02;
  }
  if (uForm<4.5) {
    vec3 d = abs(p)-vec3(.56, 1.0, .17)+.16;
    vec2 e = abs(p.xy)-vec2(.56, 1.)+.24;
    float r = length(max(e, 0.))+min(max(e.x, e.y), 0.)-.24;
    return dick(r, p.z, .19, .12);
  }
  if (uForm>5.5) {
    vec3 d = abs(p+vec3(0., .36, 0.))-vec3(.66, .52, .30)+.16;
    float k = length(max(d, 0.))+min(max(d.x, max(d.y, d.z)), 0.)-.16;
    float y = p.y-.42, b = length(vec2((y>0. ? length(vec2(p.x, y)) : abs(p.x))-.40, p.z))-.125;
    if (p.y<-.1) b = max(b, -p.y-.1);
    float l = max(length(p.xy+vec2(0., .28))-.12, -1.);
    l = min(l, strich(p.xy, vec2(0., -.30), vec2(0., -.58))-.055);
    return max(smin(k, b, .05), -dick(l, abs(p.z)-.30, .10, .03));
  }  // Vorhängeschloss
  vec2 q = p.xy-vec2(0., .40);  // Fragezeichen: Bogen, Hals, Punkt
  float w = atan(q.y, q.x), b = w>-1.5708 && w<2.75 ? abs(length(q)-.44) : min(length(q-.44*vec2(cos(2.75), sin(2.75))), length(q-vec2(0., -.44)));
  float s = min(b, strich(p.xy, vec2(0., -.04), vec2(0., -.34)));
  return min(length(vec2(s, p.z*.8))-.185, length(p-vec3(0., -.82, 0.))-.215);
}

float karte(vec3 p) {
  float d = form(p);
  if (uRund>.001) d = mix(d, length(p)-1., uRund);
  return d;
}

vec3 senk(vec3 p) {
  vec2 e = vec2(.0025, -.0025);
  return normalize(e.xyy*karte(p+e.xyy)+e.yyx*karte(p+e.yyx)+e.yxy*karte(p+e.yxy)+e.xxx*karte(p+e.xxx));
}

vec3 dahinter(vec3 o, vec3 d, vec2 s, int f) {  // o,d in Weltkoordinaten
  vec3 heim = studio(d, .10)*.8+klein(d.xy*.4+.5)*.55;
  vec3 c = heim;
  if (d.z<-.03) {
    float t = (uEbene-o.z)/d.z;
    vec3 q = o+d*t;
    vec4 b = uVPB*vec4(q, 1.);
    vec2 u = b.xy/b.w*.5+.5;
    vec2 r = smoothstep(vec2(-.02), vec2(.03), u)*smoothstep(vec2(1.02), vec2(.97), u);
    vec3 fern = wand(q.xy)*.8;
    c = mix(mix(fern, texture2D(uB, clamp(u, 0., 1.)).rgb, r.x*r.y), heim, smoothstep(-.22, -.03, d.z));
  }
  if (uNaechst>.001) {
    vec2 v = .5+d.xy/max(-d.z, .35)*vec2(.62*uHalb.y/uHalb.x, .62);
    v = mix(v, s, uDurch);
    vec3 z = texture2D(uC, spiegel(v)).rgb;
    if (uFlug<.999) {
      vec2 k = (s-.5)*vec2(uHalb.x/uHalb.y, 1.);
      float r = length(k)+1e-4, w = 1.-uFlug, ph = r*15.-uFlug*26.;
      float ri = sin(ph+.55*sin(ph));
      vec2 kn = k/r;
      float bieg = ri*.085*w*(.85+.15*float(f));
      vec2 u = k*(.62+.5*uFlug)+kn*bieg+d.xy*.22*w;
      vec2 ziel = spiegel(u*vec2(.95, .54)+vec2(.5, .52));
      vec3 q = (uFilmN>5.5 ? lin(textureLod(uNeu, ziel, 0.).rgb) : film(uFilmN, ziel))*uFilmH*1.25;
      q *= .82+.30*ri*w;
      q += mix(vec3(1.), uLichtN, .45)*(1.5*pow(max(sin(ph-.30*float(f)+.55*sin(ph)), 0.), 26.)*w*smoothstep(.08, .5, r));
      float loch = (uFlug-.44)*2.6, ra = loch-r-.012*float(f);
      z = mix(q, z, smoothstep(-.05, .05, ra))+uLichtN*1.3*exp(-ra*ra*900.)*smoothstep(.12, .55, loch);
    }
    c = mix(c, z, uNaechst);
  }
  return c;
}

// Lichtbrechung der Kugel: Strahl je Pixel, Eintritt, Austritt, je Farbe eine eigene Brechzahl
void main() {
  vec4 a = uInv*vec4(vS*2.-1., -1., 1.), b = uInv*vec4(vS*2.-1., 1., 1.);
  vec3 ro = a.xyz/a.w, rd = normalize(b.xyz/b.w-ro);
  vec3 o = transpose(uDreh)*(ro-uMitte)/uR, d = transpose(uDreh)*rd;
  float gr = uForm<.5 || uRund>.999 ? 1. : 1.28;
  float B = dot(o, d), C = dot(o, o)-gr*gr, H = B*B-C;
  float kante = 1.;
  if (H<0.) {
    gl_FragColor = vec4(0.);
    return;
  }
  float t = max(-B-sqrt(H), 0.);
  vec3 p, n;
  bool kugel = uForm<.5 || uRund>.999;
  float px = length(ro-uMitte)/uR*fwidth(vS.y)*.55;
  if (kugel) {  // Kugel: Schnittpunkt direkt aus der quadratischen Gleichung
    p = o+d*t;
    n = normalize(p);
    kante = smoothstep(0., 1., (1.-sqrt(max(dot(o, o)-B*B, 0.)))/px);
  } else {  // andere Körper: Schritt für Schritt durchs Abstandsfeld
    bool da = false;
    float ende = -B+sqrt(H);
    for (int i = 0; i<56; i++) {
      float k = karte(o+d*t);
      if (k<.0012) {
        da = true;
        break;
      }
      t += k;
      if (t>ende) break;
    }
    if (!da) {
      gl_FragColor = vec4(0.);
      return;
    }
    p = o+d*t;
    n = senk(p);
  }
  // Fresnel: am Rand spiegelt Glas stärker
  float nv = max(dot(-d, n), 0.), F = .04+.96*pow(1.-nv, 4.6);
  vec3 rw = uDreh*reflect(d, n);
  float weg = 0.;
  float dichte = max(1.0001, kugel ? uBrech : uBrech+.264), sb = kugel ? 1. : 3.4;
  vec3 g = refract(d, n, 1./dichte), x = p, m;
  if (kugel) {
    weg = -2.*dot(g, p);
    x = p+g*weg;
    m = -normalize(x);
  } else {
    for (int s = 0; s<2; s++) {
      float u = .02;
      for (int i = 0; i<30; i++) {
        float k = -karte(x+g*u);
        if (k<.0015 && i>0) break;
        u += max(k, .006);
        if (u>3.) break;
      }
      x += g*u;
      weg += u;
      m = -senk(x);
      if (s == 0 && dot(refract(g, m, dichte+.01), refract(g, m, dichte+.01))<.01) g = reflect(g, m);
      else break;
    }
  }
  vec3 c;
  vec3 W = uMitte+uDreh*x*uR;
  for (int f = 0; f<3; f++) {  // Rot, Grün, Blau brechen verschieden stark: Farbsaum
    float e = max(1.0001, dichte+(f == 0 ? -.014 : (f == 1 ? 0. : .018))*uSaum*sb);
    vec3 h = kugel ? refract(refract(d, n, 1./e), m, e) : refract(g, m, e);
    if (dot(h, h)<.01) h = reflect(g, m);
    if (kugel) {
      vec3 g2 = refract(d, n, 1./e);
      vec3 x2 = p-2.*dot(g2, p)*g2;
      h = refract(g2, -x2, e);
      if (dot(h, h)<.01) h = g2;
      W = uMitte+uDreh*x2*uR;
    }
    vec3 q = dahinter(W, uDreh*h, vS, f);
    c[f] = f == 0 ? q.r : (f == 1 ? q.g : q.b);
  }
  float ruhe = 1.-smoothstep(.0, .30, uDurch);
  c *= mix(vec3(1.), exp(-(vec3(1.)-normalize(uLicht+.12)*1.1)*weg*(kugel ? .05 : uForm>3.5 && uForm<4.5 ? .85 : .26)), ruhe);
  if (!kugel && uForm>3.5 && uForm<4.5) c = mix(c, c*vec3(.30, .50, 1.)+vec3(.0, .02, .07), ruhe);  // blaues Glas, sonst geht die Scheibe vor hellem Film unter
  if (!kugel && uForm>1.5 && uForm<2.5) c = mix(c, c*.5+uLicht*(.05+.16*nv*nv), ruhe);
  vec3 r = studio(rw, .015)+klein(rw.xy*.35+.5)*.18;
  c = mix(c, r, F*.9*ruhe);
  c += studio(rw, .01)*.05*ruhe;
  vec3 nw = uDreh*n;
  float rand = pow(1.-nv, 3.);
  c += ruhe*rand*(vec3(1.)*pow(max(dot(nw, -uL), 0.), 2.)*1.0+uLicht*pow(max(dot(nw, normalize(vec3(uL.xy, .1))), 0.), 2.)*2.2);
  float bo = max(dot(nw, normalize(vec3(uL.xy*1., -.15))), 0.);
  c += ruhe*uLicht*pow(bo, 6.)*.55*(1.-rand);  // Licht sammelt sich an der abgewandten Seite
  if (kugel && uForm<.5) for (int i = 0; i<5; i++) {
    vec3 q = uBlase[i].xyz-p;
    float l = dot(q, g);
    vec3 e = q-g*l;
    float w = length(e)/uBlase[i].w;
    if (w<1. && l>0.) {
      c = mix(c, c*.6+vec3(.9)*smoothstep(.6, 1., w)*smoothstep(1., .86, w), .75*ruhe);
      c += ruhe*1.6*smoothstep(.32, .0, length(e/uBlase[i].w-vec3(-.3, .3, .2)));
    }
  }
  if (uDraht>.5) {
    vec2 w;
    if (kugel) {
      w = vec2(atan(p.z, p.x)*3.8197, asin(clamp(p.y, -1., 1.))*3.8197);
    } else w = vec2((abs(n.x)>.6 ? p.z : p.x), (abs(n.y)>.6 ? p.z : p.y))*7.;
    vec2 fw = max(fwidth(w), 1e-4);
    fw = min(fw, vec2(.5));
    vec2 l = abs(fract(w)-.5);
    l = smoothstep(.5-fw*1.7, vec2(.5)-fw*.5, l);
    c = mix(c, c*.35+uLicht*1.6, max(l.x, l.y)*ruhe);
  }
  gl_FragColor = vec4(c, kante);
}
`,
};
// Weg eines Punkts im Glas bei Drehung: siehe physik.js (Rollen)
