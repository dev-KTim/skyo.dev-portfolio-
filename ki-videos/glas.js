// Glaskugel: verfolgt je Bildpunkt einen Lichtstrahl durch die Kugel auf das Blatt darunter (Snellius, je Farbe eine Brechzahl).
const PUNKT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const BILD = `precision highp float;
uniform sampler2D t,i;uniform vec2 g;uniform vec3 k;uniform vec3 grund;uniform float hell,innen;uniform vec4 b[6];
vec2 treffer(vec2 p,float n){
  vec3 o=vec3(p,sqrt(max(0.,1.-dot(p,p)))),a=refract(vec3(0.,0.,-1.),o,1./n),e=o-2.*dot(o,a)*a,c=refract(a,-e,n);
  return e.xy+c.xy*((1.+e.z)/max(-c.z,.06));
}
vec4 blatt(vec2 q){return texture2D(t,q/g);}
vec3 unten(vec2 q){
  if(innen>.5){vec2 u=q/3.+.5;return texture2D(i,clamp(u,.002,.998)).rgb;}
  vec4 s=blatt(k.xy+q*k.z);return s.rgb+grund*(1.-s.a);
}
float kasten(vec2 p,vec2 m,vec2 h,float w){vec2 d=abs(p-m)-h;return smoothstep(w,-w,max(d.x,d.y));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,g.y-gl_FragCoord.y),p=(px-k.xy)/k.z;float d=length(p);
  vec4 s=blatt(px);
  float sch=hell*(.42*smoothstep(1.45,.55,length(p-vec2(.24,.34)))+.2*smoothstep(1.12,.92,length(p-vec2(.03,.05))));
  vec2 kp=p-vec2(.52,.74);float ka=exp(-dot(kp,kp)*7.);                       // Brennfleck: gebündeltes Licht neben der Kugel
  float rand=smoothstep(0.,.5*k.z,min(min(px.x,g.x-px.x),min(px.y,g.y-px.y))); // Schatten und Schein laufen am Blattrand aus statt abzubrechen
  sch*=(1.-.8*ka)*rand;
  vec4 f=vec4(s.rgb*(1.-sch),s.a+(1.-s.a)*sch);
  f.rgb+=mix(vec3(.34,.13,.05),vec3(.16,.12,.05),hell)*ka*rand*step(1.,d);
  if(d<1.02){
    vec2 q=p*min(1.,.999/max(d,1e-4));float z=sqrt(max(0.,1.-dot(q,q)));
    vec3 c=vec3(unten(treffer(q,mix(1.29,1.155,innen))).r,unten(treffer(q,mix(1.32,1.16,innen))).g,unten(treffer(q,mix(1.36,1.166,innen))).b); // mit Text in der Kugel: dünneres Glas, damit man ihn lesen kann
    float F=.04+.96*pow(1.-z,4.2);vec3 r=vec3(2.*z*q,2.*z*z-1.);vec2 u=r.xy/(1.3+r.z);
    vec3 luft=mix(mix(vec3(.02),vec3(.30,.31,.36),smoothstep(.5,-.9,u.y)),vec3(.97,.955,.92),hell);
    luft+=mix(vec3(.95,.36,.16),vec3(.25,.1,.02),hell)*smoothstep(.1,1.,dot(u,vec2(.62,.7)));
    c*=mix(vec3(1.),vec3(.80,.79,.77),hell*smoothstep(.55,1.,d));
    c+=(1.-hell)*(vec3(.075,.08,.095)*smoothstep(.2,1.,d)+vec3(.30,.11,.045)*pow(max(dot(q,vec2(.62,.78)),0.),5.));
    c=mix(c,luft,F*.82);
    float fen=kasten(u,vec2(-.34,-.42),vec2(.135,.17),.018)*(1.-.75*kasten(u,vec2(-.34,-.42),vec2(.009,.3),.006))*(1.-.75*kasten(u,vec2(-.34,-.40),vec2(.3,.009),.006));
    c+=fen*vec3(.92,.94,1.)*mix(.55,.8,hell);
    c+=kasten(u,vec2(.60,-.12),vec2(.018,.30),.02)*mix(vec3(1.,.55,.32),vec3(1.),hell)*.6;
    float l=dot(q/max(d,.01),normalize(vec2(-.6,-.8)));
    c+=smoothstep(.93,.995,d)*(vec3(.95,.97,1.)*pow(max(l,0.),3.)*.8+vec3(1.,.45,.22)*pow(max(-l,0.),3.)*mix(.95,.35,hell));
    for(int n=0;n<6;n++){                                                    // Luftblasen im Glas, sie drehen sich beim Rollen mit
      float a=length(q*.94-b[n].xy)/b[n].w,v=.35+.65*smoothstep(-.8,.6,b[n].z);
      c+=v*(vec3(.55)*smoothstep(1.,.75,a)*smoothstep(.45,.95,a)*mix(1.,-.55,hell)+vec3(.9)*smoothstep(.5,.0,length(q*.94-b[n].xy+b[n].w*.35)/b[n].w));
    }
    f=mix(f,vec4(c,1.),smoothstep(1.,1.-2.2/k.z,d));
  }
  gl_FragColor=f;
}`;
export class Glas {
  constructor(c, {hell = false, grund = [0.039, 0.039, 0.039]} = {}) {
    const gl = this.gl = c.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false}); this.c = c; if (!gl) return;
    const bau = (a, s) => { const x = gl.createShader(a); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
    gl.attachShader(p, bau(gl.VERTEX_SHADER, PUNKT)); gl.attachShader(p, bau(gl.FRAGMENT_SHADER, BILD)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.gl = null; return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['t', 'i', 'g', 'k', 'grund', 'hell', 'innen', 'b'].map((n) => [n, gl.getUniformLocation(p, n)]));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const e of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.uniform1i(this.u.t, 0); gl.uniform1i(this.u.i, 1); gl.uniform1f(this.u.hell, hell ? 1 : 0); gl.uniform3fv(this.u.grund, grund);
    this.blasen = [[0.3, 0.2, 0.5, 0.05], [-0.42, 0.3, 0.1, 0.034], [0.1, -0.5, -0.3, 0.06], [-0.2, -0.28, 0.6, 0.026], [0.55, -0.16, -0.25, 0.04], [-0.5, -0.2, -0.45, 0.045]];
  }
  lade(bild, einheit = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + einheit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild); }
  rolle(dx, dy, r) { // Drehung um die Achse quer zur Laufrichtung
    const l = Math.hypot(dx, dy); if (l < 1e-4) return; const w = l / r, ax = -dy / l, ay = dx / l, c = Math.cos(w), s = Math.sin(w);
    for (const b of this.blasen) { const [x, y, z] = b, k = (ax * x + ay * y) * (1 - c); b[0] = x * c + ay * z * s + ax * k; b[1] = y * c - ax * z * s + ay * k; b[2] = z * c + (ax * y - ay * x) * s; }
  }
  mal(x, y, r, innen = false) {
    const {gl, u, c} = this; gl.viewport(0, 0, c.width, c.height); gl.uniform2f(u.g, c.width, c.height); gl.uniform3f(u.k, x, y, r); gl.uniform1f(u.innen, innen ? 1 : 0); gl.uniform4fv(u.b, this.blasen.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
