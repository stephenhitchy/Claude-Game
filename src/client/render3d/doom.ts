import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, type Fog, Mesh, MeshBasicMaterial, type Scene } from 'three';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import type { Fx } from './fx.ts';
import type { Recoil } from './recoil.ts';
import { part, smooth, wander } from './spring.ts';
import { mains } from './toy.ts';
import type { Warp } from './warp.ts';

const { cos, sin, max, min, PI, hypot, abs } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** From the button to nothing, and how long the street takes to get over it. */
const LASTS = 10;
const HUSH = 0.55;
export const AFTER = 9;
/** Tiles it has got to, this long after. */
const front = (t: number): number => 52 * (1 - (1 - min(1, t / 1.5)) ** 1.9);

/**
 * Zero Hour, as it is for everybody who is not holding it. Ten seconds in which the power goes, the sky goes the wrong
 * colour and everything loose starts to walk; half a second of nothing at all; and then the whole street at once, from the
 * middle outward. Then the quiet, and the lights coming back one at a time.
 *
 * It is all for show. What it does to anybody is `legends.ts`, and has already happened by the time this hears about it.
 */
export class Doom {
  /** Seconds to go, or null if nobody has started it. */
  private left: number | null = null;
  /** The last number that was read out. */
  private said = 0;
  private silent = 0;
  /** Seconds since it went off. */
  since = 99;
  private x = 0;
  private y = 0;
  private z = 0;
  /** How bad it is getting, and how quiet, 0 to 1. Both arrive smoothly and leave smoothly. */
  dread = 0;
  hush = 0;
  private time = 0;
  private due = 0;
  private shaken = 0;
  private burnt = 0;
  private readonly booms: Array<{ t: number; x: number; y: number; r: number }> = [];
  private readonly columns: Array<{ x: number; y: number }> = [];
  private readonly wall: Mesh;
  private readonly sky = new Color();
  private readonly red = new Color('#ff3a24');
  private readonly white = new Color('#ffd9a8');

