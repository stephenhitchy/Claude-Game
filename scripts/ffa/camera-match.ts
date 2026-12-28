/**
 * Everybody's own camera, through whole matches between computer players: how often the picture jumps, and how long it
 * spends inside a wall. `sent` is while somebody is being thrown about, and `own` is the rest of the time.
 *   npx tsx scripts/ffa/camera-match.ts [rounds=2] [players=8]
 */
import { TICK_DT } from '../../src/shared/constants.ts';
import { Chase } from '../../src/client/render3d/chase.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../../src/shared/sim/chaos/toys.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { ROSTER_OFF } from '../../src/shared/sim/ffa/trials.ts';
import { footing, opaque } from '../../src/shared/sim/ground.ts';
import { aloft } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { sees } from '../../src/shared/sim/sight.ts';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))) as Record<string, string | undefined>;
const [rounds, players, FPS] = [Number(args.rounds ?? 2), Number(args.players ?? 8), 60];
const map = MAPS.deadletter;
const count = { own: { frames: 0, jumps: 0, big: 0, inside: 0 }, sent: { frames: 0, jumps: 0, big: 0, inside: 0 } };
for (let n = 0; n < rounds; n++) {
  const m = new FreeForAll({ seconds: 120, limit: 99, slots: Array.from({ length: players }, (_, i) => i), seed: 500 + n, map: 'deadletter', humor: 'clean', rules: { off: ROSTER_OFF } });
  const rng = makeRng(n + 9);
  const look = (a: readonly [number, number, number], b: readonly [number, number, number]) => sees((x, y) => m.world.underfoot(x, y), a, b);
  const bots = Array.from({ length: players }, (_, i) => Object.assign(new Hunter(i, look, rng, 1.3), { pads: map.pads.map(([x, y, z = 0]) => [x, y, z + 0.2] as const) }));
  const toys = toysOf(map);
  const cams = bots.map(() => ({ chase: new Chase(), yaw: 0, was: null as { x: number; y: number; z: number } | null, eye: null as { x: number; y: number; z: number } | null }));
  let snap = m.snapshot(true);
  while (!m.over) {
    m.tick(new Map(bots.map((b, i) => [i, b.think(snap, [], TICK_DT, [], m.world.ways, toys)])));
    snap = { ...m.snapshot(false) };
    const { solids } = m.world;
    const solid = (x: number, y: number, z: number) => x < 0.12 || y < 0.12 || opaque(solids, x, y, z);
    for (const f of m.world.fighters.values()) {
      const c = cams[f.slot]!;
      const b = f.body;
      if (f.dead > 0 || f.plunge > 0 || b.z < 0) { c.chase.cut(); c.was = c.eye = null; continue; }
      const now = { x: b.x, y: b.y, z: b.z };
      if (!c.was) c.yaw = f.aim;
      const was = c.was ?? now;
      const sent = b.stun > 0 || (f.thrown >= 0 && aloft(b));
      for (let k = 1; k <= FPS / 30; k++) {
        const u = k / (FPS / 30);
        const at = { x: was.x + (now.x - was.x) * u, y: was.y + (now.y - was.y) * u, z: was.z + (now.z - was.z) * u };
        // A bot turns its head as fast as it likes. A hand does not.
        if (!sent) { const d = Math.atan2(Math.sin(f.aim - c.yaw), Math.cos(f.aim - c.yaw)); c.yaw += Math.max(-5 / FPS, Math.min(5 / FPS, d)); }
        const e = c.chase.update(1 / FPS, { ...at, vx: b.vx, vy: b.vy, dead: 0, stun: b.stun > 0, ground: footing(solids, at.x, at.y, at.z + 0.1).z }, c.yaw, 0.26, 7.8, solid, (x, y, z) => footing(solids, x, y, z).z, false);
        const q = count[sent ? 'sent' : 'own'];
        q.frames++;
        if (c.eye) {
          const d = Math.hypot(e.x - c.eye.x, e.y - c.eye.y, e.z - c.eye.z);
          if (d > 1) q.jumps++;
          if (d > 2.5) q.big++;
        }
        if (solid(e.x, e.y, e.z)) q.inside++;
        c.eye = { x: e.x, y: e.y, z: e.z };
      }
      c.was = now;
    }
  }
}
for (const [k, q] of Object.entries(count)) console.log(`${k.padEnd(5)} ${(q.frames / FPS / 60).toFixed(1).padStart(6)} minutes   jumps over 1 tile ${(q.jumps / (q.frames / FPS / 60)).toFixed(1)} a minute   over 2.5 tiles ${(q.big / (q.frames / FPS / 60)).toFixed(1)} a minute   frames inside something ${((100 * q.inside) / q.frames).toFixed(2)}%`);
