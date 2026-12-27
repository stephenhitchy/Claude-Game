// Not part of the game: a server that hands the first player whatever is written in /tmp/gear.
import { readFileSync, writeFileSync } from 'node:fs';
import { Mayhem } from './src/shared/sim/mayhem.ts';
const tick = Mayhem.prototype.tick;
let god = false;
Mayhem.prototype.tick = function (this: Mayhem, i) {
  try {
    const g = JSON.parse(readFileSync('/tmp/gear', 'utf8'));
    writeFileSync('/tmp/gear', '');
    const f = this.world.fighters.get(0)!;
    if (g.god !== undefined) god = g.god;
    if (g.others) [1, 2].forEach((k) => { const o = this.world.fighters.get(k); if (o) { Object.assign(o.body, { x: g.others[0] + k * 2, y: g.others[1] + k * 0.8, z: 0, vx: 0, vy: 0 }); o.hp = 300; o.dead = 0; o.hand = null; } });
    if (g.hand) f.hand = { id: g.hand, charges: g.n ?? 9, mut: 'none' };
    if (g.item) f.item = { id: g.item, charges: 1, mut: 'none' };
    if (g.guard) f.guard = g.guard;
    if (g.at) Object.assign(f.body, { x: g.at[0], y: g.at[1], vx: 0, vy: 0 });
    f.safe = 0; f.hp = 300;
  } catch {}
  if (god) this.world.fighters.get(0)!.safe = 1;
  return tick.call(this, i);
};
await import('./src/server/index.ts');
