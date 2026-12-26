import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, type Scene, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import { PANES } from './panes.ts';
import { PANES as MORE } from './panesStrip.ts';
import { PANES as CANAL } from './panesCanal.ts';
import { PANES as DISTRICT } from './panesDistrict.ts';
import { PANES as PENTHOUSE } from './panesPenthouse.ts';

/**
 * The people who live here. They have work in the morning.
 *
 * Each is a shape in a lit window that rises when there is a noise, watches
 * whoever is making it, drops out of sight when something explodes, and comes
 * back up slowly, eyes first. For a really good knock-out, three of them hold
 * up a score. One of the three is never impressed.
 */
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new Vector3(0, 1, 0);

/** Who lives where. Only the walls you can see from here. */
const facing = (all: typeof PANES): typeof PANES => all.filter((p) => p[1] > 0 && (p[5] === 1 ? p[0] < 1 && p[0] > -1 : p[2] < 1 && p[2] > -1));
const HOMES: Record<string, typeof PANES> = { corner: facing(PANES), strip: [...facing(PANES), ...facing(MORE)], district: [...facing(PANES), ...facing(MORE), ...facing(DISTRICT)], penthouse: facing(PENTHOUSE), canal: facing(CANAL) };

/** Underground, up a tree, or dead. */
const NOBODY: typeof PANES = [];

interface Neighbour {
  x: number;
  y: number;
  z: number;
  wall: 0 | 1;
  /** 0 out of sight, 0.45 eyes over the sill, 1 at the window. */
  up: number;
  goal: number;
  /** Seconds until they change their mind. */
  wait: number;
  look: number;
  blink: number;
  /** After a fright, they come back up slowly. */
  nervous: number;
}

export class Neighbours {
  private folk: Neighbour[] = [];
  private readonly mesh: InstancedMesh;
  private readonly state: InstancedBufferAttribute;
  private readonly cards: Array<{ mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; at: Neighbour | null; t: number }> = [];
  private readonly scores = new Map<string, CanvasTexture>();
  private readonly shape: InstancedBufferAttribute;
  private list: typeof PANES = [];
  private rest = 0;
  private time = 0;

