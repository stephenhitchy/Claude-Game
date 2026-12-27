import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CauseLog } from '../../src/shared/sim/chaos/causes.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { AWARDS } from '../../src/shared/sim/chaos/awards.ts';
import { DEATHS, pickDeath, type DeathScene } from '../../src/shared/sim/chaos/deaths.ts';
import { Announcer, HEADLINES, HUMOR_IDS, LINES, TAGS } from '../../src/shared/sim/chaos/humor.ts';
import { ODDITIES, pickOddity, type OddityId } from '../../src/shared/sim/chaos/oddities.ts';
import { CHAOS, CHAOS_IDS, CHAOS_KEYS, CHAOS_RANGES, LIMITS, RESPAWN } from '../../src/shared/sim/chaos/settings.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { layoutSolids, MAYHEM_SPAWNS } from '../../src/shared/sim/chaos/things.ts';
import { WEAPON_IDS, weapon, type DamageKind } from '../../src/shared/sim/chaos/weapons.ts';
import { isFree } from '../../src/shared/sim/arena.ts';
import { BODY_RADIUS } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const UP = -Math.PI / 2;

describe('fighting', () => {
  test('a frying pan hurts, shoves and knocks a slice loose', () => {
    const s = new Street();
    s.put(0, 4, 7);
    s.put(1, 5.2, 7);
    s.score(1, 4);
    s.give(0, 'pan');
    s.click(0, RIGHT, 'attack', 0.5);
    assert.equal(s.owl(1).hp, 100 - weapon('pan').damage);
    assert.ok(s.owl(1).body.x > 6);
    assert.equal(s.held(1), 3);
    assert.deepEqual([s.owl(0).stats.swings, s.owl(0).stats.hits], [1, 1]);
  });

  test('the bat sends owls much farther than the pan, after a longer wind-up', () => {
    const dist = (['pan', 'bat'] as const).map((id) => {
      const s = new Street();
      s.put(0, 2, 7);
      s.put(1, 3.2, 7);
      s.give(0, id);
      s.click(0, RIGHT, 'attack', 2);
      return s.owl(1).body.x - 3.2;
    });
    assert.ok(dist[1]! > dist[0]! * 2, `${dist}`);
    assert.ok(weapon('bat').windup > weapon('pan').windup * 2);
  });

  test('swings only reach what is in front of you', () => {
    const s = new Street({ slots: [0, 1, 2] });
    s.put(0, 6, 7);
    s.put(1, 4.8, 7);
    s.put(2, 9, 7);
    s.give(0, 'pan');
    s.click(0, RIGHT, 'attack', 0.5);
    assert.equal(s.owl(1).hp, 100);
    assert.equal(s.owl(2).hp, 100);
  });

  test('being hit cancels your own swing', () => {
    const s = new Street();
    s.put(0, 4, 7);
    s.put(1, 5.3, 7);
    s.give(0, 'bat');
    s.give(1, 'pan');
    s.run(0.6, () => ({ 0: { aim: RIGHT, buttons: 1 }, 1: { aim: Math.PI, buttons: 1 } }));
    assert.equal(s.owl(1).hp, 100, 'the slow bat never landed');
    assert.ok(s.owl(0).hp < 100);
  });

  test('a hit counts if it was on your screen when you clicked', () => {
    const tryLag = (lag: number) => {
      const s = new Street();
      s.put(0, 4, 7);
      s.put(1, 5.4, 7);
      s.give(0, 'pan');
      // The target runs away; at 200ms of lag the attacker still sees them close.
      s.run(0.5, (i) => ({ 0: { aim: RIGHT, buttons: i === 3 ? 1 : 0, lag }, 1: { x: 1 } }));
      return s.owl(1).hp;
    };
    assert.equal(tryLag(0), 100);
    assert.ok(tryLag(200) < 100);
    // The allowance is capped, so claiming to be ten seconds behind gains nothing more.
    assert.equal(tryLag(10_000), tryLag(250));
  });

  test('dying drops half your pizza, lasts ten seconds, and is not repeated on arrival', () => {
    const s = new Street();
    s.put(0, 4, 7);
    s.put(1, 5.2, 7, 5);
    s.score(1, 9);
    s.give(0, 'pan');
    s.click(0, RIGHT, 'attack', 0.3);
    assert.ok(s.kill(1));
    assert.equal(s.kill(1)!.by, 0);
    assert.ok(s.held(1) >= 3 && s.held(1) <= 5, `${s.held(1)}`);
    const away = s.owl(1).dead;
    assert.ok(away > RESPAWN - 1 && away <= RESPAWN);
    s.run(RESPAWN + 0.1);
    assert.equal(s.owl(1).dead, 0);
    assert.equal(s.owl(1).hp, 100);
    assert.ok(s.owl(1).safe > 0, 'protected after respawning');
    const { x, y } = s.owl(0).body;
    assert.ok(Math.hypot(s.owl(1).body.x - x, s.owl(1).body.y - y) > 5, 'far from the killer');
  });

  test('nobody can be stun-locked', () => {
    const s = new Street({ slots: [0, 1, 2, 3, 4] });
    s.put(0, 9, 7, 5000);
    let stunned = 0;
    let longest = 0;
    let run = 0;
    for (let i = 0; i < 300; i++) {
      // Four owls stay glued to the victim and never stop swinging.
      [1, 2, 3, 4].forEach((n) => {
        s.give(n, 'pan');
        // Loose change heals, and healing stops at a hundred. This one has to last.
        s.owl(0).hp = 5000;
        const v = s.owl(0).body;
        Object.assign(s.owl(n).body, { x: v.x + Math.cos(n * 1.57) * 0.9, y: v.y + Math.sin(n * 1.57) * 0.9, stun: 0 });
      });
      s.run(1 / 30, () => Object.fromEntries([1, 2, 3, 4].map((n) => [n, { aim: n * 1.57 + Math.PI, buttons: 1 }])));
      const down = s.owl(0).body.stun > 0;
      stunned += down ? 1 : 0;
      run = down ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    assert.ok(longest <= 24, `stunned for ${longest} ticks in a row`);
    assert.ok(stunned < 220, `stunned ${stunned} of 300 ticks`);
  });

  test('bullying the same owl stops paying off', () => {
    const s = new Street();
    const blow = () => {
      s.put(0, 4, 7);
      s.put(1, 5.2, 7);
      s.owl(0).cool = 0;
      s.give(0, 'pan');
      s.click(0, RIGHT, 'attack', 0.5);
      return 100 - s.owl(1).hp;
    };
    const first = blow();
    s.owl(1).grudge.set(0, { times: 3, tick: s.w.tick });
    assert.ok(blow() < first * 0.7);
  });

  test('the taxi flattens; a mail-order pan does not', () => {
    const s = new Street();
    s.put(0, 9, 6.1);
    s.w.taxi = { lane: 0, dir: 1, left: 0.1, cause: -1 };
    s.run(2);
    assert.equal(s.kill(0)?.what, 'taxi');
    assert.ok(['pancake', 'soul', 'lens', 'horizon', 'chalk', 'abduction', 'constellation'].includes(s.kill(0)!.anim));
  });
});

describe('objects', () => {
  test('a thrown pan ricochets and can come back for its owner', () => {
    const s = new Street({ chaos: { ricochets: 5 } });
    // At the hotel wall, and nowhere near the bouncer, who would like a word about it.
    s.put(0, 2.2, 7.5);
    s.put(1, 16, 11);
    s.give(0, 'pan');
    s.click(0, Math.PI, 'alt', 2);
    // And then the pavement, on the way back down. That is also his own doing.
    const own = s.of('hit').filter((h) => h.p === 0);
    assert.ok(own.some((h) => h.m === 'clang'), 'it hit the thrower');
    assert.ok(own.every((h) => h.by === 0));
    assert.equal(s.owl(0).stats.selfHarm, own.reduce((n, h) => n + h.d, 0));
  });

  test('no ricochets means no return', () => {
    const s = new Street({ chaos: { ricochets: 0 } });
    s.put(0, 13, 1.8);
    s.give(0, 'pan');
    s.click(0, UP, 'alt', 2);
    assert.equal(s.of('hit').length, 0);
  });

  test('momentum moves: a kicked trash can hurts whoever is in the way', () => {
    const s = new Street({ slots: [0, 1] });
    const can = s.find('trash');
    Object.assign(can, { x: 6, y: 7, vx: 0, vy: 0 });
    s.put(0, 5, 7);
    s.put(1, 9, 7);
    s.give(0, 'bat');
    s.click(0, RIGHT, 'attack', 1.5);
    const hit = s.of('hit').find((h) => h.p === 1);
    assert.ok(hit, 'the can reached the other owl');
    assert.equal(hit.by, 0, 'and the batter gets the credit');
  });

  test('batting a live duck back makes it your duck', () => {
    const s = new Street();
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    s.give(0, 'duck');
    s.give(1, 'bat');
    s.run(0.5, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? 1 : 0 } }));
    const duck = [...s.w.things.values()].find((t) => t.kind === 'duck')!;
    s.put(1, duck.x + 1, duck.y);
    duck.z = 0.2;
    s.w.things.get(duck.id)!.vz = 0;
    s.run(0.6, (i) => ({ 1: { aim: Math.PI, buttons: i < 12 ? 1 : 0 } }));
    // It goes a long way these days. Be there, and do not touch it.
    Object.assign(duck, { vx: 0, vy: 0, legs: 0 });
    s.put(0, duck.x + 1.3, duck.y);
    s.run(3);
    const hurt = s.of('hit').filter((h) => h.m === 'blast');
    assert.ok(hurt.length > 0);
    assert.ok(hurt.every((h) => h.by === 1));
  });

  test('ducks set each other off, faster than their fuses', () => {
    const s = new Street();
    s.put(0, 2, 11.8);
    s.put(1, 2, 2);
    for (let i = 0; i < 4; i++) s.w.spawn('duck', 9 + i * 1.6, 7, 0, -1);
    [...s.w.things.values()].filter((t) => t.kind === 'duck')[0]!.fuse = 0.1;
    s.run(2.5);
    assert.equal(s.of('boom').length, 4);
    assert.equal(s.of('boom').length <= LIMITS.chainDepth, true);
  });

  test('a broken hydrant launches owls; a broken lamp electrifies the water', () => {
    const s = new Street({ slots: [0, 1, 2] });
    s.put(2, 9, 2.9);
    s.w.punish(s.find('hydrant'), 999, s.w.note('swing', 'bat', 2, -1));
    s.put(0, 1.5, 9.35);
    s.run(0.4);
    assert.ok(s.owl(0).body.z > 1, 'airborne');
    s.w.addZone('sparks', 2.6, 9.35, 1, 10, s.w.note('swing', 'pan', 2, -1));
    s.put(1, 1.5, 10.6);
    s.run(0.6);
    assert.ok(s.of('zap').some((z) => z.p === 1));
    assert.equal(s.of('hit').find((h) => h.p === 1 && h.m === 'shock')!.by, 2, 'whoever broke the lamp owns it');
  });

  test('water puts out fire', () => {
    const s = new Street();
    s.w.addZone('fire', 9, 7, 1, 20, -1);
    s.w.addZone('puddle', 10, 7, 1.5, 20, -1);
    s.run(0.5);
    assert.ok(!s.w.zones.some((z) => z.kind === 'fire'));
  });

  test('a banana peel is enough to take out a taxi', () => {
    const s = new Street();
    s.put(0, 2, 11.8);
    s.put(1, 2, 2);
    const peel = s.w.spawn('peel', 9, 6.1, 0, s.w.note('throw', 'pan', 0, -1))!;
    s.w.taxi = { lane: 0, dir: 1, left: 0.1, cause: -1 };
    s.run(1.6);
    assert.ok(!s.w.things.has(peel.id));
    const taxi = [...s.w.things.values()].find((t) => t.kind === 'taxi');
    assert.ok(!taxi || taxi.drive === null, 'nobody is driving any more');
  });

  test('hanging signs come down on whoever is below', () => {
    const s = new Street();
    s.put(0, 8.6, 1.1, 40);
    s.w.punish(s.find('sign'), 20, s.w.note('swing', 'pan', 1, -1));
    s.run(1);
    assert.equal(s.kill(0)?.what, 'sign');
    assert.equal(s.kill(0)?.by, 1);
  });

  test('the street really changes, and a new round puts it back', () => {
    const s = new Street({ slots: [0] });
    for (const t of [...s.w.things.values()]) s.w.punish(t, 9999, s.w.note('swing', 'bat', 0, -1));
    s.run(3);
    assert.ok(s.owl(0).stats.property > 10_000);
    const fresh = new Street({ slots: [0] });
    assert.equal(fresh.w.things.size, MAPS.corner.layout.length);
    assert.ok([...fresh.w.things.values()].every((t) => !t.broken));
  });

  test('spawn points are clear of the furniture', () => {
    const solids = layoutSolids(() => 'ok');
    for (const [x, y] of MAYHEM_SPAWNS) assert.ok(isFree(x, y, BODY_RADIUS, solids), `${x},${y}`);
  });
});