  constructor(
    scene: Scene,
    private readonly fx: Fx,
    private readonly warp: Warp,
    private readonly recoil: Recoil,
  ) {
    const g = new CylinderGeometry(1, 0.985, 1, 72, 1, true).translate(0, 0.5, 0);
    const n = g.attributes.position!.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.fill(g.attributes.position!.getY(i) > 0.5 ? 0 : 1, i * 3, i * 3 + 3);
    g.setAttribute('color', new BufferAttribute(c, 3));
    this.wall = new Mesh(g, new MeshBasicMaterial({ color: '#ffb46a', vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
    this.wall.visible = false;
    this.wall.frustumCulled = false;
    this.wall.renderOrder = 6;
    scene.add(this.wall);
  }
  get on(): boolean {
    return this.left !== null;
  }
  /** A number has been read out, and this is where it is coming from. */
  toll(n: number, x: number, y: number, z: number, mine: boolean, calm: boolean): void {
    this.left = n;
    this.said = n;
    this.silent = 0;
    [this.x, this.y, this.z] = [x, y, z];
    const k = 1 - n / LASTS;
    // The ground says it too.
    if (!calm) this.recoil.jar(0.16 + 0.34 * k, 7);
    this.shaken = max(this.shaken, 0.35 + 0.5 * k);
    this.warp.push(x, y, z + 0.8, 5 + 7 * k, 0.28 + 0.4 * k, 0.6);
    this.fx.flares.flash(x, y, z + 2.2, '#ff3a24', (mine ? 0.5 : 1) * (0.8 + k), 10 + 6 * k, 0.5);
  }
  /** Somebody stopped it. */
  lapse(): void {
    this.left = null;
  }
  blow(x: number, y: number, z: number, map: StreetMap, calm: boolean): void {
    this.left = null;
    this.hush = 0;
    this.since = 0;
    this.burnt = 0;
    [this.x, this.y, this.z] = [x, y, z];
    const { fx } = this;
    fx.low = z;
    fx.scars.add('burn', x, y, z, 3.6, { dark: 0.95, keep: 0.86, hot: '#ff6a1c', cool: 4.5, heat: 1 });
    fx.scars.add('crack', x, y, z, 3.9, { dark: 0.95, keep: 0.86, hot: '#ff9a3a', cool: 5.5, heat: 1.4 });
    fx.flares.flash(x, y, z + 4.5, '#ffd9a0', calm ? 2 : 5.5, 42, 1.1);
    fx.flares.flash(x, y, z + 1.2, '#ff8a3a', calm ? 1 : 3, 18, 2.2);
    this.warp.push(x, y, z + 1, 44, calm ? 0 : 1.7, 1.35);
    this.recoil.blast(calm ? 0.2 : 1.3, 0);
    // Not all at once. It gets to things in the order they are standing in.
    this.booms.length = 0;
    this.columns.length = 0;
    const turn = rand(0, 6.28);
    for (let i = 0; i < (calm ? 3 : 9); i++) {
      const a = turn + i * 2.4;
      const d = 4.5 + i * 2.2;
      const [bx, by] = [x + cos(a) * d, y + sin(a) * d];
      if (bx < 0.8 || by < 0.8 || bx > map.w - 0.8 || by > map.d - 0.8) continue;
      let t = 0;
      while (front(t) < d) t += 0.01;
      this.booms.push({ t, x: bx, y: by, r: rand(1.1, 1.7) });
      if (this.columns.length < 5) this.columns.push({ x: bx, y: by });
    }
    this.wall.position.set(x, z, y);
    // Straight up, and round.
    if (!calm) for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      fx.puffAt(x + cos(a) * 1.2, y + sin(a) * 1.2, z + 0.2, cos(a) * rand(9, 15), sin(a) * rand(9, 15), rand(0.4, 3.4), rand(0.16, 0.42), rand(0.5, 1), rand(0.75, 1.2));
    }
  }

  /** What there is of the electricity, at one lamp. `floor` says where the ground is, for the ones who leave marks on it. */
  power(x: number, y: number): number {
    const h = abs(sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
    if (this.since < AFTER) {
      const d = hypot(x - this.x, y - this.y);
      if (front(this.since) < d) return 1;
      // Back on, one at a time, and not on the first try.
      const back = 2.6 + h * 3.6;
      if (this.since < back) return 0;
      if (this.since < back + 0.9) return sin(this.time * (31 + h * 17)) > 0.1 ? 0.75 : 0.05;
      return 1;
    }
    if (this.hush > 0.5) return 0;
    if (this.dread < 0.03) return 1;
    // Further and further from working.
    const k = wander(this.time * (3.1 + h * 2.4), h * 40) + 0.35 * wander(this.time * 13, h * 90);
    return k > 1.05 - this.dread * 1.12 ? 0.08 : 1 - 0.3 * this.dread;
  }

  step(dt: number, map: StreetMap, look: { x: number; y: number }, floorAt: ((x: number, y: number, z: number) => number) | undefined, calm: boolean, gentle: boolean): void {
    this.time += dt;
    if (this.left !== null) {
      this.left = max(this.said - 1.15, this.left - dt);
      // Nobody has said anything for a while, so nobody is going to.
      if ((this.silent += dt) > 1.9) this.left = null;
    }
    const want = this.left === null ? 0 : smooth(part(LASTS - this.left, 0, LASTS)) * 0.92 + 0.08;
    this.dread += (want - this.dread) * (1 - Math.exp(-dt * (want > this.dread ? 2.2 : 4)));
    const quiet = this.left !== null && this.left < HUSH ? 1 : 0;
    this.hush += (quiet - this.hush) * (1 - Math.exp(-dt * (quiet ? 26 : 18)));
    this.shaken = max(0, this.shaken - dt * 0.9);
    const was = this.since;
    this.since = min(99, this.since + dt);
    const { fx } = this;
    const { since: t } = this;

    // The mains, as seen by everything that is plugged in.
    if (t < AFTER) mains.value = t < 2.4 ? 0.06 : t < 5.4 && !gentle && !calm ? (sin(this.time * 27) + sin(this.time * 11.3) > 0.35 ? 0.35 + 0.65 * part(t, 2.4, 5.4) : 0.1) : part(t, 1.2, 6.4);
    else if (this.hush > 0.3) mains.value = 0.05;
    else if (this.dread > 0.02) mains.value = gentle || calm ? 1 - 0.5 * this.dread : wander(this.time * 4.7, 3) > 0.82 - this.dread * 0.75 ? 0.2 : 1 - 0.35 * this.dread;
    else mains.value = 1;

    if (this.left !== null && !calm) {
      this.recoil.jar(0.1 + 0.26 * this.dread * (1 - this.hush), 6);
      // Dirt, paper and light all start to go the same way.
      if (this.hush < 0.3) for (let n = dt * (6 + 44 * this.dread); n > 0; n--) {
        if (n < 1 && Math.random() > n) break;
        const a = rand(0, 6.28);
        const r = rand(2.5, 9);
        const v = 1.4 + 5 * this.dread;
        fx.emit(Math.random() < 0.18 ? 'paper' : 'puff', this.x + cos(a) * r, this.y + sin(a) * r, this.z + rand(0.05, 0.5), { vx: -cos(a) * v - sin(a) * v * 0.5, vy: -sin(a) * v + cos(a) * v * 0.5, vz: rand(0.1, 0.9), g: 0, drag: 0.1, life: rand(0.5, 1), size: Math.random() < 0.2 ? 0.7 : rand(0.03, 0.09), grow: -0.5, color: '#c9b4a8' });
      }
      // The last of it: in, all of it, to one point.
      if (this.hush > 0.2) this.warp.push(this.x, this.y, this.z + 0.9, 9, -1.1, 0.3);
    }

    if (t < 1.6) {
      const r = front(t);
      const k = t / 1.5;
      this.wall.visible = k < 1;
      this.wall.scale.set(r, 3.2 * (1 - k * 0.55), r);
      (this.wall.material as MeshBasicMaterial).opacity = (1 - k) ** 1.2 * (gentle || calm ? 0.35 : 0.85);
      for (const b of this.booms) if (b.t <= t && b.t > was) {
        fx.low = max(0, floorAt?.(b.x, b.y, 3) ?? 0);
        fx.boom(b.x, b.y, b.r, calm);
      }
      // Along the front of it: dust, and whatever the dust used to be.
      const n = calm ? 1 : 5;
      for (let i = 0; i < n; i++) {
        const a = rand(0, 6.28);
        const [x, y] = [this.x + cos(a) * r, this.y + sin(a) * r];
        if (x < 0.3 || y < 0.3 || x > map.w - 0.3 || y > map.d - 0.3) {
          // The front of a building, on its way past.
          if (Math.random() < 0.5 && r < 26) fx.glass(min(map.w, max(0.2, x)), min(map.d, max(0.2, y)), rand(1, 3), 5, a + PI);
          continue;
        }
        const z = floorAt?.(x, y, 3) ?? 0;
        if (z < -0.2) continue;
        fx.puffAt(x, y, z + 0.15, cos(a) * rand(4, 9), sin(a) * rand(4, 9), rand(0.4, 2.6), rand(0.12, 0.34), rand(0.4, 0.8), rand(0, 0.7));
        if (i < 2) {
          fx.low = z;
          fx.debris(x, y, z + 0.1, ['#8f88b8', '#5a5480', '#c98a5a'], rand(4, 8), rand(0.5, 1.4));
        }
        if (this.burnt < 34 && Math.random() < 0.45) {
          this.burnt++;
          fx.scars.add(Math.random() < 0.7 ? 'burn' : 'crack', x, y, z, rand(0.5, 1.35), { dark: rand(0.55, 0.85), keep: rand(0.5, 0.7), hot: '#ff5a1c', cool: rand(1.4, 3), heat: 0.6 });
        }
      }
      fx.blasts.push({ x: this.x + cos(this.time * 9) * r * 0.7, y: this.y + sin(this.time * 9) * r * 0.7, r: 3.5 });
      fx.low = 0;
    } else this.wall.visible = false;

    if (t > 0.5 && t < AFTER && !calm && (this.due -= dt) < 0) {
      // What went up is on its way down, slowly, all over the picture.
      const k = 1 - t / AFTER;
      this.due = 0.03 + 0.09 * (1 - k);
      fx.emit('paper', look.x + rand(-8, 8), look.y + rand(-8, 8), rand(3, 6.5), { vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(-0.9, -0.3), g: 0.35, drag: 0.7, sway: 0.7, bounce: 0, life: rand(3, 5.5), size: rand(0.1, 0.26), color: Math.random() < 0.18 ? '#ff9a4a' : Math.random() < 0.5 ? '#4a4462' : '#7d7698' });
      const c = this.columns[Math.floor(Math.random() * this.columns.length)];
      if (c && Math.random() < 0.7 * k + 0.2) fx.column(c.x + rand(-0.2, 0.2), c.y + rand(-0.2, 0.2), max(0, floorAt?.(c.x, c.y, 3) ?? 0), 0.24 + 0.2 * k);
    }
  }

  /** Everything loose, right now: 0 to 1 for how hard it is being shaken. */
  get tremble(): number {
    return this.left !== null && this.hush < 0.4 ? max(this.shaken * 0.6, 0.16 + 0.42 * this.dread) : 0;
  }
  /** After everything else has decided what colour the night is. Returns how bright the picture should be. */
  paint(fog: Fog, dome: Color, night: { moon: { color: Color }; fill: { color: Color }; dim: number }, gentle: boolean): number {
    const lit = this.since < 2.6 ? (1 - this.since / 2.6) ** 1.7 : 0;
    const k = max(this.dread * 0.86, lit);
    if (k > 0.004) {
      this.sky.copy(this.red).lerp(this.white, lit * 0.6);
      dome.lerp(this.sky, k * 0.95);
      fog.color.lerp(this.sky, k * 0.6);
      night.moon.color.lerp(this.sky, k * 0.86);
      night.fill.color.lerp(this.sky, k * 0.72);
    }
    const smoke = this.since < AFTER ? part(this.since, 0.3, 1.2) * (1 - part(this.since, 4, AFTER)) : 0;
    night.dim = 1 - 0.3 * this.dread - 0.32 * smoke;
    const burst = gentle ? 0 : this.since < 0.5 ? (1 - this.since / 0.5) ** 2 * 0.75 : 0;
    return (1 - 0.62 * this.hush) * (1 - 0.12 * this.dread) * (1 + burst) * (1 - 0.16 * smoke);
  }
  clear(): void {
    this.left = null;
    this.since = 99;
    this.dread = this.hush = this.shaken = 0;
    this.booms.length = this.columns.length = 0;
    this.wall.visible = false;
    mains.value = 1;
  }
}
