import { PointLight, type Scene } from 'three';

/**
 * Real light is dear: every one of these is paid for by every pixel on the screen, lit or not. So there are three, always,
 * and whatever is brightest gets them. A muzzle, a beam, a bomb and a hammer all ask here.
 */
const LIGHTS = 3;
interface Flare {
  light: PointLight;
  power: number;
  t: number;
  life: number;
  key: string;
}
export class Flares {
  private readonly all: Flare[] = [];
  /** Turned down for anybody who would rather not be flashed at. */
  gentle = 1;
  constructor(scene: Scene) {
    for (let i = 0; i < LIGHTS; i++) {
      const light = new PointLight('#ffffff', 0, 8, 1.5);
      scene.add(light);
      this.all.push({ light, power: 0, t: 1, life: 1, key: '' });
    }
  }
  private left(f: Flare): number {
    return f.power * Math.max(0, 1 - f.t / f.life);
  }
  private slot(key: string, power: number): Flare | null {
    const mine = key ? this.all.find((f) => f.key === key && f.t < f.life) : undefined;
    if (mine) return mine;
    const dim = this.all.reduce((a, b) => (this.left(b) < this.left(a) ? b : a));
    return this.left(dim) < power ? dim : null;
  }
  /** Here, this bright, gone in `life` seconds. A power of 1 lights up a pavement; 4 lights up a street. */
  flash(x: number, y: number, z: number, color: string, power: number, reach: number, life: number): void {
    this.put('', x, y, z, color, power, reach, life);
  }
  /** Here for as long as somebody keeps saying so. */
  glow(key: string, x: number, y: number, z: number, color: string, power: number, reach: number): void {
    this.put(key, x, y, z, color, power, reach, 0.09);
  }
  private put(key: string, x: number, y: number, z: number, color: string, power: number, reach: number, life: number): void {
    const f = this.slot(key, power);
    if (!f) return;
    Object.assign(f, { power, t: 0, life, key });
    f.light.color.set(color);
    f.light.position.set(x, z, y);
    f.light.distance = reach;
  }
  step(dt: number): void {
    for (const f of this.all) {
      f.t += dt;
      const k = Math.max(0, 1 - f.t / f.life);
      f.light.intensity = f.power * (f.key ? Math.min(1, k * 3) : k * k) * 46 * this.gentle;
    }
  }
  clear(): void {
    for (const f of this.all) Object.assign(f, { power: 0, t: 1, life: 1, key: '' });
  }
}
