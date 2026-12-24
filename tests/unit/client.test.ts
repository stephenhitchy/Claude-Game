import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';
import { ServerClock } from '../../src/client/net/clock.ts';
import { GameClient } from '../../src/client/net/game.ts';
import { encodeQr } from '../../src/client/qr.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/protocol.ts';
import { LastSlice } from '../../src/shared/sim/lastSlice.ts';
import type { Input } from '../../src/shared/sim/movement.ts';

const TICK_MS = TICK_DT * 1000;

/**
 * A server and a phone in one process on a fake clock, with delay between
 * them. Mirrors the room's queue: one input per tick, held when none arrive.
 */
function simulate(opts: { delay: number; jitter: number; ms: number; input: (t: number) => Input; stall?: [number, number] }) {
  const round = new LastSlice({ seconds: 60, slots: [0, 1], seed: 5 });
  const phone = new GameClient();
  phone.slot = 0;
  phone.playing = true;
  phone.clock.seed(0, 0);
  const up: Array<{ at: number; s: number; i: Input }> = [];
  const down: Array<{ at: number; snap: Snapshot }> = [];
  const queue: Array<{ s: number; i: Input }> = [];
  let held: Input = { x: 0, y: 0, dash: false };
  let ack = -1;
  let r = 1;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let now = 0;
  let upAt = 0;
  let downAt = 0;
  const lag = () => {
    const stalled = opts.stall && now >= opts.stall[0] && now < opts.stall[1] ? opts.stall[1] - now : 0;
    return opts.delay + rnd() * opts.jitter + stalled;
  };
  phone.readInput = () => opts.input(now);
  phone.sendInput = (s, i) => up.push({ at: (upAt = Math.max(upAt, now + lag())), s, i });

  const frames: Array<{ t: number; x: number; y: number; ox: number; step: number }> = [];
  let nextTick = 0;
  let last: { x: number; y: number } | null = null;
  for (; now < opts.ms; now += 1000 / 60) {
    while (up.length && up[0]!.at <= now) queue.push(up.shift()!);
    while (nextTick <= now) {
      let q = queue.shift();
      if (q && queue.length > 3) q = queue.shift()!;
      if (q) {
        ack = q.s;
        held = { ...q.i, dash: false };
      }
      // The other owl walks in a slow circle.
      round.tick(new Map([[0, q?.i ?? held], [1, { x: Math.cos(nextTick / 900), y: Math.sin(nextTick / 900), dash: false }]]));
      if (round.tickCount % 2 === 0) {
        const snap: Snapshot = { t: 'snap', r: 1, k: round.tickCount, n: nextTick, a: [[0, ack]], ...round.snapshot(false) };
        down.push({ at: (downAt = Math.max(downAt, now + lag())), snap: JSON.parse(JSON.stringify(snap)) as Snapshot });
      }
      nextTick += TICK_MS;
    }
    while (down.length && down[0]!.at <= now) phone.onSnapshot(down.shift()!.snap, now);
    phone.update(1000 / 60);
    const v = phone.view(now);
    const me = v.owls.find((o) => o.slot === 0);
    const other = v.owls.find((o) => o.slot === 1);
    if (me && other) {
      frames.push({ t: now, x: me.x, y: me.y, ox: other.x, step: last ? Math.hypot(me.x - last.x, me.y - last.y) : 0 });
      last = { x: me.x, y: me.y };
    }
  }
  return { phone, frames, truth: round.snapshot(true).p.find((p) => p[0] === 0)! };
}