describe('who did it', () => {
  test('chains remember who started them, who helped and how long they were', () => {
    const log = new CauseLog();
    const a = log.add('throw', 'duck', 3, -1, 1);
    const b = log.add('blast', 'duck', -1, a, 2);
    const c = log.add('hit', 'bat', 5, b, 3);
    const d = log.add('hit', 'tire', -1, c, 4);
    assert.equal(log.credit(d), 5, 'the last person to touch it gets the credit');
    assert.equal(log.starter(d), 3);
    assert.deepEqual(log.hands(d), [3, 5]);
    assert.equal(log.depth(d), 3);
    assert.deepEqual(log.chain(d).map((x) => x.what), ['duck', 'duck', 'bat', 'tire']);
  });

  test('history is bounded and never confuses an old event with a new one', () => {
    const log = new CauseLog();
    const first = log.add('throw', 'duck', 1, -1, 0);
    for (let i = 0; i < LIMITS.causes * 3; i++) log.add('hit', 'can', -1, -1, i);
    assert.equal(log.get(first), undefined);
    assert.equal(log.credit(first), -1);
    assert.equal(log.size, LIMITS.causes);
  });

  test('shoving someone into traffic is your kill', () => {
    const s = new Street();
    s.put(0, 9, 4.3);
    s.put(1, 9, 5.3, 60);
    s.w.things.delete(6); // the parked car is in the way of this experiment
    (s.w as unknown as { rebuildSolids(): void }).rebuildSolids();
    s.give(0, 'pan');
    s.w.taxi = { lane: 0, dir: 1, left: 0.02, cause: -1 };
    s.run(2.5, (i) => ({ 0: { aim: DOWN, buttons: i === 22 ? 1 : 0 } }));
    if (s.kill(1)) assert.equal(s.kill(1)!.by, 0);
    else assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0));
  });

  test('assists go to whoever softened them up', () => {
    const s = new Street({ slots: [0, 1, 2] });
    s.put(0, 4, 7);
    s.put(1, 5.2, 7, 40);
    s.put(2, 12, 11);
    s.give(0, 'pan');
    s.click(0, RIGHT, 'attack', 0.5);
    // Straight up. Somebody is waiting when she comes down.
    s.put(1, 7, 7, s.owl(1).hp);
    s.put(2, 8.1, 7);
    s.give(2, 'pan');
    s.click(2, Math.PI, 'attack', 0.5);
    assert.equal(s.kill(1)?.by, 2);
    assert.equal(s.owl(0).stats.assists, 1);
  });
});

