import { TICK_DT } from '../../shared/constants.ts';
import { BIRDS, HATS, type Look, OWL_COLORS } from '../../shared/looks.ts';
import { Bot } from '../../shared/sim/bot.ts';
import { Mayhem } from '../../shared/sim/mayhem.ts';
import type { RoundEvent } from '../../shared/sim/round.ts';
import type { WorldView } from './game.ts';
import { LocalRound } from './local.ts';

/** The title screen runs a real round of Mayhem, played by bots who live there. */
export function makeDemo() {
  const slots = [0, 1, 2, 3, 4];
  const area = { x: 0.8, y: 0.8, w: 5.4, d: 5.2 };
  const near = (x: number, y: number) => x + y < 11;
  const bots = slots.map((s) => ({ s, bot: new Bot(s, Math.random, near) }));
  const first = Math.floor(Math.random() * OWL_COLORS.length);
  const looks: Look[] = slots.map((s) => ({
    color: OWL_COLORS[(first + s * 3) % OWL_COLORS.length]!.id,
    hat: HATS[(first + s * 2 + 1) % HATS.length]!.id,
    bird: BIRDS[(first + s) % BIRDS.length]!.id,
  }));
  const open = () =>
    new LocalRound(new Mayhem({ seconds: 50, slots, seed: (Math.random() * 1e9) | 0, area, humor: 'clean' }), (view, loot, gear) =>
      new Map(bots.map((b) => [b.s, b.bot.think(view, loot, TICK_DT, gear)])),
    );
  let round = open();
  return {
    looks,
    step(dt: number): { world: WorldView; events: RoundEvent[]; fresh: boolean } {
      const fresh = round.over;
      if (fresh) round = open();
      return { ...round.step(dt), fresh };
    },
  };
}
