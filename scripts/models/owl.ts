import type { Bone } from './glb.ts';
import { type Bind, type Cloth, drape, eyeball, eyelid, type Geo, join, type Look, mesh, newGeo, type Sdf, shade, type V3 } from './sculpt.ts';

/** Collects one character: its clay, paint, skeleton and personality notes. */
export class Sculpture {
  readonly geo: Geo = newGeo();
  readonly bones: Bone[] = [];
  private readonly clay: Sdf[] = [];

  bone(name: string, parent: string | null, at: V3, mass = 0, swing = 45): this {
    this.bones.push({ name, parent, at, mass, swing });
    return this;
  }
  /** `ghost` leaves the piece out of the occlusion bake, for parts that move away. */
  add(f: Sdf, box: [V3, V3], cell: number, look: Look, bind: Bind, ghost = false): this {
    mesh(this.geo, f, box, cell, look, bind);
    if (!ghost) this.clay.push(f);
    return this;
  }
  /** Smooth clay used only to work out shading, when the real surface is feathered. */
  model(f: Sdf): this {
    this.clay.push(f);
    return this;
  }
  /** Cloth, with a rough clay stand-in so it still casts occlusion. */
  cloth(o: Cloth, clay?: Sdf): this {
    drape(this.geo, o);
    if (clay) this.clay.push(clay);
    return this;
  }
  /** Ball, two lids and a fixed glint that keeps the eye alive. */
  eye(side: 'L' | 'R', o: { at: V3; r: number; rings: Array<[number, string]>; lid: string; look?: V3; glint?: number; prefix?: string; head?: string }): this {
    const p = o.prefix ?? '';
    const head = o.head ?? `${p}head`;
    this.bone(`${p}eye${side}`, head, o.at);
    this.bone(`${p}lid${side}`, head, o.at);
    this.bone(`${p}bag${side}`, head, o.at);
    eyeball(this.geo, o.at, o.r, o.rings, `${p}eye${side}`, 0.08, o.look);
    eyelid(this.geo, o.at, o.r * 1.075, o.lid, `${p}lid${side}`, true);
    eyelid(this.geo, o.at, o.r * 1.06, o.lid, `${p}bag${side}`, false);
    const g = o.glint ?? 0.26;
    const [lx, ly, lz] = o.look ?? [0, 0, 1];
    const spot = (dx: number, dy: number, size: number) => {
      const d: V3 = [lx + dx, ly + dy, lz];
      const l = Math.hypot(...d);
      const n = d.map((v) => v / l) as V3;
      // A patch on the eye itself, under the lids, so a closed eye is closed.
      const from = this.geo.surface.length;
      eyeball(this.geo, o.at, o.r * 1.018, [[(Math.asin(size) * 180) / Math.PI, '#ffffff']], head, 0.2, n);
      for (let i = from + 2; i < this.geo.surface.length; i += 4) this.geo.surface[i] = 0.9;
    };
    spot(0.36, 0.42, g);
    spot(-0.3, -0.34, g * 0.45);
    return this;
  }
  bake(strength = 1, reach = 0.16): this {
    shade(this.geo, join(...this.clay), strength, reach, (s) => s[0]! < 0.2 || s[2]! > 0.4);
    return this;
  }
}
/** Three toes and a heel, for feet that grip. */
export const TOES = 3;
