import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Staged } from '../../scripts/film/staged.ts';
import { MEET_SCENES } from '../../scripts/film/meet.ts';
import { FAME_SCENES } from '../../scripts/film/fame.ts';
import { FIGHT_SCENES } from '../../scripts/film/fights.ts';
import { OFFICE_SCENES } from '../../scripts/film/office.ts';
import { ROPE_SCENES } from '../../scripts/film/ropes.ts';
import { TRICK_SCENES } from '../../scripts/film/tricks.ts';
import { go, on, wait, YARD_SCENES } from '../../scripts/film/yard.ts';
import { GameClient } from '../../src/client/net/game.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/protocol.ts';
import type { Input } from '../../src/shared/sim/movement.ts';

const TICK_MS = TICK_DT * 1000;
const STILL: Input = { x: 0, y: 0, dash: false };

const SCENES: Record<string, () => Staged> = {
  ...YARD_SCENES,
  ...TRICK_SCENES,
  ...ROPE_SCENES,
  ...MEET_SCENES,
  ...FAME_SCENES,
  ...FIGHT_SCENES,
  ...OFFICE_SCENES,
  /** From the start of a round, because the train runs on the round's clock. */
  train: on('corner', 3, (s) => {
    s.put(0, 4.2, 11.4); s.put(1, 9, 9); s.put(2, 2.6, 11.8);
  }, { 0: [wait(5.4), go(6.4, 11.1, 0.15), wait(4)] }),
};

/** What everybody pressed in a scene, so that it can be pressed again from the far end of a slow connection. */
function script(name: string, ticks: number): Array<Record<number, Input>> {
  const { street, inputs } = SCENES[name]!();
  return Array.from({ length: ticks }, (_, i) => {
    const now = Object.fromEntries(Object.entries(inputs(i)).map(([k, v]) => [k, { ...STILL, ...v }]));
    street.run(TICK_DT, () => now);
    return now;
  });
}

interface Seen { x: number; y: number; z: number; ground: number }
/**
 * One of those scenes on a server, with two screens: the one belonging to
 * whoever is doing it, and one belonging to somebody watching. `gone` is when
 * the first of them loses the connection, and for how long.
 */
function online(name: string, seconds: number, o: { delay: number; jitter: number; gone?: [number, number] }) {
  const ticks = Math.round(seconds * 30);
  const played = script(name, ticks);
  const { street } = SCENES[name]!();
  const round = street.m;
  const make = (slot: number) => Object.assign(new GameClient(), { slot, playing: true, map: round.world.map });
  const screens = [make(0), make(2)];
  let r = 9;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const up: Array<{ at: number; s: number; i: Input }> = [];
  const down = screens.map(() => [] as Array<{ at: number; snap: Snapshot }>);
  const queue: Array<{ s: number; i: Input }> = [];
  let [now, upAt, ack, sent, nextTick] = [0, 0, -1, 0, 0];
  const downAt = [0, 0];
  let held = STILL;
  const away = () => !!o.gone && now >= o.gone[0] * 1000 && now < o.gone[1] * 1000;
  const lag = () => o.delay + rnd() * o.jitter;
  screens[0]!.clock.seed(0, 0);
  screens[1]!.clock.seed(0, 0);
  screens[0]!.readInput = () => played[Math.min(ticks - 1, sent++)]?.[0] ?? STILL;
  screens[0]!.sendInput = (s, i) => {
    if (!away()) up.push({ at: (upAt = Math.max(upAt, now + lag())), s, i });
  };
  const seen: Seen[][] = [[], []];
  const truth: Seen[] = [];
  let back = false;
  for (; now < seconds * 1000 + 900; now += 1000 / 60) {
    while (up.length && up[0]!.at <= now) queue.push(up.shift()!);
    while (nextTick <= now) {
      let q = queue.shift();
      if (q && queue.length > 3) q = queue.shift()!;
      if (q) [ack, held] = [q.s, { ...q.i, dash: false }];
      const others = Object.entries(played[Math.min(ticks - 1, round.tickCount)] ?? {}).filter(([k]) => k !== '0').map(([k, v]) => [Number(k), v] as const);
      round.tick(new Map([[0, q?.i ?? held], ...others]));
      if (round.tickCount % 2 === 0) {
        // One for everybody. Whoever has just come back needs all of it.
        const full = (back && !away()) || round.tickCount < 4;
        back = away();
        const text = JSON.stringify({ t: 'snap', r: 1, k: round.tickCount, n: nextTick, a: [[0, ack]], ...round.snapshot(full), ...(full ? { full: 1 } : {}) } satisfies Snapshot);
        screens.forEach((_s, i) => {
          if (i === 0 && away()) return;
          down[i]!.push({ at: (downAt[i] = Math.max(downAt[i]!, now + lag())), snap: JSON.parse(text) as Snapshot });
        });
      }
      nextTick += TICK_MS;
    }
    const f = street.owl(0).body;
    truth.push({ x: f.x, y: f.y, z: f.z, ground: f.floor });
    screens.forEach((g, i) => {
      while (down[i]!.length && down[i]![0]!.at <= now) g.onSnapshot(down[i]!.shift()!.snap, now);
      g.update(1000 / 60);
      const me = g.view(now).owls.find((q) => q.slot === 0);
      if (me) seen[i]!.push({ x: me.x, y: me.y, z: me.z, ground: me.ground ?? 0 });
    });
  }
  return { mine: seen[0]!, theirs: seen[1]!, truth, street, screens };
}
const gap = (a: Seen, b: Seen) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const top = (l: Seen[]) => Math.max(...l.map((s) => s.z));
const jumps = (l: Seen[], far: number) => l.slice(1).filter((s, i) => gap(s, l[i]!) > far).length;

