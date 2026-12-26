import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { STRIP_GIGS } from '../../src/shared/sim/chaos/strip.ts';
import type { Placed } from '../../src/shared/sim/chaos/things.ts';
import { lever } from './beasts2.ts';
import { roundabout } from './canal.ts';
import { rnd, reseed } from './city.ts';
import { floors, type Job, lip, LOOKS, mottle, movers, worn } from './floors.ts';
import './floors3.ts';
import './floors4.ts';
import type { Part } from './glb.ts';
import { GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { floor, PI, sin, smooth, tint, type V3 } from './sculpt.ts';

/** What has been put on The Corner and The Strip since they were built. The street itself is in city.ts and strip.ts. */

/** You put a coin in, and you come out somewhere else. It used to be your voice. */
LOOKS.phone = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#5a3fc0';
  k.box(0, 0, 0, w, 0.16, d, { col: worn(col, 0.4), r: 0.02 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(x * (w / 2 - 0.05), 0.1, z * (d / 2 - 0.05), 0.1, h - 0.3, 0.1, { col, r: 0.02, surf: GLOSS });
  for (const [x, z, a, b] of [[0, d / 2 - 0.05, w - 0.16, 0.03], [w / 2 - 0.05, 0, 0.03, d - 0.16]] as const) {
    k.box(x, 0.2, z, a, h - 0.5, b, { col: (_x, y) => tint('#ffcf8a', '#8fd0ee', smooth(0.2, 1.4, y)), r: 0, surf: lit(0.26) });
    for (const y of [0.66, 1.12]) k.box(x, y, z, a + 0.02, 0.05, b + 0.03, { col, r: 0 });
  }
  k.box(0, h - 0.3, 0, w + 0.08, 0.26, d + 0.08, { col, r: 0.04, surf: GLOSS });
  k.box(0, h - 0.25, d / 2 + 0.03, w - 0.1, 0.16, 0.03, { col: '#fff6ea', r: 0.01, surf: lit(0.6) });
  for (let i = 0; i < 5; i++) k.box(-0.26 + i * 0.13, h - 0.22, d / 2 + 0.05, 0.07, 0.1, 0.01, { col: '#2a1c4a', r: 0 });
  k.at([0.1, 0.95, 0], () => { k.box(0, 0, -0.1, 0.24, 0.34, 0.1, { col: '#2a2a3c', r: 0.03 }); k.tube([[-0.12, 0.3, 0], [-0.16, 0.1, 0.06], [-0.1, -0.14, 0.04]], 0.025, { col: '#22222e', seg: 6 }); });
  lip(j, 0.05);
};
LOOKS.wash = (j: Job) => {
  const { k, p, w, d, h } = j;
  if (h < 0.3) {
    k.box(0, -0.03, 0, w, h + 0.03, d, { col: (x, _y, z) => tint('#5a6a8a', '#8fd0ee', 0.6 * smooth(0.4, 0.8, 0.5 + 0.5 * sin(x * 5 + z * 3))), r: 0, div: 0.3, surf: [0.05, 0.1, 0.02, 0] });
    for (let i = 0; i < 26; i++) k.turned((rnd() - 0.5) * (w - 0.3), h - 0.01, (rnd() - 0.5) * (d - 0.3), [[0.1 + rnd() * 0.12, 0], [0.1, 0.05], [0, 0.09]], { col: '#ffffff', seg: 8, surf: [0.4, 0, 0.12, 0] });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.at([-w / 2 + 0.7 + i * 1.2, h, 0], () => k.at([0, 0, s * 0.2], () => k.box(0, 0, 0, 0.5, 0.012, 0.1, { col: mottle('#ffcb45', 0.2), r: 0 }), { ry: s * 0.75 }));
    return;
  }
  k.box(0, 0, 0, w, h - 0.05, d, { col: worn(p.paint ?? '#3f8fd8', 0.3), r: 0.02, div: 0.6, surf: GLOSS });
  for (let i = 0; i < 9; i++) k.turned(-w / 2 + 0.3 + i * 0.55, h * 0.45, d / 2 + 0.01, [[0, 0], [0.09, 0.02], [0, 0.1]], { col: i % 2 ? '#ffffff' : '#ffd45c', seg: 8 });
  // The frames, and the word.
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) k.box(x, 0, 0, 0.14, h + 0.7, d + 0.06, { col: '#ffd45c', r: 0.02, surf: GLOSS });
  lip(j, 0.05);
};
/** Soft, they said. */
const brush = (): Kit => {
  const k = new Kit();
  k.turned(0, -0.1, 0, [[0.09, 0], [0.09, 1.5], [0, 1.52]], { col: '#c7cff2', seg: 10, surf: METAL });
  for (let y = 0; y < 5; y++) for (let i = 0; i < 12; i++) k.at([0, y * 0.27, 0], () => k.box(0.4, 0, 0, 0.66, 0.2, 0.06, { col: tint((i + y) % 2 ? '#ff5d98' : '#5fd0ff', '#ffffff', 0.12 * rnd()), r: 0.02, surf: [0.95, 0, 0, 0] }), { ry: ((i + y * 0.4) / 12) * 2 * PI });
  return k;
};

/** Eleven thousand bulbs, of which most. It faces along x, starts from the bottom, and is all on the far side of whoever is riding on it. */
const wheel = (): Kit => {
  const k = new Kit();
  const { r, n } = STRIP_GIGS.wheel!;
  const at = (a: number, q: number): V3 => [-0.74, -Math.cos(a) * q, sin(a) * q];
  for (const q of [r, r * 0.62]) k.tube(Array.from({ length: 49 }, (_, i) => at((i / 48) * 2 * PI, q)), q === r ? 0.065 : 0.04, { col: q === r ? '#ff5d98' : '#eef2ff', seg: 7, surf: GLOSS });
  for (let i = 0; i < n * 2; i++) k.tube([at((i / n / 2) * 2 * PI, 0.2), at((i / n / 2) * 2 * PI, r)], i % 2 ? 0.026 : 0.045, { col: '#eef2ff', seg: 5, surf: METAL });
  for (let i = 0; i < n; i++) {
    const [, y, z] = at((i / n) * 2 * PI, r);
    k.tube([[-0.8, y, z], [0, y, z]], 0.05, { col: '#ffcb45', seg: 7, surf: METAL });
  }
  for (let i = 0; i < 48; i++) {
    const [x, y, z] = at((i / 48) * 2 * PI, r);
    k.turned(x + 0.07, y - 0.04, z, [[0, 0], [0.05, 0.03], [0, 0.09]], { col: ['#ffd58a', '#7ff0ff', '#ffffff'][i % 3]!, seg: 6, surf: lit(1) });
  }
  k.at([-0.62, 0, 0], () => k.turned(0, 0, 0, [[0.42, -0.2], [0.42, 0], [0.3, 0.06], [0, 0.08]], { col: '#ffcb45', seg: 18, surf: GOLD }), { rz: -PI / 2 });
  return k;
};

const extras = (id: 'corner' | 'strip', more: (kit: (name: string) => Kit) => void, props: Record<string, Kit>): Part[] => {
  reseed(4242);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const { layout } = MAPS[id];
  const own = (p: Placed) => (p.look === 'tile' && p.turns ? roundabout : undefined);
  floors(kit('floors'), layout, own);
  more(kit);
  Object.assign(parts, movers(layout, own), props);
  return finish(id, parts, [...Object.keys(props).filter((n) => n.startsWith('prop_spin') || n === 'prop_wheel'), ...layout.flatMap((p, i) => (p.turns ? [`slab_${i}`] : []))]);
};
/** A sign on two sticks, facing you. */
const board = (k: Kit, x: number, z: number, y: number, text: string, h: number, col: string, back: string): void => k.at([x, y, z], () => {
  const w = k.width(text, h) + 0.4;
  k.box(0, 0, 0, w, h + 0.3, 0.1, { col: back, r: 0.05 });
  k.neon(text, -w / 2 + 0.2, 0.15, 0.08, h, col, h * 0.085);
});
export const corner = (): Part[] => extras('corner', (kit) => {
  const f = kit('floors');
  // Who to blame.
  f.at([10.4, 0, 8.95], () => { f.post(0.5, 0, 0, 0.04, 0.035, 1.9, { col: '#c7cff2', seg: 7, surf: METAL }); f.box(0.5, 1.6, 0.03, 0.72, 0.42, 0.06, { col: '#ffcb45', r: 0.03 }); for (let i = 0; i < 10; i++) f.box(0.5 - 0.315 + (i % 5) * 0.157, 1.64 + floor(i / 5) * 0.08, 0.07, 0.08, 0.08, 0.01, { col: (i + floor(i / 5)) % 2 ? '#22222e' : '#ffffff', r: 0 }); f.box(0.5, 1.84, 0.07, 0.4, 0.09, 0.01, { col: '#22222e', r: 0 }); });
}, { prop_lever: lever() });
export const avenue = (): Part[] => extras('strip', (kit) => {
  const f = kit('floors');
  for (const x of [23, 27.8]) for (const z of [14.05, 16.15]) f.box(x, 0, z, 0.12, 2.3, 0.12, { col: '#ffd45c', r: 0.02, surf: GOLD });
  board(f, 25.4, 14.05, 1.9, 'WASH ME', 0.42, '#6ff2cf', '#1f3a7a');
  // What the wheel turns on, and who it belongs to.
  const w = STRIP_GIGS.wheel!;
  for (const s of [-1, 1]) f.tube([[w.x - 0.95, w.z, w.y], [w.x - 0.95, 0, w.y + s * 1.7]], 0.09, { col: '#c7cff2', seg: 8, surf: METAL });
  f.tube([[w.x - 0.95, 1.5, w.y - 1.17], [w.x - 0.95, 1.5, w.y + 1.17]], 0.06, { col: '#c7cff2', seg: 7, surf: METAL });
  for (const s of [-1, 1]) f.box(w.x - 0.95, 0, w.y + s * 1.7, 0.4, 0.16, 0.4, { col: '#5d6796', r: 0.03 });
  // Somewhere to put your ticket, and a reason not to.
  f.at([5.9, 0, 20.1], () => { f.box(0, 0, 0, 0.5, 0.9, 0.4, { col: worn('#ff5d98', 0.2), r: 0.04 }); f.box(0, 0.9, 0, 0.6, 0.1, 0.5, { col: '#fff1c9', r: 0.03 }); });
  board(f, 20.8, 20.12, 1.62, 'PARK HERE', 0.34, '#ffcb45', '#2a2a52');
  for (const x of [19.9, 21.7]) f.box(x, 0, 20.08, 0.07, 1.7, 0.07, { col: '#5d6796', r: 0.01 });
}, { prop_lever: lever(), prop_spin_brush: brush(), prop_wheel: wheel() });
