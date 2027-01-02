/**
 * Lantern Bend greybox. Run with node --import tsx scripts/study/grove-climbs.ts.
 * One isolated owl, normal gravity, no dash, no flap, no attack. Every attempt
 * starts from rest on real floor and uses inputs only after that. These are
 * geometry checks, not estimates of how often a person makes a jump.
 */
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { S, T } from '../../src/shared/sim/chaos/lantern.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { footing, Nearby, standable } from '../../src/shared/sim/ground.ts';
import { aloft, BODY_RADIUS, BUTTON, GRAVITY, makeBody, stepBody } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

const map = MAPS.lantern;
const near = new Nearby(planned(map.layout));
const close = (a: number, b: number) => Math.abs(a - b) < 0.02;

function attempt(x: number, y: number, z: number) {
  const body = makeBody(x, y);
  body.z = body.floor = z;
  let tick = 0, springs = 0;
  function standing(level: number) {
    const nearby = near.about(body.x, body.y);
    return !aloft(body) && close(body.z, level) &&
      close(footing(nearby, body.x, body.y, body.z, 0).z, level) &&
      standable(nearby, body.x, body.y, level, BODY_RADIUS, map);
  }
  function step(dx: number, dy: number, jump = false) {
    stepBody(body, { x: dx, y: dy, dash: false, buttons: jump ? BUTTON.jump : 0 }, TICK_DT, {
      tick: tick++, size: map, gravity: GRAVITY, open: true, solids: near.about(body.x, body.y),
      onSpring: () => springs++,
    });
  }
  // Only steer towards the measured target in the horizontal plane.
  function approach(tx: number, ty: number, level: number, leap = false) {
    for (let t = 0; t < TICK_HZ * 2; t++) {
      step((tx - body.x) * 2, (ty - body.y) * 2, leap && t === 0);
      if (Math.hypot(body.x - tx, body.y - ty) < 0.35 && standing(level)) return true;
    }
    return false;
  }
  function rest(level: number) {
    for (let t = 0; t < TICK_HZ; t++) {
      step(0, 0);
      if (!standing(level)) return false;
    }
    return Math.hypot(body.vx, body.vy) < 0.01;
  }
  return { step, standing, approach, rest, springs: () => springs };
}

function check(name: string, trial: (offset: number, start: number) => boolean) {
  const random = makeRng(77);
  let successes = 0;
  for (let i = 0; i < 40; i++) {
    if (trial(2 * random() - 1, 2 * random() - 1)) successes++;
  }
  console.log(`${String(successes).padStart(2)}/40   ${name}`);
  if (successes < 36) process.exitCode = 1;
}

// Step on, release movement, hold jump through the first landing, then steer
// out. Walking over the cap alone should never produce a spring impulse.
for (const [name, x, y, z, dx, dy, reach] of [
  ['Orchard', 23, 32.8, 0, 1, 0, 6.2],
  ['Observatory', 39.3, 17.6, S, 0, -1, 5],
] as const) {
  for (const leap of [true, false]) check(name + (leap ? ' / bell' : ' / walk across'), (offset, start) => {
    const sx = x - dy * offset * 0.18, sy = y + dx * offset * 0.18;
    // Start west of the small healing plinth at the orchard approach.
    const back = (name === 'Orchard' ? 3.6 : 2.4) + start * 0.25;
    const owl = attempt(sx - dx * back, sy - dy * back, z);
    if (!owl.standing(z)) return false;
    if (!leap) return owl.approach(sx + dx * 2.2, sy + dy * 2.2, z) && owl.springs() === 0;
    if (!owl.approach(sx, sy, z + 0.24) || !owl.rest(z + 0.24)) return false;
    for (let t = 0; t < TICK_HZ * 2 && !owl.springs(); t++) owl.step(0, 0, true);
    return owl.springs() === 1 && owl.approach(sx + dx * reach, sy + dy * reach, z + S) && owl.rest(z + S);
  });
}

// Walk off the east lip, stand on the blue cap for one full second, then
// leave with one ordinary jump. The south approach passes below the root fin.
for (const [name, x, y, lip] of [['Falls', 25.2, 10.5, 28], ['Creek', 27.8, 25.1, 31]] as const) {
  check(name + ' / blue cap and back', (offset, start) => {
    const lane = y + offset * 0.3;
    const owl = attempt(lip + 1.1 + start * 0.25, lane, S);
    return owl.standing(S) && owl.approach(x, lane, 2.5) && owl.rest(2.5) &&
      owl.approach(lip + 1, lane, S, true) && owl.rest(S) && owl.springs() === 0;
  });
}

// Approach within a tile of the foot, across the middle two tiles of each
// four-tile ramp. The upper cedar flight has extra space behind the turn.
for (const [name, x, y, base, dx, dy] of [
  ['North bank', 22, 6, 0, 1, 0], ['Creek', 25, 19, 0, 1, 0], ['South bank', 22, 38, 0, 1, 0],
  ['West stair', 7.5, 37, 0, 0, -1], ['Lookout', 12.5, 30, S, 0, -1],
  ['Observatory', 48, 8, S, -1, 0], ['Lantern mill', 49, 33, S, -1, 0],
] as const) {
  check(name + ' / up ramp', (offset, start) => {
    const sx = x - dy * offset, sy = y + dx * offset;
    const back = 0.5 + start * 0.2;
    const owl = attempt(sx - dx * back, sy - dy * back, base);
    return owl.standing(base) && owl.approach(sx + dx * 7, sy + dy * 7, base + S) && owl.rest(base + S);
  });
}

check('West stair / both flights and turn', (offset, start) => {
  const owl = attempt(7.5 + offset, 37.5 + start * 0.2, 0);
  return owl.standing(0) && owl.approach(7.5, 30.5, S) && owl.approach(12.5, 30.5, S) &&
    owl.approach(12.5, 23, T) && owl.rest(T);
});

// A connection around the outside would hide a broken span from a reachability test.
for (const [name, y, x, end, sign] of [
  ['North span', 11, 18.9, 33, -1], ['South span', 28, 18.9, 34, 1],
] as const) for (const reverse of [false, true]) check(name + (reverse ? ' / west' : ' / east'), (offset, start) => {
  const turns = [[x + offset * 0.45, y - sign * 5], [x + offset * 0.45, y + start * 0.6],
    [26, y + start * 0.6], [end, y + start * 0.6]];
  if (reverse) turns.reverse();
  const first = turns.shift()!;
  const owl = attempt(first[0]!, first[1]!, T);
  return owl.standing(T) && turns.every(([a,b]) => owl.approach(a!, b!, T)) && owl.rest(T);
});