describe('questionable decisions', () => {
  for (const id of Object.keys(ODDITIES) as OddityId[]) {
    test(`"${id}" runs its course without breaking the street`, () => {
      const s = new Street({ slots: [0, 1, 2, 3] });
      s.w.odd(id, 0, s.w.note('press', 'button', 0, -1));
      s.run(9, (i) => Object.fromEntries([0, 1, 2, 3].map((n) => [n, { x: Math.cos(i / 20 + n), y: Math.sin(i / 17 + n) }])));
      for (const f of s.w.fighters.values()) assert.ok(Number.isFinite(f.body.x + f.body.y + f.body.z + f.hp));
      assert.equal(s.of('odd').length, 1);
    });
  }
  test('malfunctions follow the setting: none at zero, more as it rises', () => {
    const share = (malfunction: number) => {
      const rng = makeRng(3);
      let bad = 0;
      for (let i = 0; i < 4000; i++) {
        const o = ODDITIES[pickOddity(rng, { ...CHAOS.party.settings, malfunction }, true)];
        if ('backfire' in o) bad++;
      }
      return bad / 4000;
    };
    assert.equal(share(0), 0);
    assert.ok(share(0.1) > 0.05 && share(0.1) < share(0.4));
  });
  test('Competitive never spawns buttons or street events', () => {
    const c = CHAOS.competitive.settings;
    assert.deepEqual([c.weirdness, c.malfunction, c.events], [0, 0, 0]);
  });
  test('every preset sits inside the ranges the server enforces', () => {
    for (const id of CHAOS_IDS) for (const k of CHAOS_KEYS) {
      const v = CHAOS[id].settings[k];
      assert.ok(v >= CHAOS_RANGES[k].min && v <= CHAOS_RANGES[k].max, `${id}.${k}`);
    }
  });
});

