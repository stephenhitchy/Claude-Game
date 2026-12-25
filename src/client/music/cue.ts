import { DOOR } from '../../shared/sim/chaos/doorman.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { PRIZE_STATE } from '../../shared/sim/prize.ts';
import { game } from '../net/connection.ts';
import { app } from '../store.ts';
import type { Cue } from './desk.ts';
import { conduct, rehearse } from './index.ts';

let scene: Cue['scene'] = 'title';
let since = 0;
let lastCall = false;
let inside = false;
let wait = 0;

/** Ten seconds left. The band has noticed. */
export function callTime(): void {
  lastCall = true;
}
/** The door of The Roost, during the ending. */
export function doorOpen(open: boolean): void {
  inside = open;
}

/** Reads the room and tells the band. Called every frame, acts ten times a second. */
export function listen(dtMs: number): void {
  since += dtMs / 1000;
  if ((wait -= dtMs) > 0) return;
  wait = 100;
  rehearse();
  const { room, tv } = app.get();
  const next = room?.phase ?? 'title';
  if (next !== scene) {
    scene = next;
    since = 0;
    lastCall = inside = false;
  }
  const me = tv ? undefined : game.latest.find((r) => r[0] === game.slot);
  const mine = tv ? undefined : game.combat.find((r) => r[0] === game.slot);
  const p = game.prize;
  conduct({
    scene, since, lastCall, inside,
    door: me ? Math.hypot(me[1] / 100 - DOOR.x, me[2] / 100 - DOOR.y) : 6,
    heat: (p !== null && (p[6] === PRIZE_STATE.contested || p[6] === PRIZE_STATE.held)) || game.van?.[0] === VAN_PHASE.stopped,
    dead: scene === 'playing' && (mine?.[9] ?? 0) > 0,
  });
}
