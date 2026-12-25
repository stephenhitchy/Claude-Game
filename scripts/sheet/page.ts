import { AmbientLight, Color, DirectionalLight, Fog, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, OrthographicCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import type { OwlView } from '../../src/client/net/game.ts';
import type { Mood } from '../../src/client/render/owl.ts';
import { Actor } from '../../src/client/render3d/actor.ts';
import { loadLibrary } from '../../src/client/render3d/library.ts';
import { Night } from '../../src/client/render3d/light.ts';
import type { Motion } from '../../src/client/render3d/personas.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import { ELEVATION } from '../../src/client/render3d/view.ts';
import { type BirdId, BIRDS, type Look } from '../../src/shared/looks.ts';

/** Character sheets, made from the shipped models by the game's own rig and lighting. */
export type Sheet = 'cast' | 'turns' | 'silhouettes' | 'faces';
const COLORS: Look['color'][] = ['rose', 'mint', 'amber', 'sky', 'lime', 'tomato', 'amber', 'mint'];
const MOODS: Array<[Mood, string]> = [['normal', 'Everyday'], ['angry', 'Angry'], ['scared', 'Scared'], ['happy', 'Pleased'], ['ouch', 'Hit'], ['dizzy', 'Dizzy']];
const owl = (more: Partial<OwlView> = {}): OwlView => ({
  slot: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: false, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, ...more,
});
const AROUND = { threat: null, other: null, leading: false, won: false, calm: true };

async function draw(kind: Sheet, width: number, height: number): Promise<string> {
  const [lib] = await Promise.all([loadLibrary(), document.fonts.load('20px Anton'), document.fonts.load('700 20px "Fira Sans"')]);
  const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  gl.setSize(width, height);
  gl.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const black = kind === 'silhouettes';
  scene.background = new Color(black ? '#ffd45c' : '#262457');
  scene.fog = new Fog('#262457', 40, 70);
  const night = new Night(scene, gl, 'high');
  night.follow(0, 0, 9);
  if (!black) {
    const lamp = new DirectionalLight('#ffd7a8', 1.5);
    lamp.position.set(6, 5, 8);
    scene.add(lamp, new AmbientLight('#b9b4e6', 0.45));
    const floor = new Mesh(new PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#4a4585', roughness: 0.95 }));
    floor.receiveShadow = true;
    if (kind !== 'faces') scene.add(floor);
  }
  const prop = toyMaterial();
  const ink = new MeshBasicMaterial({ color: '#131c38', fog: false });
  const cast = (bird: BirdId, x: number, y: number, yaw: number, mood?: Mood): Actor => {
    const i = BIRDS.findIndex((b) => b.id === bird);
    const a = new Actor(lib, { bird, color: COLORS[i]!, hat: 'none' }, 2, prop);
    for (let n = 0; n < 20; n++) a.update(1 / 30, owl(), AROUND, yaw);
    if (mood) {
      const m = { t: 1, dt: 0.03, state: 'idle', age: 0, mood, run: 0, step: 0, push: 0, side: 0, swing: 0, ouch: 0, leading: false, act: '', actT: 0, actK: 0, calm: true } as Motion;
      for (let n = 0; n < 40; n++) {
        a.face(0.001, m, { gaze: { x: 0, y: 0 } }, null);
        a.rig.settle(1 / 30, 20);
      }
    }
    if (black) a.skin.material = ink;
    a.root.position.set(x, y, 0);
    scene.add(a.root);
    return a;
  };
  const n = BIRDS.length;
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  let tall = 3;
  let mid = 1;
  let tilt = 0.16;
  const labels: Array<{ x: number; y: number; text: string; size: number; font?: string }> = [];
  if (kind === 'cast') {
    // Four to a row, so names stay readable on a small screen.
    const [gx, gy] = [2.25, 3.05];
    const rows = Math.ceil(n / 4);
    BIRDS.forEach((b, i) => {
      const [x, y] = [((i % 4) - 1.5) * gx, -Math.floor(i / 4) * gy];
      cast(b.id, x, y, 0.12 - x * 0.05);
      labels.push({ x, y: y - 0.36, text: b.name, size: 0.3 }, { x, y: y - 0.62, text: b.tag, size: 0.17, font: '700 %px "Fira Sans"' });
    });
    scene.traverse((o) => void (o instanceof Mesh && o.geometry instanceof PlaneGeometry && (o.visible = false)));
    [tall, mid] = [rows * gy + 0.25, -((rows - 1) * gy) / 2 + 0.78];
  } else if (kind === 'faces') {
    // One frame per cell, so nobody stands in front of anybody else's face.
    const left = 150;
    const top = 56;
    const [cw, ch] = [(width - left) / MOODS.length, (height - top) / n];
    gl.setScissorTest(true);
    BIRDS.forEach((b, i) => MOODS.forEach(([m], j) => {
      const a = cast(b.id, 0, 0, 0.12, m);
      const own: Partial<Record<BirdId, [number, number]>> = { mochi: [0.56, 0.66], greg: [1.2, 0.42], twoguys: [1.62, 0.5], tony: [1.4, 0.5], vex: [1.62, 0.52], kevin: [1.62, 0.56], win98: [1.42, 0.62], pablo: [1.26, 0.6] };
      const [y, half] = own[b.id] ?? [1.2, 0.6];
      Object.assign(camera, { left: (-half * cw) / ch, right: (half * cw) / ch, top: half, bottom: -half });
      camera.updateProjectionMatrix();
      camera.position.set(0, y + 3, 40);
      camera.lookAt(0, y, 0);
      gl.setViewport(left + j * cw, height - top - (i + 1) * ch, cw, ch);
      gl.setScissor(left + j * cw, height - top - (i + 1) * ch, cw, ch);
      gl.render(scene, camera);
      a.root.removeFromParent();
    }));
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const c = out.getContext('2d')!;
    c.fillStyle = '#262457';
    c.fillRect(0, 0, width, height);
    c.drawImage(gl.domElement, left, top, width - left, height - top, left, top, width - left, height - top);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = '26px Anton';
    MOODS.forEach(([, text], j) => c.fillText(text, left + (j + 0.5) * cw, 38));
    c.font = '30px Anton';
    BIRDS.forEach((b, i) => c.fillText(b.name, left / 2, top + (i + 0.5) * ch + 10));
    return out.toDataURL('image/png');
  } else {
    const views: Array<[number, string]> = [[0, 'Front'], [Math.PI / 4, 'Three-quarter'], [Math.PI / 2, 'Side'], [Math.PI, 'Back']];
    const [gx, gy] = [2.05, 2.35];
    BIRDS.forEach((b, i) => {
      views.forEach(([yaw], j) => cast(b.id, (j - 1.5) * gx, -i * gy, yaw).root.translateZ(0));
      labels.push({ x: -1.5 * gx - 1.75, y: -i * gy + 0.7, text: b.name, size: 0.24 });
    });
    views.forEach(([, text], j) => labels.push({ x: (j - 1.5) * gx, y: 2.12, text, size: 0.19 }));
    if (black) tilt = ELEVATION;
    [tall, mid] = [Math.max(n * gy + 0.6, 11.2 * (height / width)), -((n - 1) * gy) / 2 + 0.98];
    if (!black) scene.traverse((o) => void (o instanceof Mesh && o.geometry instanceof PlaneGeometry && (o.visible = false)));
  }
  const wide = (tall * width) / height;
  // Seen from the game's angle, rows of birds still have to stand in a grid.
  if (tilt > 0.2) scene.traverse((o) => void (o.parent === scene && o.position.y !== 0 && o.type === 'Group' && (o.position.y /= Math.cos(tilt))));
  Object.assign(camera, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2 });
  camera.updateProjectionMatrix();
  const cy = tilt > 0.2 ? mid / Math.cos(tilt) : mid;
  camera.position.set(0, cy + Math.sin(tilt) * 40, Math.cos(tilt) * 40);
  camera.lookAt(0, cy, 0);
  gl.render(scene, camera);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const c = out.getContext('2d')!;
  c.drawImage(gl.domElement, 0, 0);
  const px = height / tall;
  c.fillStyle = black ? '#131c38' : '#fff';
  c.textAlign = 'center';
  for (const l of labels) {
    c.font = (l.font ?? '%px Anton').replace('%', String(Math.round(l.size * px)));
    c.fillText(l.text, width / 2 + l.x * px, height / 2 - (l.y - mid) * px);
  }
  return out.toDataURL('image/png');
}
Object.assign(window, { sheet: draw });
