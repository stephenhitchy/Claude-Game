import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Reel, type ReelCard } from '../../src/client/reel.ts';
import { paceAt, Replay, Tape } from '../../src/client/replay.ts';
import { Director } from '../../src/client/render3d/view.ts';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import type { RoomView, Snapshot } from '../../src/shared/protocol.ts';
import { Bot, type Lying } from '../../src/shared/sim/bot.ts';
import { MAPS, type MapId } from '../../src/shared/sim/chaos/maps.ts';
import { HIGHLIGHT_BONUS } from '../../src/shared/sim/chaos/highlights.ts';
import { LastSlice } from '../../src/shared/sim/lastSlice.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

/** A round between bots, sent the way a server sends it, with what really happened written down beside it. */
function night(o: { seed: number; n?: number; map?: MapId; seconds?: number; hear?: (k: number) => boolean }) {
  const slots = Array.from({ length: o.n ?? 6 }, (_, i) => i);
  const m = new Mayhem({ seconds: o.seconds ?? 40, slots, seed: o.seed, map: o.map ?? 'corner', humor: 'clean' });
  const bots = slots.map((i) => new Bot(i, makeRng(o.seed * 31 + i)));
  const tape = new Tape();
  const send = (full: boolean) => {
    const text = JSON.stringify({ t: 'snap', r: 3, k: m.tickCount, n: 5000 + (m.tickCount * 1000) / TICK_HZ, ...m.snapshot(full), ...(full ? { full: 1 } : {}) });
    if (o.hear?.(m.tickCount) ?? true) tape.add(JSON.parse(text) as Snapshot);
    return JSON.parse(text) as Snapshot;
  };
  let seen = send(true);
  let loot = seen.l ?? [];
  const truth = new Map<number, Map<number, { x: number; y: number; z: number; dead: boolean }>>();
  const said: Array<{ k: number; e: RoundEvent }> = [];
  while (!m.over) {
    const gear: Lying[] = [];
    m.tick(new Map(bots.map((b, i) => [i, b.think({ p: seen.p, q: seen.q!, w: seen.w }, loot, TICK_DT, gear, m.world.ways)])));
    truth.set(m.tickCount, new Map([...m.world.fighters.values()].map((f) => [f.slot, { x: f.body.x, y: f.body.y, z: f.body.z, dead: f.dead > 0 }])));
    if (m.tickCount % 2 === 0 || m.over) {
      seen = send(!!o.hear && o.hear(m.tickCount) && !o.hear(m.tickCount - 2));
      loot = seen.l ?? loot;
      for (const e of seen.e ?? []) said.push({ k: m.tickCount, e });
    }
  }
  return { m, tape, truth, said };
}

describe('three awards', () => {
  test('they are the biggest numbers there are, and worth two points each', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const { m } = night({ seed });
      const stats = [...m.world.fighters.values()].map((f) => f.stats);
      const most = { deaths: Math.max(...stats.map((s) => s.deaths)), damage: Math.round(Math.max(...stats.map((s) => s.dealt))), kills: Math.max(...stats.map((s) => s.kills)) };
      const before = m.snapshot(true).p.map((r) => [r[0], r[9]] as const);
      const list = m.highlights();
      assert.ok(list.length <= 3);
      assert.deepEqual(list.map((h) => h.id), (['deaths', 'damage', 'kills'] as const).filter((id) => most[id] >= 1));
      for (const h of list) assert.equal(h.value, most[h.id]);
      for (const { slot, score, bonus = 0 } of m.scores()) {
        assert.equal(bonus, list.filter((h) => h.slot === slot).length * HIGHLIGHT_BONUS);
        assert.equal(score, before.find((b) => b[0] === slot)![1] + bonus);
      }
      assert.deepEqual(m.highlights(), list, 'asking twice does not pay twice');
      const scores = m.scores();
      m.awards();
      assert.deepEqual(m.scores(), scores);
    }
  });
  test('each film has the moment in it, and is short', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const { m, said } = night({ seed });
      const list = m.highlights();
      for (const h of list) {
        assert.ok(h.from >= 0 && h.from < h.at && h.at <= h.to && h.to <= m.tickCount);
        assert.ok(h.to - h.from <= 3.4 * TICK_HZ + 1);
        const near = said.filter((s) => Math.abs(s.k - h.at) <= 2).map((s) => s.e);
        if (h.id === 'deaths') assert.ok(near.some((e) => e.k === 'kill' && e.p === h.slot));
        if (h.id === 'kills') assert.ok(near.some((e) => e.k === 'kill' && e.by === h.slot && e.p === h.other));
        if (h.id === 'damage') assert.ok(near.some((e) => e.k === 'hit' && e.p === h.other));
        assert.doesNotMatch(h.line, /undefined|NaN|\{-/);
      }
    }
  });
  test('none before the end, none alone, none for doing nothing, and none in Classic', () => {
    const m = new Mayhem({ seconds: 1, slots: [0, 1], seed: 4, humor: 'clean' });
    assert.deepEqual(m.highlights(), []);
    while (!m.over) m.tick(new Map());
    assert.deepEqual(m.highlights(), []);
    const alone = night({ seed: 2, n: 1, seconds: 10 }).m;
    assert.deepEqual(alone.highlights(), []);
    assert.equal(new LastSlice({ seconds: 1, slots: [0, 1], seed: 1 }).awards().length >= 0 && 'highlights' in LastSlice.prototype, false);
  });
  test('somebody who left takes nothing with them', () => {
    const { m } = night({ seed: 3 });
    const gone = night({ seed: 3 }).m;
    const top = m.highlights().at(-1)!.slot;
    gone.removePlayer(top);
    assert.ok(gone.highlights().every((h) => h.slot !== top));
  });
});