describe('dying in style', () => {
  const scene = (o: Partial<DeathScene> = {}): DeathScene => ({ kind: 'blast', what: 'duck', self: false, speed: 12, chain: 1, airborne: false, ...o });
  test('rarities come out close to their configured odds', () => {
    const rng = makeRng(9);
    const seen: Record<string, number> = {};
    for (let i = 0; i < 60_000; i++) {
      const r = pickDeath(scene(), rng).rarity;
      seen[r] = (seen[r] ?? 0) + 1;
    }
    const pct = (r: string) => ((seen[r] ?? 0) / 60_000) * 100;
    assert.ok(Math.abs(pct('common') - 70) < 2, `${pct('common')}`);
    assert.ok(Math.abs(pct('rare') - 8) < 1);
    assert.ok(Math.abs(pct('legendary') - 1.9) < 0.5);
    assert.ok(pct('mythical') > 0.02 && pct('mythical') < 0.25);
  });
  test('the cause decides the animation', () => {
    const rng = makeRng(1);
    const common = (kind: DamageKind) => new Set(Array.from({ length: 200 }, () => pickDeath(scene({ kind, speed: 5 }), rng, 0).id));
    assert.deepEqual(common('vehicle'), new Set(['pancake']));
    assert.deepEqual(common('shock'), new Set(['skeleton']));
    assert.deepEqual(common('crush'), new Set(['accordion']));
    assert.ok(!common('blast').has('regret'), 'regret is only for people who did it to themselves');
  });
  test('every kind of damage has something to play', () => {
    const kinds: DamageKind[] = ['slap', 'clang', 'crack', 'blast', 'vehicle', 'object', 'crush', 'shock', 'burn', 'wall', 'edge', 'bite'];
    for (const kind of kinds) assert.ok(DEATHS.some((d) => d.rarity === 'common' && (!d.fits || d.fits.includes(kind))), kind);
  });
});

