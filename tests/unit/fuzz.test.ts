import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ARENA } from '../../src/shared/sim/arena.ts';
import { CHAOS, CHAOS_IDS, LIMITS, type ChaosSettings } from '../../src/shared/sim/chaos/settings.ts';
import { THING_KINDS, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { ODDITIES, type OddityId } from '../../src/shared/sim/chaos/oddities.ts';
import { WEAPON_IDS, weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

/**
 * Owls on the worst night of their lives: random inputs, random weapons, and
 * random objects dropped in at random. Every tick must keep its promises.
 */
function night(seed: number, chaos: ChaosSettings, o: { seconds: number; owls: number; meddle: boolean }) {
  const m = new Mayhem({ seconds: o.seconds, slots: Array.from({ length: o.owls }, (_, i) => i), seed, chaos, humor: 'dark' });
  const rng = makeRng(seed * 7 + 1);
  const w = m.world;
  const held = new Map<number, Input>();
  const lived = new Map<number, number>();
  let worstMs = 0;
  let deepest = 0;
  const trace: unknown[] = [];
  while (!m.over) {
    for (let s = 0; s < o.owls; s++) {
      if (rng() < 0.12) {
        const a = rng() * 7;
        held.set(s, { x: Math.cos(a), y: Math.sin(a), dash: rng() < 0.2, aim: rng() * 6.28 - 3.14, buttons: Math.floor(rng() * 32), lag: rng() * 400 });
      }
    }
    if (o.meddle && rng() < 0.05) {
      const kind = THING_KINDS[Math.floor(rng() * THING_KINDS.length)] as ThingKind;
      const t = w.spawn(kind, rng() * ARENA.w, rng() * ARENA.d, rng() * 12, -1);
      if (t) Object.assign(t, { vx: (rng() - 0.5) * 60, vy: (rng() - 0.5) * 60, fuse: rng() < 0.3 ? rng() * 2 : 0, bounces: Math.floor(rng() * 10), flight: rng() });
      const f = w.fighters.get(Math.floor(rng() * o.owls))!;
      const id = WEAPON_IDS[Math.floor(rng() * WEAPON_IDS.length)]!;
      if (id !== 'wing') f[weapon(id).slot === 'item' ? 'item' : 'hand'] = { id, charges: 3, mut: rng() < 0.3 ? 'giant' : rng() < 0.5 ? 'triplets' : 'none' };
      if (rng() < 0.15) {
        const ids = Object.keys(ODDITIES) as OddityId[];
        w.odd(ids[Math.floor(rng() * ids.length)]!, Math.floor(rng() * o.owls), -1);
      }
      if (rng() < 0.1) m.setAway(Math.floor(rng() * o.owls), rng() < 0.5);
    }
    const t0 = performance.now();
    m.tick(held);
    worstMs = Math.max(worstMs, performance.now() - t0);

    assert.ok(w.things.size <= w.map.layout.length + LIMITS.extras, `${w.things.size} things`);
    assert.ok(w.zones.length <= LIMITS.zones);
    assert.ok(w.causes.size <= LIMITS.causes);
    for (const t of w.things.values()) {
      assert.ok(Number.isFinite(t.x + t.y + t.z + t.vx + t.vy + t.vz + t.a), `${t.kind} at ${t.x},${t.y},${t.z}`);
      assert.ok(t.fixed || Math.hypot(t.vx, t.vy) <= LIMITS.speed + 1e-6, `${t.kind} going ${Math.hypot(t.vx, t.vy)}`);
      assert.ok(t.x > -9 && t.y > -1 && t.x < ARENA.w + 40 && t.y < ARENA.d + 40, `${t.kind} at ${t.x},${t.y}`);
      deepest = Math.max(deepest, w.causes.depth(t.cause));
    }
    for (const f of w.fighters.values()) {
      const b = f.body;
      assert.ok(Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz + f.hp));
      assert.ok(f.dead <= w.rules.respawn, 'nobody waits longer than a respawn');
      assert.ok(f.hp <= w.rules.health && (f.dead > 0 || f.hp > 0), `hp ${f.hp}, dead ${f.dead}`);
      assert.ok(b.x > -0.01 && b.y > -0.01 && b.x < ARENA.w + 15 && b.y < ARENA.d + 15, `owl at ${b.x},${b.y}`);
      if (f.dead <= 0) lived.set(f.slot, (lived.get(f.slot) ?? 0) + 1);
    }
    for (const s of m.scores()) assert.ok(s.score >= 0 && Number.isInteger(s.score));
    const snap = m.snapshot(false);
    if (m.tickCount % 30 === 0) trace.push(snap.p, snap.o?.length, snap.e?.length);
  }
  return { m, worstMs, deepest, lived, trace };
}

describe('random nights', () => {
  for (const id of CHAOS_IDS) {
    test(`30 random rounds of ${CHAOS[id].name} keep every limit`, () => {
      let deepest = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const r = night(seed, CHAOS[id].settings, { seconds: 20, owls: 2 + (seed % 7), meddle: true });
        deepest = Math.max(deepest, r.deepest);
        for (const [slot, ticks] of r.lived) {
          const f = r.m.world.fighters.get(slot)!;
          // Somebody still out when it stops has not started another life.
          const lives = f.stats.deaths + (f.dead > 0 ? 0 : 1);
          assert.ok(ticks / Math.max(1, lives) > 2 * 30, `owl ${slot} lasted ${ticks} ticks over ${lives} lives (seed ${seed})`);
        }
        assert.ok(r.worstMs < 60, `one tick took ${r.worstMs.toFixed(1)}ms`);
      }
      assert.ok(deepest <= LIMITS.chainDepth, `a chain reached ${deepest} links`);
    });
  }

  test('every setting at its maximum at once is still stable', () => {
    const wild: ChaosSettings = { gravity: 0.3, knockback: 2.5, projectileSpeed: 1.6, ricochets: 10, toughness: 0.3, blastRadius: 1.8, weirdness: 1, malfunction: 0.6, selfDamage: 2, rareDeaths: 10, events: 10 , shows: 4};
    for (let seed = 1; seed <= 12; seed++) night(seed, wild, { seconds: 25, owls: 8, meddle: true });
  });

  test('the same seed and inputs replay exactly, jokes included', () => {
    for (const id of CHAOS_IDS) {
      const [a, b] = [1, 2].map(() => {
        const r = night(77, CHAOS[id].settings, { seconds: 15, owls: 6, meddle: true });
        return JSON.stringify([r.trace, r.m.scores(), r.m.awards(), r.m.certificates()]);
      });
      assert.equal(a, b);
    }
  });

  test('a wall of ducks burns out instead of running forever', () => {
    const m = new Mayhem({ seconds: 20, slots: [0], seed: 1, chaos: CHAOS.wth.settings });
    for (let i = 0; i < 60; i++) {
      const d = m.world.spawn('duck', 1 + (i % 12) * 1.3, 5 + Math.floor(i / 12) * 1.2, 0, -1);
      if (d) d.fuse = 0.5;
    }
    let booms = 0;
    let most = 0;
    while (!m.over) {
      m.tick(new Map());
      const n = (m.snapshot(false).e ?? []).filter((e) => e.k === 'boom').length;
      booms += n;
      most = Math.max(most, n);
    }
    assert.ok(most <= LIMITS.blastsPerTick, `${most} blasts in one tick`);
    assert.ok(booms >= 10 && booms < 120);
  });
});