  constructor(scene: Scene) {
    const most = Math.max(...Object.values(HOMES).map((h) => h.length));
    const g = new PlaneGeometry(1, 1);
    this.state = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
    this.state.setUsage(DynamicDrawUsage);
    g.setAttribute('aState', this.state);
    this.shape = new InstancedBufferAttribute(new Float32Array(most * 2), 2);
    g.setAttribute('aShape', this.shape);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      vertexShader: /* glsl */ `
attribute vec4 aState;
attribute vec2 aShape;
varying vec2 vAt;
varying vec4 vState;
varying float vKind;
void main() {
  vAt = vec2((uv.x - 0.5) * aShape.x, uv.y);
  vState = aState;
  vKind = aShape.y;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
      fragmentShader: /* glsl */ `
varying vec2 vAt;
varying vec4 vState;
varying float vKind;
float egg(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
void main() {
  // x: how far up. y: which way they are looking. z: eyelids. w: leaning.
  vec2 p = vAt - vec2(vState.w * 0.12, (vState.x - 1.0) * 0.86);
  float wide = mix(0.17, 0.25, vKind);
  vec2 head = p - vec2(vState.w * 0.05, 0.56);
  float d = min(egg(p - vec2(0.0, 0.16), vec2(wide + 0.06, 0.32)), egg(head, vec2(wide * 0.86, 0.17)));
  // Two tufts, or for some of them a bun, or rollers.
  vec2 e = vec2(abs(head.x), head.y);
  if (vKind < 0.55) d = min(d, max(dot(e - vec2(wide * 0.5, 0.12), vec2(0.82, 0.5)), -(e.x - wide * 0.22)) - 0.035 + max(0.0, e.y - 0.25));
  else if (vKind < 0.8) d = min(d, length(head - vec2(0.0, 0.2)) - 0.075);
  else d = min(d, min(length(e - vec2(0.0, 0.18)), length(e - vec2(0.1, 0.14))) - 0.055);
  if (d > 0.0) discard;
  vec3 c = mix(vec3(0.075, 0.03, 0.12), vec3(0.17, 0.075, 0.2), smoothstep(-0.05, 0.0, d));
  vec2 q = vec2(abs(head.x) - 0.078, head.y - 0.01);
  float eye = length(q * vec2(1.0, 1.0 / max(0.08, vState.z)));
  if (eye < 0.058) c = vec3(1.0, 0.93, 0.7);
  vec2 pupil = vec2(head.x - sign(head.x) * 0.078 - vState.y * 0.024, head.y + 0.002);
  if (eye < 0.058 && length(pupil) < 0.028) c = vec3(0.05, 0.02, 0.08);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
    }), most);
    this.mesh.frustumCulled = false;
    this.moveIn(HOMES.corner!);
    scene.add(this.mesh);
    const board = new PlaneGeometry(0.76, 0.59);
    for (let i = 0; i < 3; i++) {
      const mesh = new Mesh(board, new MeshBasicMaterial({ transparent: true, fog: false }));
      mesh.visible = false;
      mesh.renderOrder = 5;
      scene.add(mesh);
      this.cards.push({ mesh, at: null, t: 9 });
    }
  }

  setMap(map: StreetMap): void {
    this.moveIn(HOMES[map.id] ?? (map.away ? NOBODY : HOMES[map.strip ? 'strip' : 'corner']!));
  }
  /** A different street has different people. */
  private moveIn(list: typeof PANES): void {
    if (list === this.list) return;
    this.list = list;
    this.mesh.count = list.length;
    for (const c of this.cards) c.at = null;
    const m = new Matrix4();
    const turn = new Quaternion().setFromAxisAngle(UP, Math.PI / 2);
    this.folk = list.map(([x, y, z, w, h, wall], i) => {
      m.compose(new Vector3(x, y, z), wall ? turn : new Quaternion(), new Vector3(w, h, 1));
      this.mesh.setMatrixAt(i, m);
      this.shape.setXY(i, w / h, (i * 0.618) % 1);
      return { x, y, z, wall, up: 0, goal: Math.random() < 0.35 ? 1 : 0, wait: rand(1, 8), look: 0, blink: rand(1, 4), nervous: 0 };
    });
    this.mesh.instanceMatrix.needsUpdate = this.shape.needsUpdate = true;
  }

  /** Somebody made a noise at x, y. `bang` sends them under the sill first. */
  hear(x: number, y: number, bang: boolean): void {
    for (const n of this.folk) {
      const d = Math.hypot(n.x - x, n.z - y);
      if (d > (bang ? 11 : 6)) continue;
      if (bang && d < 7) {
        n.goal = 0;
        n.wait = rand(0.35, 0.8);
        n.nervous = rand(1.2, 2.6);
      } else if (n.goal < 1) {
        n.goal = 1;
        n.wait = rand(2.5, 5);
      }
    }
  }
  /** `merit` is how good it was, about 0 to 10. */
  judge(x: number, y: number, merit: number, sees: (x: number, y: number, z: number) => boolean): void {
    if (this.rest > 0) return;
    const panel = this.folk.slice(0, this.mesh.count).filter((n) => sees(n.x, n.z, n.y)).toSorted((a, b) => Math.hypot(a.x - x, a.z - y) - Math.hypot(b.x - x, b.z - y)).slice(0, 3);
    if (panel.length < 2) return;
    this.rest = 7;
    const sour = Math.floor(Math.random() * panel.length);
    panel.forEach((n, i) => {
      n.goal = 1;
      n.wait = 3.4;
      n.nervous = 0;
      const v = i === sour ? rand(1, 4) : Math.min(10, Math.max(3, merit + rand(-0.8, 0.9)));
      const card = this.cards[i]!;
      card.at = n;
      card.t = -0.35 - i * 0.22;
      card.mesh.material.map = this.score(v >= 9.8 ? '10' : v.toFixed(1));
      card.mesh.material.needsUpdate = true;
    });
  }
  private score(text: string): CanvasTexture {
    let t = this.scores.get(text);
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = 124;
    c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff8e6';
    g.strokeStyle = '#131c38';
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(5, 5, 114, 86, 12);
    g.fill();
    g.stroke();
    g.fillStyle = '#131c38';
    g.font = '66px Anton, Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 62, 53);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    this.scores.set(text, t);
    return t;
  }

  /** `at` is whoever is worth watching. */
  update(dt: number, at: { x: number; y: number } | null, calm: boolean, shown: boolean): void {
    this.mesh.visible = shown;
    this.time += dt;
    this.rest -= dt;
    this.folk.forEach((n, i) => {
      if ((n.wait -= dt) < 0) {
        if (n.nervous > 0) {
          // Eyes first.
          n.goal = 0.5;
          n.wait = n.nervous;
          n.nervous = 0;
        } else if (n.goal === 0.5) [n.goal, n.wait] = [1, rand(2, 5)];
        else [n.goal, n.wait] = Math.random() < (n.goal ? 0.6 : 0.3) ? [0, rand(4, 12)] : [1, rand(3, 9)];
      }
      const rate = calm ? 2 : n.goal < n.up ? 16 : n.goal === 0.5 ? 2.2 : 6;
      n.up += (n.goal - n.up) * Math.min(1, dt * rate);
      if ((n.blink -= dt) < -0.12) n.blink = rand(1.5, 5);
      const along = at ? (n.wall ? n.z - at.y : at.x - n.x) : 0;
      n.look += (Math.max(-1, Math.min(1, along / 4)) - n.look) * Math.min(1, dt * 5);
      this.state.setXYZW(i, n.up, n.look, n.blink < 0 ? 0.08 : n.goal === 0.5 ? 1.15 : 0.92, calm ? 0 : n.look * 0.7 + 0.15 * Math.sin(this.time * 1.3 + i * 2));
    });
    this.state.needsUpdate = true;
    for (const c of this.cards) {
      c.t += dt;
      const n = c.at;
      c.mesh.visible = shown && !!n && c.t > 0 && c.t < 2.6;
      if (!n || !c.mesh.visible) continue;
      // Up with a snap, a proud little wobble, and away.
      const k = Math.min(1, c.t / 0.16);
      const pop = calm ? 1 : 1 + Math.exp(-c.t * 7) * Math.sin(c.t * 30) * 0.5;
      const sink = Math.max(0, (c.t - 2.35) / 0.25);
      const [ox, oz] = n.wall ? [0.13, 0] : [0, 0.13];
      c.mesh.position.set(n.x + ox, n.y - 0.32 - (1 - k) * 0.4 - sink * 0.4, n.z + oz);
      c.mesh.rotation.set(0, n.wall ? Math.PI / 2 : 0, calm ? 0 : Math.sin(c.t * 9) * 0.07);
      c.mesh.scale.setScalar(Math.max(0.01, k * pop * (1 - sink)));
    }
  }
}