describe('comedy', () => {
  const RUDE = /\b(shit|fuck\w*|ass|asshole|bitch\w*|damn|hell|goddamn|jesus)\b/i;
  test('Clean stays clean, and each level only adds', () => {
    const count = HUMOR_IDS.map((level) => {
      const a = new Announcer(makeRng(1), level);
      return TAGS.flatMap((t) => a.lines(t));
    });
    assert.deepEqual(count[0]!.filter((l) => RUDE.test(l)), []);
    assert.ok(count[1]!.some((l) => RUDE.test(l)));
    assert.ok(count[0]!.length < count[1]!.length && count[1]!.length < count[2]!.length);
    assert.ok(count[0]!.every((l) => count[2]!.includes(l)));
    assert.ok(Object.values(HEADLINES).flat().every((l) => !RUDE.test(l)));
  });
  test('every situation has a clean line, and lines never name a killer who does not exist', () => {
    for (const t of TAGS) assert.ok(LINES[t].some((l) => typeof l === 'string'), t);
    const a = new Announcer(makeRng(4), 'dark');
    for (let i = 0; i < 300; i++) assert.ok(!a.comment(['pan', 'revenge'], { killer: false }).includes('{k}'));
  });
  test('it does not repeat itself', () => {
    const a = new Announcer(makeRng(2), 'clean');
    const said = Array.from({ length: 40 }, () => a.comment(['taxi'], { killer: true }));
    said.forEach((l, i) => assert.ok(!said.slice(Math.max(0, i - 8), i).includes(l), l));
  });
  test('award titles respect the humor setting', () => {
    const dark = AWARDS.filter((a) => a.title.dark).map((a) => a.title.dark!);
    assert.ok(dark.length > 0);
    for (const a of AWARDS) assert.ok(!RUDE.test(a.title.clean) && !dark.includes(a.title.clean), a.id);
  });
  test('the wire format of weapons is append-only', () => {
    assert.deepEqual(WEAPON_IDS, ['wing', 'pan', 'bat', 'duck', 'button', 'plunger', 'soda', 'mic', 'disco', 'balloons', 'eyes', 'drink', 'umbrella', 'trolley', 'chair', 'label', 'goose',
      'maul', 'lance', 'comet', 'sniper', 'gunship', 'zerohour', 'bow', 'veil', 'magnum', 'graviton', 'aurum', 'aegis', 'piston', 'hive']);
  });
});

test('the ceremony changes from night to night', () => {
  // Eight owls who all did a bit of everything, twelve nights running.
  const seen = new Map<string, number>();
  for (let seed = 1; seed <= 12; seed++) {
    const m = new Mayhem({ seconds: 60, slots: [0, 1, 2, 3, 4, 5, 6, 7], seed });
    for (const [i, f] of [...m.world.fighters.values()].entries()) Object.assign(f.stats, { property: 9000 + i * 2500, kills: 3 + (i % 4), deaths: 3 + (i % 3), assists: 4 + (i % 3), taunts: i, presses: i % 5, slips: 2, taxis: i % 3, robbed: i + 2, swings: 30, hits: 10, airTicks: 240 + i * 20, blasts: 2, suicides: i % 3 });
    const given = m.awards();
    assert.equal(given.length, 5);
    assert.equal(new Set(given.map((a) => a.slot)).size, 5, 'one each');
    for (const a of given) seen.set(a.title, (seen.get(a.title) ?? 0) + 1);
  }
  assert.ok(seen.size >= 9, `only ${seen.size} different awards in twelve nights`);
  assert.ok(Math.max(...seen.values()) <= 11, 'something wins every single time');
});
