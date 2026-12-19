// Verlet rope: a light string of points hanging from a fixed anchor, with a heavy bulb at the end.
export type V = { x: number; y: number };
type P = { x: number; y: number; px: number; py: number; inv: number };

export class Rope {
  pts: P[] = [];
  segs: number; // number of string segments (anchor -> socket)
  capLen: number; // socket top -> bulb centre (rigid)
  pinnedBulb: V | null = null; // when set, the bulb is held here (intro hold / dragging)
  bulbDamping = 0; // per second

  constructor(anchor: V, length: number, capLen: number, angle: number, segs = 22) {
    this.segs = segs;
    this.capLen = capLen;
    const total = length;
    for (let i = 0; i <= segs + 1; i++) {
      const d = i <= segs ? ((total - capLen) * i) / segs : total;
      const x = anchor.x + Math.sin(angle) * d;
      const y = anchor.y + Math.cos(angle) * d;
      this.pts.push({ x, y, px: x, py: y, inv: i === 0 ? 0 : i === segs + 1 ? 0.03 : 1 });
    }
  }

  get bulb() { return this.pts[this.pts.length - 1]; }
  get socket() { return this.pts[this.pts.length - 2]; }

  step(dt: number, anchor: V, length: number, gravity: number) {
    const H = 1 / 240;
    const n = Math.max(1, Math.min(10, Math.round(dt / H)));
    const segLen = (length - this.capLen) / this.segs;
    for (let s = 0; s < n; s++) {
      const a = this.pts[0];
      a.x = a.px = anchor.x; a.y = a.py = anchor.y;
      // integrate
      for (let i = 1; i < this.pts.length; i++) {
        const p = this.pts[i];
        const isBulb = i === this.pts.length - 1;
        if (isBulb && this.pinnedBulb) {
          p.px = p.x; p.py = p.y;
          p.x = this.pinnedBulb.x; p.y = this.pinnedBulb.y;
          continue;
        }
        const damp = isBulb ? 1 - this.bulbDamping * H : 0.985;
        const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + gravity * H * H;
      }
      // constraints: string segments can go slack but not stretch; the bulb cap is rigid
      for (let it = 0; it < 30; it++) {
        for (let i = 0; i < this.pts.length - 1; i++) {
          const p = this.pts[i], q = this.pts[i + 1];
          const rigid = i === this.pts.length - 2;
          const target = rigid ? this.capLen : segLen;
          const dx = q.x - p.x, dy = q.y - p.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          if (!rigid && d <= target) continue;
          const ip = p.inv, iq = this.pinnedBulb && i + 1 === this.pts.length - 1 ? 0 : q.inv;
          const w = ip + iq;
          if (!w) continue;
          const k = (d - target) / d / w;
          p.x += dx * k * ip; p.y += dy * k * ip;
          q.x -= dx * k * iq; q.y -= dy * k * iq;
        }
      }
    }
  }

  // Bulb velocity in px/s
  bulbVelocity(): V {
    const b = this.bulb;
    return { x: (b.x - b.px) * 240, y: (b.y - b.py) * 240 };
  }

  scaleBulbVelocity(k: number) {
    const b = this.bulb;
    b.px = b.x - (b.x - b.px) * k;
    b.py = b.y - (b.y - b.py) * k;
  }

  maxSpeed() {
    let m = 0;
    for (const p of this.pts) m = Math.max(m, Math.hypot(p.x - p.px, p.y - p.py));
    return m;
  }
}