describe('played back', () => {
  test('it is what happened: same people, same places, same bangs', () => {
    for (const map of ['corner', 'yard'] as const) {
      const { m, tape, truth, said } = night({ seed: 5, map });
      for (const h of m.highlights()) {
        assert.ok(tape.has(h));
        const r = new Replay(tape, MAPS[map], h);
        const heard: RoundEvent[] = [];
        r.onEvents = (e) => heard.push(...e);
        let out = 0;
        let frames = 0;
        while (!r.over) {
          r.step(1 / 60);
          const tick = h.at + r.from * TICK_HZ;
          const there = truth.get(Math.round(tick));
          for (const o of r.view().owls) {
            const t = there?.get(o.slot);
            if (!t || t.dead || o.dead > 0) continue;
            frames++;
            if (Math.hypot(o.x - t.x, o.y - t.y, o.z - t.z) > 0.9) out++;
          }
        }
        assert.ok(frames > 100 && out / frames < 0.02, `${out} of ${frames} out of place`);
        const loud = said.filter((s) => s.k > h.from + 4 && s.k < h.to - 4 && (s.e.k === 'kill' || s.e.k === 'boom'));
        for (const s of loud) assert.ok(heard.some((e) => JSON.stringify(e) === JSON.stringify(s.e)), `missed a ${s.e.k}`);
        assert.ok(heard.length < said.length, 'and not the whole round again');
      }
    }
  });
  test('what was broken by then is broken, and what was not is not', () => {
    const { m, tape, said } = night({ seed: 5 });
    const h = m.highlights().toSorted((a, b) => b.from - a.from)[0]!;
    const things = new Replay(tape, MAPS.corner, h).view().things!;
    const broke = new Map(said.filter((s) => s.e.k === 'break').map((s) => [(s.e as { id: number }).id, s.k]));
    let checked = 0;
    for (const t of things) {
      if (t.id >= MAPS.corner.layout.length || !t.fixed) continue;
      const k = broke.get(t.id);
      if (k !== undefined && Math.abs(k - h.from) < 4) continue;
      checked++;
      assert.equal(t.broken, k !== undefined && k < h.from, `${t.kind} ${t.id}`);
    }
    assert.ok(checked > 3);
  });
  test('time slows down for the moment, and only for that', () => {
    assert.equal(paceAt(-1), 1);
    assert.equal(paceAt(1.5), 1);
    assert.ok(paceAt(0) < 0.3 && paceAt(0.3) < 0.3);
    const { m, tape } = night({ seed: 5 });
    const h = m.highlights()[0]!;
    const length = (calm: boolean) => {
      const r = new Replay(tape, MAPS.corner, h, calm);
      let t = 0;
      while (!r.over) (r.step(1 / 60), (t += 1 / 60));
      return t;
    };
    const film = (h.to - h.from) / TICK_HZ;
    assert.ok(Math.abs(length(true) - film) < 0.1, 'not at all with reduced motion');
    assert.ok(length(false) > film + 0.7 && length(false) < film + 2.2);
  });
  test('late, cut off, or not there: a card instead of a film, and never a wrong one', () => {
    const { m } = night({ seed: 5 });
    const h = m.highlights().at(-1)!;
    assert.ok(!new Tape().has(h));
    assert.ok(!night({ seed: 5, hear: (k) => k > h.at + 2 }).tape.has(h), 'arrived after it');
    // Dropped out for five seconds, well before, and came back.
    const gap = night({ seed: 5, hear: (k) => k < h.from - 260 || k > h.from - 110 });
    assert.ok(gap.tape.has(h));
    const [a, b] = [new Replay(gap.tape, MAPS.corner, h), new Replay(night({ seed: 5 }).tape, MAPS.corner, h)];
    const where = (r: Replay) => r.view().owls.map((o) => [o.slot, o.x.toFixed(2), o.y.toFixed(2)]);
    assert.deepEqual(where(a), where(b));
  });
  test('the tape forgets the last round, and does not fill up with countdown', () => {
    const t = new Tape();
    const s = (r: number, k: number, full = false) => ({ t: 'snap', r, k, n: k, p: [], l: [], ...(full ? { full: 1 } : {}) }) as unknown as Snapshot;
    for (let i = 0; i < 9000; i++) t.add(s(1, i));
    assert.ok(t.shots.length <= 7500);
    t.add(s(2, 0, true));
    for (let i = 0; i < 40; i++) t.add(s(2, 0));
    assert.equal(t.shots.length, 1);
    t.add(s(1, 99));
    assert.equal(t.shots.length, 1, 'something late from the last one');
  });
});

