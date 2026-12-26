// Kugel (Masse, Schwung, Banden, Rollen) und Federn der Buchstaben. Fester Zeitschritt, damit Handy und Desktop gleich reagieren.
import { Quaternion, Vector3, Euler } from '../lib/three.module.min.js';
const A = new Vector3(),
  Q = new Quaternion(),
  E = new Euler();
export class Koerper {
  constructor(r) {
    this.r = r;
    this.x = 0;
    this.y = 0;
    this.z = r;
    this.vx = this.vy = this.vz = 0;
    this.q = new Quaternion();
    this.hand = null;
    this.heim = null;
    this.frei = 0;
    this.kipp = new Vector3();
    this.stoss = 0;
  }
  schritt(dt, t, w) {
    // w: {hx, hy, oben, kugel, treiben, g} – g = Schwerkraft, 1 ist normal
    const g = w.g ?? 1,
      haft = Math.min(1, g);
    if (this.hand) {
      const k = 260,
        d = 24;
      this.vx += (k * (this.hand.x - this.x) - d * this.vx) * dt;
      this.vy += (k * (this.hand.y - this.y) - d * this.vy) * dt;
      this.frei = 0;
    } else {
      this.frei += dt;
      const v = Math.hypot(this.vx, this.vy),
        br = Math.exp(-dt * (0.42 + 0.25 / (1 + v)) * (0.04 + 0.96 * g));
      this.vx *= br;
      this.vy *= br;
      const m = Math.min(1, Math.max(0, this.frei - (this.heim ? 0.9 : 3.5)) / 2);
      if (m > 0 && w.treiben && haft > 0.3) {
        const zx = this.heim ? this.heim.x + Math.sin(t * 0.5) * 0.1 : w.hx * 0.62 * Math.sin(t * 0.19 + this.phase),
          zy = this.heim ? this.heim.y + Math.sin(t * 0.7) * 0.08 : w.hy * 0.5 * Math.sin(t * 0.29 + this.phase * 1.7);
        const k = this.heim ? 5 : 0.5,
          d = this.heim ? 3.4 : 1;
        this.vx += (k * (zx - this.x) - d * this.vx) * dt * m;
        this.vy += (k * (zy - this.y) - d * this.vy) * dt * m;
      }
    }
    const dx = this.vx * dt,
      dy = this.vy * dt;
    this.x += dx;
    this.y += dy;
    const bx = Math.max(w.hx - this.r * 0.85, 0.1),
      by = Math.max(w.hy - this.r * 0.85, 0.1),
      e = 0.66 + 0.28 * (1 - haft); // Banden: der Bildschirmrand
    if (Math.abs(this.x) > bx) {
      this.x = Math.sign(this.x) * bx;
      if (this.vx * this.x > 0) {
        this.stoss = Math.max(this.stoss, Math.min(1, Math.abs(this.vx) / 12));
        this.vx *= -e;
      }
    }
    if (Math.abs(this.y) > by) {
      this.y = Math.sign(this.y) * by;
      if (this.vy * this.y > 0) {
        this.stoss = Math.max(this.stoss, Math.min(1, Math.abs(this.vy) / 12));
        this.vy *= -e;
      }
    }
    const ziel =
      w.oben +
      this.r * (w.kugel ? 0.93 : 1.02) +
      (this.hand ? 0.22 : 0) +
      (1 - haft) * (1.1 + Math.sin(t * 0.9) * 0.25) -
      Math.min(g - haft, 2) * this.r * 0.13;
    this.vz += (170 * (ziel - this.z) - 13 * this.vz) * dt;
    this.z += this.vz * dt;
    this.stoss *= Math.exp(-dt * 5);
    const l = Math.hypot(dx, dy);
    if (l > 1e-6) {
      A.set(-dy / l, dx / l, 0);
      Q.setFromAxisAngle(A, (l / this.r) * (w.kugel ? 1 : 0.8));
      this.q.premultiply(Q);
    }
    if (!w.kugel) {
      const s = Math.hypot(this.vx, this.vy),
        k = Math.exp(-s * 0.5) * (1 - Math.exp(-dt * 3.2));
      E.set(-0.22 + Math.sin(t * 0.6) * 0.12, 0.3 * Math.sin(t * 0.43) + this.neig, Math.sin(t * 0.5) * 0.08 - 0.1);
      Q.setFromEuler(E);
      this.q.slerp(Q, k);
    }
  }
}
Koerper.prototype.phase = 0;
Koerper.prototype.neig = 0.12;
export class Federn {
  constructor(felder) {
    this.f = felder.map((f) => ({ ...f, a: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0] }));
  } // z, kippX, kippY, Dreh, Stärke
  stupse(x, y, kraft) {
    for (const f of this.f) {
      const dx = f.x - x,
        dy = f.y - y,
        d = Math.hypot(dx, dy) / (f.h * 0.7),
        k = kraft * Math.exp(-d * d * 0.7);
      f.v[0] += 5 * k;
      f.v[1] += -dy * 5 * k;
      f.v[2] += dx * 5 * k;
      f.v[3] += (dx > 0 ? -1 : 1) * 1.6 * k;
      f.v[4] += 9 * k;
    }
  }
  schritt(dt, k, da, g = 1, t = 0) {
    const los = 1 - Math.min(1, g),
      druck = Math.min(2.4, Math.max(1, g));
    const tempo = Math.min(Math.hypot(k.vx, k.vy) / 9, 1.4);
    this.f.forEach((f, nr) => {
      const dx = (k.x - f.x) / (f.b * 0.5 + k.r * 0.7),
        dy = (k.y - f.y) / (f.h * 0.5 + k.r * 0.7),
        n = Math.exp(-(dx * dx + dy * dy) * 1.1) * da * (1 - los * 0.8) * druck,
        w = nr * 2.4 + t * 0.7,
        z = [
          -0.1 * n + los * (0.55 + 0.45 * Math.sin(w)),
          -dy * 0.52 * n + los * 0.35 * Math.sin(w * 0.8),
          dx * 0.52 * n + los * 0.35 * Math.cos(w * 0.9),
          (k.vx * dy - k.vy * dx) * 0.018 * n,
          0.1 * n + tempo * 0.25 * n,
        ],
        K = [150, 95, 95, 80, 110],
        D = [7, 5.2, 5.2, 5, 6];
      for (let i = 0; i < 5; i++) {
        f.v[i] += (K[i] * (z[i] - f.a[i]) - D[i] * f.v[i]) * dt;
        f.a[i] += f.v[i] * dt;
      }
    });
  }
}
