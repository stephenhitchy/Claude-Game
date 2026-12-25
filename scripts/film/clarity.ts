import { type Object3D, type Scene, type OrthographicCamera, type WebGLRenderer, Color, HalfFloatType, WebGLRenderTarget } from 'three';
import type { Actor } from '../../src/client/render3d/actor.ts';
import type { Stage3 } from '../../src/client/render3d/stage3.ts';

/**
 * How well can you see yourself? Paints your owl magenta and everybody else
 * cyan, draws the frame again, and counts what gets through. A software
 * renderer is fine for this: it asks what is in front of what, not how fast.
 */
export interface Clarity {
  /** Share of your owl with nothing in front of it, 0 to 1. */
  you: number;
  /** Your owl's height as a share of the screen's. */
  size: number;
  /** Share of everybody else on screen with nothing in front of them. */
  others: number | null;
  /** Share of the screen covered by effects, and by words. */
  effects: number;
  words: number;
  /** Share of your owl with words on it. */
  wordsOnYou: number;
}
/** The parts of the stage a player never needs to reach. */
interface Inside {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: OrthographicCamera;
  actors: Map<number, { actor: Actor; gone: boolean }>;
  fx: Record<string, unknown>;
  marker: Object3D;
  crown: Object3D;
  paper: HTMLCanvasElement;
}
const [W, H] = [640, 360];
const target = new WebGLRenderTarget(W, H, { type: HalfFloatType, stencilBuffer: true });
const MAGENTA = new Color().setRGB(1, 0, 1);
const CYAN = new Color().setRGB(0, 1, 1);

/** Everything the effects own, except what is painted flat on the road. */
function effects(fx: Record<string, unknown>): Object3D[] {
  const out: Object3D[] = [];
  const dig = (v: unknown, depth: number): void => {
    if (!v || typeof v !== 'object' || depth > 3) return;
    if ((v as Object3D).isObject3D) {
      if (!(v as { isScene?: boolean }).isScene && !(v as { isLight?: boolean }).isLight) out.push(v as Object3D);
      return;
    }
    if (Array.isArray(v)) return v.forEach((x) => dig(x, depth + 1));
    for (const [k, x] of Object.entries(v)) if (k !== 'scene' && k !== 'geometry' && k !== 'material') dig(x, depth + 1);
  };
  for (const [k, v] of Object.entries(fx)) if (!['scene', 'marks', 'cracks', 'rings'].includes(k)) dig(v, 0);
  return out;
}

export function clarity(stage: Stage3, slot: number): Clarity | null {
  const s = stage as unknown as Inside;
  const mine = s.actors.get(slot);
  if (!mine || mine.gone) return null;
  const { renderer, scene, camera } = s;
  const buf = new Uint16Array(W * H * 4);
  /** Half floats, near enough: 1.0 is 0x3c00 and bigger is brighter. */
  const half = (h: number) => ((h & 0x7c00) === 0 ? 0 : 2 ** (((h >> 10) & 31) - 15) * (1 + (h & 1023) / 1024));
  const shoot = () => {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, W, H, buf);
    renderer.setRenderTarget(null);
    const px = new Float32Array(W * H * 3);
    for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) px[i * 3 + c] = half(buf[i * 4 + c]!);
    return px;
  };
  const isMe = (p: Float32Array, i: number) => p[i * 3]! > 0.5 && p[i * 3 + 2]! > 0.5 && p[i * 3 + 1]! < Math.min(p[i * 3]!, p[i * 3 + 2]!) * 0.55;
  const isThem = (p: Float32Array, i: number) => p[i * 3 + 1]! > 0.5 && p[i * 3 + 2]! > 0.5 && p[i * 3]! < Math.min(p[i * 3 + 1]!, p[i * 3 + 2]!) * 0.55;

  const undo: Array<() => void> = [];
  const hide = (o: Object3D | null | undefined) => {
    if (!o) return;
    const was = o.visible;
    o.visible = false;
    undo.push(() => (o.visible = was));
  };
  const back = scene.background;
  const { fog } = scene;
  scene.background = null;
  scene.fog = null;
  hide(s.marker);
  hide(s.crown);
  const bodies: Object3D[] = [];
  for (const [n, { actor, gone }] of s.actors) {
    if (gone) continue;
    const a = actor as unknown as { toy: { toy: { uFlash: { value: Color }; uFlashAmount: { value: number }; uFade: { value: number } } }; ghost: Object3D | null; edge: Object3D | null; root: Object3D };
    const u = a.toy.toy;
    const [c, k] = [u.uFlash.value.clone(), u.uFlashAmount.value];
    u.uFlash.value.copy(n === slot ? MAGENTA : CYAN);
    u.uFlashAmount.value = 1;
    undo.push(() => (u.uFlash.value.copy(c), (u.uFlashAmount.value = k)));
    hide(a.ghost);
    hide(a.edge);
    bodies.push(a.root);
  }
  const all = shoot();
  // Without any effects, to see what they cover.
  const fx = effects(s.fx).map((o) => [o, o.visible] as const);
  for (const [o] of fx) o.visible = false;
  const bare = shoot();
  for (const [o, v] of fx) o.visible = v;
  // Nothing but owls, then nothing but you.
  const rest = scene.children.filter((o) => !bodies.includes(o) && !(o as { isLight?: boolean }).isLight).map((o) => [o, o.visible] as const);
  for (const [o] of rest) o.visible = false;
  const owls = shoot();
  const others = bodies.filter((b) => b !== mine.actor.root).map((o) => [o, o.visible] as const);
  for (const [o] of others) o.visible = false;
  const alone = shoot();
  for (const [o, v] of [...rest, ...others]) o.visible = v;
  for (const u of undo.reverse()) u();
  scene.background = back;
  scene.fog = fog;

  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [W, H];
  const c = paper.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(s.paper, 0, 0, W, H);
  const ink = c.getImageData(0, 0, W, H).data;
  let [full, clear, them, themClear, smoky, inked, inkedMe, top, low] = [0, 0, 0, 0, 0, 0, 0, H, 0];
  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W);
    // The page is upside down compared with the picture.
    const w = ink[((H - 1 - y) * W + (i % W)) * 4 + 3]! > 90;
    if (w) inked++;
    if (isMe(alone, i)) {
      full++;
      top = Math.min(top, y);
      low = Math.max(low, y);
      if (isMe(all, i)) clear++;
      if (w) inkedMe++;
    }
    if (isThem(owls, i)) {
      them++;
      if (isThem(all, i)) themClear++;
    }
    let d = 0;
    for (let k = 0; k < 3; k++) d += Math.abs(Math.min(1.5, all[i * 3 + k]!) - Math.min(1.5, bare[i * 3 + k]!));
    if (d > 0.12) smoky++;
  }
  if (full < 40) return null;
  const n = W * H;
  return { you: clear / full, size: (low - top + 1) / H, others: them > 60 ? themClear / them : null, effects: smoky / n, words: inked / n, wordsOnYou: inkedMe / full };
}