describe('floors and what they do, over a bad connection', () => {
  for (const [name, seconds] of [['ramp', 3], ['climb', 4.5], ['glide', 4], ['lift', 6.5], ['train', 9], ['belt', 4.4], ['awning', 4], ['fan', 4.4], ['board', 5], ['weir', 6]] as const) for (const [delay, jitter] of [[20, 10], [110, 60]] as const) {
    test(`${name}, ${delay}ms away: your screen, their screen and the server all end up in the same place`, () => {
      const { mine, theirs, truth } = online(name, seconds, { delay, jitter });
      const end = truth.at(-1)!;
      // Still being carried along by something, the later screen is that much behind.
      const late = 0.06 + gap(end, truth.at(-20)!);
      assert.ok(gap(mine.at(-1)!, end) < late, `mine is ${gap(mine.at(-1)!, end).toFixed(2)} out`);
      assert.ok(gap(theirs.at(-1)!, end) < late, `theirs is ${gap(theirs.at(-1)!, end).toFixed(2)} out`);
      assert.ok(Math.abs(mine.at(-1)!.ground - end.ground) < 0.06 && Math.abs(theirs.at(-1)!.ground - end.ground) < 0.06, 'and on the same floor');
      // Falling at full tilt is 0.3 of a tile a frame.
      assert.ok(jumps(mine.slice(70), 0.45) <= 2, `${jumps(mine.slice(70), 0.45)} jumps on mine`);
      assert.ok(jumps(theirs.slice(70), 0.45) <= 2, `${jumps(theirs.slice(70), 0.45)} jumps on theirs`);
      assert.ok(Math.abs(top(theirs) - top(truth)) < 0.35 && Math.abs(top(mine) - top(truth)) < 0.5, `as high: ${top(truth).toFixed(2)}, ${top(mine).toFixed(2)}, ${top(theirs).toFixed(2)}`);
    });
  }
  for (const [name, seconds] of [['hook', 3.4], ['drift', 4.6], ['shopping', 5], ['airmail', 6], ['raft', 6], ['fizz', 4], ['meeting', 4], ['sniper', 4], ['aurum', 4], ['bow', 4], ['lance', 4], ['gunship', 6], ['maul', 4], ['piston', 3], ['graviton', 4], ['magnum', 4], ['veil', 4], ['solo', 4.5], ['refused', 4]] as const) for (const [delay, jitter] of [[20, 10], [110, 60]] as const) {
    test(`${name}, ${delay}ms away: whatever has hold of you, everybody agrees where you are`, () => {
      const { mine, theirs, truth } = online(name, seconds, { delay, jitter });
      const end = truth.at(-1)!;
      const late = 0.08 + gap(end, truth.at(-20)!);
      assert.ok(gap(mine.at(-1)!, end) < late, `mine is ${gap(mine.at(-1)!, end).toFixed(2)} out`);
      assert.ok(gap(theirs.at(-1)!, end) < late, `theirs is ${gap(theirs.at(-1)!, end).toFixed(2)} out`);
      assert.ok(jumps(mine.slice(70), 0.7) <= 3, `${jumps(mine.slice(70), 0.7)} jumps on mine`);
      assert.ok(Math.abs(top(mine) - top(truth)) < 0.8, `as high: ${top(truth).toFixed(2)}, ${top(mine).toFixed(2)}`);
    });
  }
  test('an umbrella is up when you put it up, and a fall under it is as slow on your own screen', () => {
    const { mine, truth } = online('drift', 3, { delay: 150, jitter: 0 });
    // Halfway down, and never more than a stride from the truth of a moment later.
    const worst = Math.max(...mine.slice(40, 150).map((m, i) => Math.min(...truth.slice(i + 40, i + 62).map((q) => Math.abs(q.z - m.z)))));
    assert.ok(worst < 0.35, worst.toFixed(2));
  });
  test('a jump starts on the frame you ask for it, and not when the server says so', () => {
    const { mine, truth } = online('glide', 3, { delay: 150, jitter: 0 });
    const off = (l: Seen[]) => l.findIndex((s) => s.z > 5.05);
    assert.ok(off(truth) - off(mine) >= 8, `${off(truth) - off(mine)} frames sooner`);
  });
  test('scaffolding that comes down comes down for everybody', () => {
    const { mine, theirs, street, screens } = online('collapse', 5, { delay: 60, jitter: 30 });
    assert.ok(street.find('scaffold').broken);
    const id = street.find('scaffold').id;
    for (const g of screens) assert.ok(g.view(1e9).things!.find((t) => t.id === id)!.broken);
    assert.ok(mine.at(-1)!.z < 0.05 && theirs.at(-1)!.z < 0.05 && mine.at(-1)!.ground < 0.05, 'nobody is left standing on nothing');
  });
  test('losing the connection in the air, and coming back on the ground', () => {
    const { mine, truth } = online('glide', 6, { delay: 40, jitter: 20, gone: [1.6, 3.6] });
    assert.ok(gap(mine.at(-1)!, truth.at(-1)!) < 0.06);
  });
  test('losing it on a lift, and coming back upstairs', () => {
    const { mine, theirs, truth } = online('lift', 7.5, { delay: 40, jitter: 20, gone: [2.4, 4.4] });
    assert.ok(truth.at(-1)!.z > 2.3);
    assert.ok(gap(mine.at(-1)!, truth.at(-1)!) < 0.06 && gap(theirs.at(-1)!, truth.at(-1)!) < 0.06);
  });
});