describe('the show', () => {
  const show = (calm = false, seed = 5) => {
    const { m, tape } = night({ seed });
    const list = m.highlights();
    const cards: Array<ReelCard | null> = [];
    const room = { phase: 'results', players: list.map((h) => ({ id: `p${h.slot}`, slot: h.slot })), results: {} } as unknown as RoomView;
    const reel = new Reel(tape, MAPS.corner, room, list, calm, { events: () => {}, card: (c) => cards.push(c) });
    return { reel, cards, list };
  };
  test('every award gets a title, a film, its points, and then the next one', () => {
    const { reel, cards, list } = show();
    let t = 0;
    const takes = new Set<number>();
    while (!reel.done && t < 60) {
      takes.add(reel.take);
      const src = reel.source({ scene: 'tv', room: null, you: null } as never);
      assert.equal(src.room!.phase, 'playing', 'nobody is let into the club yet');
      assert.ok(src.pace! > 0 && src.pace! <= 1);
      reel.step(1 / 60);
      t += 1 / 60;
    }
    assert.ok(reel.done && t < 21, `${t.toFixed(1)} seconds`);
    assert.equal(cards.at(-1), null);
    assert.equal(takes.size, list.length, 'a clean cut for each');
    for (const [i, h] of list.entries()) {
      const mine = cards.filter((c) => c?.i === i);
      assert.deepEqual(mine.map((c) => [c!.rolling, c!.paid]), [[false, false], [true, false], [true, true]], h.id);
      assert.ok(mine.every((c) => c!.h === h));
    }
  });
  test('one can be skipped, or all of them, and skipping twice is harmless', () => {
    const { reel, cards } = show();
    reel.next();
    assert.equal(cards.at(-1)!.i, 1);
    reel.stop();
    reel.stop();
    reel.step(1);
    assert.ok(reel.done);
    assert.equal(cards.filter((c) => c === null).length, 1);
  });
  test('the camera has both of them in it when they fit, and whoever it happened to when they do not', () => {
    const d = new Director();
    const at = (x: number, y: number, z = 0, dead = 0) => ({ x, y, z, vx: 0, vy: 0, dead });
    const settle = (a: ReturnType<typeof at>, b: ReturnType<typeof at> | null) => {
      let s = d.update(1 / 60, a, b, 16 / 9)!;
      for (let i = 0; i < 200; i++) s = d.update(1 / 60, a, b, 16 / 9)!;
      return s;
    };
    const near = settle(at(8, 6), at(10, 6));
    const far = settle(at(8, 6), at(13, 6));
    assert.ok(far.tall > near.tall);
    d.cut();
    const alone = settle(at(3, 3), at(17, 12));
    assert.ok(alone.tall < 8 && Math.hypot(alone.x - 3, alone.y - 3) < 2.5, 'too far apart: the victim');
    // Knocked out and back on the other side of the street: stay where it happened.
    const after = settle(at(16, 11, 0, 0), null);
    assert.ok(Math.hypot(after.x - 3, after.y - 3) < 2.5);
  });
});
