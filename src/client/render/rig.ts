import { type Ctx, isoX, isoY, shade } from './iso.ts';

/**
 * A box model that can face any direction. Only the two sides turned toward
 * the viewer are drawn, shaded by where they point, so cars can spin.
 * Local axes: l runs along the heading, w to its right, h up.
 */
export class Rig {
  private readonly cos: number;
  private readonly sin: number;
  constructor(
    readonly c: Ctx,
    readonly x: number,
    readonly y: number,
    readonly z: number,
    a: number,
    /** Nose up or down and roll, radians, for tumbling. */
    private readonly pitch = 0,
  ) {
    this.cos = Math.cos(a);
    this.sin = Math.sin(a);
  }

  pt(l: number, w: number, h: number): [number, number] {
    const up = h + l * Math.sin(this.pitch);
    const ll = l * Math.cos(this.pitch);
    const x = this.x + ll * this.cos - w * this.sin;
    const y = this.y + ll * this.sin + w * this.cos;
    return [isoX(x, y), isoY(x, y, this.z + up)];
  }

  /** Is a side with this outward direction turned toward the viewer? */
  faces(nl: number, nw: number): boolean {
    return nl * this.cos - nw * this.sin + nl * this.sin + nw * this.cos > 0.02;
  }
  /** Sides pointing right on screen are in shade, as on every building. */
  private lit(nl: number, nw: number): number {
    const sx = nl * this.cos - nw * this.sin - (nl * this.sin + nw * this.cos);
    return -0.13 - sx * 0.13;
  }

  quad(color: string, a: [number, number, number], b: [number, number, number], c2: [number, number, number], d: [number, number, number]): void {
    const { c } = this;
    c.beginPath();
    c.moveTo(...this.pt(...a));
    c.lineTo(...this.pt(...b));
    c.lineTo(...this.pt(...c2));
    c.lineTo(...this.pt(...d));
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 0.02;
    c.stroke();
  }
  /** A rectangle on the side whose outward normal is (nl, nw). u runs along it. */
  panel(color: string, side: 'front' | 'back' | 'left' | 'right', at: number, u0: number, u1: number, h0: number, h1: number): void {
    const [nl, nw] = side === 'front' ? [1, 0] : side === 'back' ? [-1, 0] : side === 'left' ? [0, -1] : [0, 1];
    if (!this.faces(nl!, nw!)) return;
    const col = shade(color, this.lit(nl!, nw!) * 0.6);
    if (nl) this.quad(col, [at, u0, h0], [at, u1, h0], [at, u1, h1], [at, u0, h1]);
    else this.quad(col, [u0, at, h0], [u1, at, h0], [u1, at, h1], [u0, at, h1]);
  }
  box(color: string, l0: number, l1: number, w0: number, w1: number, h0: number, h1: number, top = shade(color, 0.2)): void {
    if (this.faces(-1, 0)) this.quad(shade(color, this.lit(-1, 0)), [l0, w0, h0], [l0, w1, h0], [l0, w1, h1], [l0, w0, h1]);
    if (this.faces(1, 0)) this.quad(shade(color, this.lit(1, 0)), [l1, w0, h0], [l1, w1, h0], [l1, w1, h1], [l1, w0, h1]);
    if (this.faces(0, -1)) this.quad(shade(color, this.lit(0, -1)), [l0, w0, h0], [l1, w0, h0], [l1, w0, h1], [l0, w0, h1]);
    if (this.faces(0, 1)) this.quad(shade(color, this.lit(0, 1)), [l0, w1, h0], [l1, w1, h0], [l1, w1, h1], [l0, w1, h1]);
    this.quad(top, [l0, w0, h1], [l1, w0, h1], [l1, w1, h1], [l0, w1, h1]);
  }
  wheel(l: number, w: number, r: number): void {
    const side = w > 0 ? 1 : -1;
    if (!this.faces(0, side)) return;
    const { c } = this;
    const ring = (k: number, color: string) => {
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const p = this.pt(l + Math.cos(a) * r * k, w + side * 0.01, r * 0.95 + Math.sin(a) * r * k);
        if (i) c.lineTo(...p);
        else c.moveTo(...p);
      }
      c.fillStyle = color;
      c.fill();
    };
    ring(1, '#131c38');
    ring(0.45, '#b9c3e6');
  }
}
