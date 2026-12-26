import type { StreetMap } from '../shared/sim/chaos/maps.ts';
import { FLOCK, gooseAt, reachOf, SHOW_IDS, type ShowId, SHOWS, SLIPPER } from '../shared/sim/chaos/shows.ts';
import type { ShowRow } from '../shared/sim/round.ts';

/** A big event as drawn: the server's row, brought up to the moment. Both views draw from this. */
export interface ShowView {
  id: ShowId;
  /** 0 coming, 1 on, 2 between two goes. */
  stage: number;
  /** Seconds left of that. */
  left: number;
  /** Seconds since this go began. */
  on: number;
  x: number;
  y: number;
  a: number;
  n: number;
}
/** `late` is how long ago the row was true, in ms. */
export function showView(row: ShowRow | null | undefined, late: number): ShowView | null {
  const id = row && SHOW_IDS[row[0]];
  if (!row || !id) return null;
  const k = Math.max(0, Math.min(250, late)) / 1000;
  return { id, stage: row[1], left: Math.max(0, row[2] / 1000 - k), on: row[7] / 1000 + k, x: row[3] / 100, y: row[4] / 100, a: row[5] / 100, n: row[6] };
}
/** The line under the clock while one is on. */
export function showAim(v: ShowView): string {
  const { title, aim } = SHOWS[v.id];
  if (v.stage === 0) return `${title} in ${Math.max(1, Math.ceil(v.left))}`;
  return v.id === 'pigeons' ? `${aim}. ${Math.ceil(v.left)}` : aim;
}

/** Crosses on the ground where the eggs are going, across and along the line. */
export function strip(map: StreetMap, v: Pick<ShowView, 'x' | 'y' | 'a'>): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const far = reachOf(map) - 7;
  for (let s = -far; s <= far; s += 1.5) for (let i = 0; i < FLOCK.n; i++) {
    const off = (i - (FLOCK.n - 1) / 2) * FLOCK.wide;
    const [x, y] = [v.x + Math.cos(v.a) * s - Math.sin(v.a) * off, v.y + Math.sin(v.a) * s + Math.cos(v.a) * off];
    if (x > 0.3 && y > 0.3 && x < map.w - 0.3 && y < map.d - 0.3) out.push({ x, y });
  }
  return out;
}
/** Where they are now, and how far each is into a flap. */
export function flock(map: StreetMap, v: ShowView): Array<{ x: number; y: number; z: number; a: number; flap: number }> {
  if (v.id !== 'geese' || v.stage !== 1) return [];
  return Array.from({ length: FLOCK.n }, (_, i) => ({ ...gooseAt(map, v.x, v.y, v.a, i, v.on), z: FLOCK.high + 0.35 * Math.sin(v.on * 3 + i * 1.7), a: v.a, flap: Math.sin(v.on * 11 + i * 0.9) }));
}
/** How high up the slipper is, and how sure it is. 1 is about to land. */
export function slipperAt(v: ShowView): { up: number; sure: number } {
  const all = SLIPPER.track + SLIPPER.lock;
  if (v.stage === 2) {
    // Down, a moment to think about it, and away.
    const t = SLIPPER.down - v.left;
    return { up: t < 0.24 ? 0 : 9 * ((t - 0.24) / (SLIPPER.down - 0.24)) ** 2, sure: 0 };
  }
  if (v.stage === 0) return { up: 13, sure: 0 };
  const t = all - v.left;
  // It hangs there while it makes up its mind, draws back, and then it is very quick.
  const drop = Math.max(0, 1 - v.left / 0.17);
  return { up: v.left < 0.17 ? 7.6 * (1 - drop * drop) : 5.6 + 2 * Math.min(1, t / 0.5) + 3 * Math.max(0, 1 - t / 0.35), sure: Math.min(1, t / all) };
}
