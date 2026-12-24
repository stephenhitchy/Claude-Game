/**
 * Isometric drawing helpers. A tile is 2 units wide by 1 unit tall on screen
 * at scale s; height z is measured in tiles and drawn at Z times s.
 */
export type Ctx = CanvasRenderingContext2D;
export const Z = 1.2;

export const isoX = (x: number, y: number): number => x - y;
export const isoY = (x: number, y: number, z = 0): number => (x + y) / 2 - z * Z;

/** Every colour in the city comes from here. */
export const INK = '#131c38';
export const PAL = {
  sky: '#22336a',
  skyLow: '#3b4a8c',
  walk: '#5668a3',
  walkLine: '#4b5c94',
  curb: '#8194cf',
  road: '#2c3866',
  roadLine: '#e9c46a',
  slabL: '#2a3768',
  slabR: '#1f2a54',
  lamp: '#ffc857',
  rose: '#ff5d8f',
  mint: '#6ff2cf',
  sky2: '#7cc7ff',
  windowOn: '#ffdf94',
  windowDim: '#e59a5a',
  windowOff: '#23305d',
} as const;

/** Darken (k < 0) or lighten (k > 0) a #rrggbb colour. Returns #rrggbb, so it nests. */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}

/** Draws in tile units; the caller has already scaled the context by s. */
export class Pen {
  constructor(readonly c: Ctx) {}

  poly(color: string, ...pts: Array<[number, number, number?]>): void {
    const { c } = this;
    c.beginPath();
    pts.forEach(([x, y, z], i) => {
      const px = isoX(x, y);
      const py = isoY(x, y, z ?? 0);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    c.closePath();
    c.fillStyle = color;
    c.fill();
    // Hairline in the same colour hides seams between neighbouring faces.
    c.strokeStyle = color;
    c.lineWidth = 0.02;
    c.stroke();
  }

  ground(color: string, x: number, y: number, w: number, d: number, z = 0): void {
    this.poly(color, [x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]);
  }

  /** The face on the left of a box, looking toward +y. */
  left(color: string, x: number, y: number, z: number, w: number, h: number): void {
    this.poly(color, [x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]);
  }
  /** The face on the right of a box, looking toward +x. */
  right(color: string, x: number, y: number, z: number, d: number, h: number): void {
    this.poly(color, [x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]);
  }

  box(color: string, x: number, y: number, z: number, w: number, d: number, h: number, top = shade(color, 0.22)): void {
    this.left(color, x, y + d, z, w, h);
    this.right(shade(color, -0.24), x + w, y, z, d, h);
    this.ground(top, x, y, w, d, z + h);
  }

  /** Run fn with axes lying on a left face: u runs along +x, v runs down. */
  onLeft(x: number, y: number, z: number, fn: (c: Ctx) => void): void {
    const { c } = this;
    c.save();
    c.transform(1, 0.5, 0, Z, isoX(x, y), isoY(x, y, z));
    fn(c);
    c.restore();
  }
  /** Same for a right face: u runs toward -y (left to right on screen). */
  onRight(x: number, y: number, z: number, fn: (c: Ctx) => void): void {
    const { c } = this;
    c.save();
    c.transform(1, -0.5, 0, Z, isoX(x, y), isoY(x, y, z));
    fn(c);
    c.restore();
  }
  /** Axes lying on the ground: u along +x, v along +y. */
  onGround(x: number, y: number, z: number, fn: (c: Ctx) => void): void {
    const { c } = this;
    c.save();
    c.transform(1, 0.5, -1, 0.5, isoX(x, y), isoY(x, y, z));
    fn(c);
    c.restore();
  }

  /** A pool of light on the ground. */
  pool(color: string, x: number, y: number, r: number, alpha: number): void {
    const { c } = this;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.translate(isoX(x, y), isoY(x, y));
    c.scale(1, 0.5);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.4);
    g.addColorStop(0, color);
    g.addColorStop(0.45, withAlpha(color, 0.42));
    g.addColorStop(1, withAlpha(color, 0));
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r * 1.4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}

export function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