describe('client prediction', () => {
  const loop = (t: number): Input => ({ x: Math.cos(t / 700), y: Math.sin(t / 500), dash: Math.floor(t / 33) % 80 === 40 });

  test('your owl responds on the next frame, not after a round trip', () => {
    const { frames } = simulate({ delay: 200, jitter: 0, ms: 1600, input: (t) => ({ x: t > 900 ? 1 : 0, y: 0, dash: false }) });
    const still = frames.find((f) => f.t > 890)!.x;
    const moved = frames.find((f) => f.t > 1000)!.x;
    assert.ok(Math.abs(moved - still) > 0.1, `moved ${Math.abs(moved - still)} within 100ms on a 400ms round trip`);
  });

  for (const [delay, jitter] of [[15, 5], [60, 40], [150, 80]] as const) {
    test(`motion stays smooth at ${delay}ms each way with ${jitter}ms of jitter`, () => {
      const { frames } = simulate({ delay, jitter, ms: 9000, input: loop });
      const settled = frames.filter((f) => f.t > 1200);
      // The fastest honest frame is a dash: 13.5 tiles/s is 0.23 tiles.
      const jumps = settled.filter((f) => f.step > 0.42);
      assert.ok(jumps.length <= 3, `${jumps.length} visible jumps, worst ${Math.max(...settled.map((f) => f.step)).toFixed(2)}`);
      const back = settled.filter((f, i) => i && Math.abs(f.ox - settled[i - 1]!.ox) > 0.3).length;
      assert.equal(back, 0, 'the other owl never teleports');
    });
  }

  test('prediction and server agree once you stop', () => {
    const { phone, frames, truth } = simulate({ delay: 120, jitter: 60, ms: 8000, input: (t) => (t < 6500 ? loop(t) : { x: 0, y: 0, dash: false }) });
    const end = frames.at(-1)!;
    assert.ok(Math.hypot(end.x - truth[1] / 100, end.y - truth[2] / 100) < 0.05);
    assert.ok(phone.correction < 0.03);
  });

  test('recovers from a one-second network stall', () => {
    const { frames, truth } = simulate({
      delay: 60, jitter: 20, ms: 9000, stall: [3000, 4000],
      input: (t) => (t < 7000 ? loop(t) : { x: 0, y: 0, dash: false }),
    });
    const end = frames.at(-1)!;
    assert.ok(Math.hypot(end.x - truth[1] / 100, end.y - truth[2] / 100) < 0.05);
  });

  test('late snapshots from the previous round are ignored', () => {
    const g = new GameClient();
    const snap = (r: number, k: number, x: number): Snapshot => ({ t: 'snap', r, k, n: k * 33, p: [[0, x, 700, 0, 0, 0, 0, 0, 0, 0, 0]], l: [] });
    g.onSnapshot(snap(2, 4, 500), 0);
    g.onSnapshot(snap(1, 900, 100), 0);
    g.onSnapshot(snap(2, 2, 100), 0);
    assert.equal(g.latest[0]![1], 500);
  });
});

test('the clock trusts the fastest round trip', () => {
  const c = new ServerClock();
  c.sample(0, 5100, 200);
  c.sample(1000, 6010, 1020);
  c.sample(2000, 7400, 2600);
  assert.equal(c.offset, 5000);
});

describe('QR codes', () => {
  const pack = (url: string) => {
    const g = encodeQr(url);
    return { size: g.length, hash: createHash('sha1').update(g.map((r) => r.map(Number).join('')).join('\n')).digest('hex').slice(0, 12) };
  };
  test('match the grids that a separate decoder (OpenCV) read back correctly', () => {
    assert.deepEqual(pack('https://a.co/K7QX2M'), QR_GOLDEN[0]);
    assert.deepEqual(pack('https://after-hours.onrender.com/K7QX2M'), QR_GOLDEN[1]);
    assert.deepEqual(pack('https://after-hours-party-game-xyz1.onrender.com/tv/K7QX2M'), QR_GOLDEN[2]);
  });
  test('refuses text that will not fit', () => {
    assert.throws(() => encodeQr('x'.repeat(200)));
  });
});
const QR_GOLDEN = [
  { size: 25, hash: '0675b448d002' },
  { size: 29, hash: '3f8f60877660' },
  { size: 33, hash: '75c261fc703e' },
];
