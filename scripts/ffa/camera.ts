/**
 * The camera behind somebody while they are being sent somewhere: are they still on the screen, is there a wall in the way,
 * and does the picture ever jump? Arithmetic only, on the real camera and the real rules. It says nothing about how it feels.
 *   npx tsx scripts/ffa/camera.ts
 */
import { Chase } from '../../src/client/render3d/chase.ts';
import { Lens } from '../../src/client/render3d/view.ts';
import { footing, opaque } from '../../src/shared/sim/ground.ts';
import { aloft } from '../../src/shared/sim/movement.ts';
import { FIGHT_SCENES } from '../film/fights.ts';
import { TRICK_SCENES } from '../film/tricks.ts';

/** `steered` is somebody who is choosing where to look while it happens. The others are not choosing anything. */
const CASES: Array<[scene: string, who: number, what: string, steered?: boolean]> = [
  ['balcony', 1, 'batted through a window upstairs'], ['belts', 1, 'batted off a belt'], ['plunge-heavy', 1, 'under a maul'], ['barrel-heavy', 1, 'met by a barrel'], ['beam-heavy', 1, 'in the way of a beam'], ['jumper-heavy', 1, 'shot out of the air'],
  ['leapup', 0, 'going up on a maul', true], ['plunge-heavy', 0, 'coming down on a maul', true], ['tow', 1, 'being towed'], ['hoist', 1, 'hanging off the load'], ['lockers', 0, 'jumping up the lockers', true], ['freight', 0, 'going up in the lift', true],
];
const FPS = 60;
for (const [name, who, what, steered = false] of CASES) {
  const { street: s, inputs } = (FIGHT_SCENES[name] ?? TRICK_SCENES[name])!();
  const chase = new Chase();
  const lens = Object.assign(new Lens(), { w: 1366, h: 768 });
  const f = s.owl(who);
  let was = { ...f.body };
  let [n, off, hid, step, lurch, close, air] = [0, 0, 0, 0, 0, 99, 0];
  let eye: ReturnType<Chase['update']> | null = null;
  let seen: { x: number; y: number } | null = null;
  // Hands turn a mouse at about this speed at most, and leave it alone while their owl is being thrown about.
  let yaw = f.aim;
  const turn = (to: number) => { const d = Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)); yaw += Math.max(-7 / FPS, Math.min(7 / FPS, d)); };
  for (let i = 0; i < 8 * 30; i++) {
    s.run(1 / 30, () => inputs(i));
    const now = { ...f.body };
    for (let k = 1; k <= FPS / 30; k++) {
      const u = k / (FPS / 30);
      const at = { x: was.x + (now.x - was.x) * u, y: was.y + (now.y - was.y) * u, z: was.z + (now.z - was.z) * u };
      const ground = footing(s.w.solids, at.x, at.y, at.z + 0.1).z;
      const me = { ...at, vx: now.vx, vy: now.vy, dead: f.dead, stun: now.stun > 0, ground };
      if (now.stun <= 0 && f.thrown < 0 && steered) turn(f.aim);
      const e = chase.update(1 / FPS, me, yaw, 0.26, 7.8, (x, y, z) => x < 0.12 || y < 0.12 || opaque(s.w.solids, x, y, z), (x, y, z) => footing(s.w.solids, x, y, z).z, false);
      lens.eye = e;
      const p = lens.project(at.x, at.y, at.z + 0.6);
      const up = aloft(now) || now.stun > 0;
      if (i > 4) {
        n++;
        if (up) air++;
        if (!(p.x > 0 && p.x < 1366 && p.y > 0 && p.y < 768)) off++;
        const d = Math.hypot(e.x - at.x, e.y - at.y, e.z - at.z - 0.6);
        for (let j = 1; j < 12; j++) if (opaque(s.w.solids, e.x + ((at.x - e.x) * j) / 12, e.y + ((at.y - e.y) * j) / 12, e.z + ((at.z + 0.6 - e.z) * j) / 12)) { hid++; break; }
        close = Math.min(close, d);
        if (eye) step = Math.max(step, Math.hypot(e.x - eye.x, e.y - eye.y, e.z - eye.z));
        if (seen) lurch = Math.max(lurch, Math.hypot(p.x - seen.x, p.y - seen.y));
      }
      eye = e;
      seen = p;
    }
    was = now;
  }
  console.log(`${what.padEnd(34)} in the air ${String(Math.round((100 * air) / n)).padStart(3)}%   off the screen ${((100 * off) / n).toFixed(1).padStart(4)}%   behind something ${((100 * hid) / n).toFixed(1).padStart(4)}%   nearest ${close.toFixed(1)}   most in one frame: camera ${step.toFixed(2)} tiles, owl ${Math.round(lurch)} px`);
}
