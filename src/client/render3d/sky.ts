import { AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, Points, PointsMaterial, Quaternion, type Scene, SphereGeometry, SRGBColorSpace, Vector3 } from 'three';
import type { MapId } from '../../shared/sim/chaos/maps.ts';
import { makeRng } from '../../shared/sim/rng.ts';

const { sin, cos, max, PI } = Math;

/** A wall of windows, a few of them lit. Four times wider than one building, so no two show the same part. */
function windows(): CanvasTexture {
  const c = document.createElement('canvas');
  [c.width, c.height] = [128, 256];
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1c48';
  g.fillRect(0, 0, 128, 256);
  const rng = makeRng(8);
  for (let y = 4; y < 252; y += 8) for (let x = 3; x < 126; x += 7) {
    if (rng() > 0.3) continue;
    g.globalAlpha = 0.35 + rng() * 0.65;
    g.fillStyle = ['#ffd58a', '#ffb45e', '#9fdcff', '#ff8fc0'][Math.floor(rng() ** 2 * 4)]!;
    g.fillRect(x, y, 3, 4);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = NearestFilter;
  return t;
}

/** What is on the horizon, and what colour the night is there. Everywhere that is in the city has the city round it. */
type Edge = 'town' | 'trees' | 'hills' | 'mesas' | 'rock' | 'none';
const EDGES: Partial<Record<MapId, { edge: Edge; night: string; moon: boolean }>> = {
  forest: { edge: 'trees', night: '#8fd8c8', moon: true },
  manor: { edge: 'hills', night: '#a8b4ff', moon: true },
  desert: { edge: 'mesas', night: '#ffc0a0', moon: true },
  // There is no outside down there.
  mine: { edge: 'rock', night: '#3a2f38', moon: false },
  // Nor in here, that anybody has found: `roof.ts` puts a wall in front of all of it.
  // Nothing out there yet.
  deadletter: { edge: 'none', night: '#4a7a66', moon: false },
  lantern: { edge: 'none', night: '#3a516b', moon: true },
  casino: { edge: 'none', night: '#8a3a6a', moon: false },
};
/** Nearest first, and darkest: how many, how far, how high, how wide, and what colour. */
const RIDGES: Record<Exclude<Edge, 'town' | 'none'>, { sides: number; top: number; rows: ReadonlyArray<readonly [n: number, far: number, tall: number, wide: number, color: string]> }> = {
  trees: { sides: 7, top: 0.02, rows: [[60, 62, 26, 11, '#0f2f33'], [60, 84, 40, 17, '#18454a'], [40, 120, 58, 30, '#27606a']] },
  hills: { sides: 9, top: 0.12, rows: [[26, 70, 16, 38, '#15173c'], [30, 100, 28, 52, '#20225a'], [34, 78, 15, 7, '#10122f']] },
  mesas: { sides: 8, top: 0.72, rows: [[12, 74, 18, 20, '#3a1f45'], [14, 104, 30, 30, '#5a2f5c'], [12, 134, 44, 40, '#7d4570']] },
  rock: { sides: 6, top: 0.5, rows: [[50, 46, 60, 16, '#1c1622'], [50, 60, 84, 24, '#120e18'], [20, 66, 90, 30, '#0b0910']] },
};

/**
 * What there is to see when the picture is from behind you and has a horizon in it: a sky, some stars, a moon, and the
 * rest of the city, in two rows, a long way off. Or trees, or hills, for places that are not in the city. From overhead
 * none of it is ever in shot, so then none of it is drawn. Four draw calls.
 */
export class Sky {
  private readonly root = new Group();
  private readonly dome: MeshBasicMaterial;
  private readonly town: InstancedMesh;
  private readonly wild: InstancedMesh;
  private readonly lights: readonly [Points, Mesh];
  private where: MapId | null = null;

  constructor(scene: Scene) {
    const dome = new SphereGeometry(180, 24, 16);
    const at = dome.attributes.position!;
    const [top, mid, low, ground] = ['#0d0f33', '#2b2768', '#7a3f86', '#17173c'].map((c) => new Color(c));
    const col = new Float32Array(at.count * 3);
    const c = new Color();
    for (let i = 0; i < at.count; i++) {
      const h = at.getY(i) / 180;
      if (h > 0.25) c.copy(mid!).lerp(top!, Math.min(1, (h - 0.25) / 0.5));
      else if (h > 0) c.copy(low!).lerp(mid!, h / 0.25);
      else c.copy(low!).lerp(ground!, Math.min(1, -h / 0.16));
      c.toArray(col, i * 3);
    }
    dome.setAttribute('color', new Float32BufferAttribute(col, 3));
    this.dome = new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false });
    const sky = new Mesh(dome, this.dome);
    sky.renderOrder = -20;

    const rng = makeRng(31);
    const stars = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const [a, h] = [rng() * 2 * PI, 0.12 + rng() ** 1.4 * 0.85];
      const r = 170 * Math.sqrt(1 - h * h);
      stars.set([cos(a) * r, h * 170, sin(a) * r], i * 3);
    }
    const dots = new BufferGeometry();
    dots.setAttribute('position', new Float32BufferAttribute(stars, 3));
    const night = new Points(dots, new PointsMaterial({ color: '#dfe6ff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false, blending: AdditiveBlending }));
    night.renderOrder = -19;
    const moon = new Mesh(new SphereGeometry(7.5, 20, 14), new MeshBasicMaterial({ color: '#fff4d6', fog: false }));
    moon.position.set(-86, 74, -112);
    moon.renderOrder = -18;

    // The far row is taller and nearer the colour of the sky, which is most of what makes it far.
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const uv = box.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i));
    const town = (this.town = new InstancedMesh(box, new MeshBasicMaterial({ map: windows(), fog: false }), 150));
    this.wild = new InstancedMesh(new ConeGeometry(0.5, 1, 7), new MeshBasicMaterial({ fog: false }), 160);
    this.wild.frustumCulled = false;
    this.wild.visible = false;
    this.lights = [night, moon];
    const [m, q, p, s] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < 150; i++) {
      const far = i >= 70;
      const a = ((i % (far ? 80 : 70)) / (far ? 80 : 70)) * 2 * PI + rng() * 0.05;
      const r = (far ? 138 : 96) + rng() * 14;
      const tall = (far ? 46 : 26) + rng() ** 2 * (far ? 46 : 30);
      const wide = 7 + rng() * 9;
      town.setMatrixAt(i, m.compose(p.set(cos(a) * r, -26, sin(a) * r), q.setFromAxisAngle(up, -a + (rng() - 0.5) * 0.7), s.set(wide, tall, wide * (0.6 + rng() * 0.6))));
      town.setColorAt(i, new Color(far ? '#5a4f9e' : '#8f86d8').multiplyScalar(0.75 + rng() * 0.4));
    }
    town.frustumCulled = night.frustumCulled = sky.frustumCulled = false;
    town.renderOrder = -17;
    this.root.add(sky, night, moon, town, this.wild);
    this.root.visible = false;
    scene.add(this.root);
  }
  /** Somewhere else, with something else round it. */
  private go(id: MapId): void {
    this.where = id;
    const { edge, night, moon } = EDGES[id] ?? { edge: 'town' as const, night: '#ffffff', moon: true };
    this.dome.color.set(night);
    this.night.set(night);
    this.town.visible = edge === 'town';
    this.wild.visible = edge !== 'town' && edge !== 'none';
    this.lights[0].visible = this.lights[1].visible = moon;
    if (edge === 'town' || edge === 'none') return;
    const { sides, top, rows } = RIDGES[edge];
    this.wild.geometry.dispose();
    this.wild.geometry = new CylinderGeometry(top / 2, 0.5, 1, sides).translate(0, 0.5, 0);
    const rng = makeRng(id.length * 13 + 5);
    const [m, q, p, s, up] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(0, 1, 0)];
    let i = 0;
    for (const [n, far, tall, wide, color] of rows) for (let k = 0; k < n; k++, i++) {
      const a = (k / n) * 2 * PI + rng() * 0.12;
      const r = far + rng() * 12;
      const w = wide * (0.7 + rng() * 0.7);
      this.wild.setMatrixAt(i, m.compose(p.set(cos(a) * r, -14, sin(a) * r), q.setFromAxisAngle(up, rng() * 6), s.set(w, 14 + tall * (0.55 + rng() * 0.6), w)));
      this.wild.setColorAt(i, new Color(color).multiplyScalar(0.85 + rng() * 0.3));
    }
    this.wild.count = i;
    this.wild.renderOrder = -17;
    this.wild.instanceMatrix.needsUpdate = true;
    if (this.wild.instanceColor) this.wild.instanceColor.needsUpdate = true;
  }
  /** Goes where the eye goes, so it is never any nearer. */
  /** The colour the night is, on this map, and the colour it is being. */
  readonly night = new Color('#ffffff');
  get dye(): Color {
    return this.dome.color.copy(this.night);
  }
  update(on: boolean, x: number, y: number, z: number, map: MapId = 'corner'): void {
    if (on && map !== this.where) this.go(map);
    this.root.visible = on;
    this.root.position.set(x, max(-6, z * 0.4), y);
  }
}
