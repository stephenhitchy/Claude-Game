/**
 * What a jump is really worth, measured on the rules themselves and not worked out on paper.
 *   npm run jump
 */
import { TICK_DT } from '../src/shared/constants.ts';
import * as M from '../src/shared/sim/movement.ts';

const { BUTTON, makeBody, stepBody } = M;
const SIZE = { w: 200, d: 200 };
const env = { solids: [], gravity: M.GRAVITY, open: true, size: SIZE, flap: true } as M.MoveEnv;
interface Out { up: number; time: number; far: number }
/** Runs up, jumps, and then does whatever `press` says until it is down. `t` is ticks since take-off. */
function leap(run: boolean, press: (t: number, vz: number) => boolean, dash = false): Out {
  const b = makeBody(20, 100, 0);
  for (let i = 0; i < 30; i++) stepBody(b, { x: run ? 1 : 0, y: 0, dash: false }, TICK_DT, env);
  if (dash) for (let i = 0; i < 2; i++) stepBody(b, { x: 1, y: 0, dash: i === 0 }, TICK_DT, env);
  const from = b.x;
  const out = { up: 0, time: 0, far: 0 };
  for (let t = 0; t < 400; t++) {
    stepBody(b, { x: run ? 1 : 0, y: 0, dash: false, buttons: t === 0 || press(t, b.vz) ? BUTTON.jump : 0 }, TICK_DT, env);
    out.up = Math.max(out.up, b.z);
    if (b.z <= 0 && t > 1) { out.time = t * TICK_DT; break; }
  }
  out.far = b.x - from;
  return out;
}
/** How far to the side you can get in one jump, from a run, by turning in the air. */
function turn(): number {
  const b = makeBody(20, 100, 0);
  for (let i = 0; i < 30; i++) stepBody(b, { x: 1, y: 0, dash: false }, TICK_DT, env);
  for (let t = 0; t < 90; t++) {
    stepBody(b, { x: 0, y: 1, dash: false, buttons: t === 0 ? BUTTON.jump : 0 }, TICK_DT, env);
    if (b.z <= 0 && t > 1) break;
  }
  return b.y - 100;
}
const say = (what: string, o: Out) => console.log(`${what.padEnd(34)} ${o.up.toFixed(2).padStart(5)} up  ${o.time.toFixed(2).padStart(5)} s  ${o.far.toFixed(2).padStart(6)} along`);

/** Lets go, and presses again the first tick it is not going up any more, for `hold` ticks. */
const again = (hold: number) => {
  let at = -1;
  return (t: number, vz: number) => (t < 3 ? false : vz <= 0 && at < 0 ? ((at = t), true) : at >= 0 && t < at + hold);
};

say('standing', leap(false, () => false));
say('running', leap(true, () => false));
say('running, glide to the end', leap(true, () => true));
say('out of a dash', leap(true, () => false, true));
say('running, pressed again at the top', leap(true, again(1)));
say('the same, held', leap(true, again(400)));
say('pressed again on the way up', leap(true, (t) => t === 4));
console.log(`${'running, then turning square'.padEnd(34)} ${turn().toFixed(2).padStart(23)} to the side`);
