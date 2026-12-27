import type { RoomView } from '../shared/protocol.ts';
import type { RoundEvent } from '../shared/sim/round.ts';
import type { WorldView } from './net/game.ts';
import type { EffectsLevel } from './render3d/clarity.ts';

export type Quality = 'low' | 'medium' | 'high';
export type Scene = 'title' | 'lobby' | 'arena' | 'tv';
export interface StageSource {
  scene: Scene;
  calm: boolean;
  /** Camera shake strength chosen in settings, 0-1. */
  shake: number;
  /** Fewer and fainter flashes, and nothing that flickers. */
  gentle?: boolean;
  quality: Quality;
  /** 3D only: tiles from the top of the screen to the bottom. */
  zoom: number;
  /** Behind you, looking where you look, or overhead. Overhead, if it does not say. */
  camera?: 'behind' | 'above';
  /** 3D only: how much smoke, dust and shouting. */
  show: EffectsLevel;
  shadows: 'off' | 'low' | 'high';
  bloom: boolean;
  room: RoomView | null;
  you: string | null;
  /** The camera is on your owl while you dress it, turned this far round. */
  dressing?: number | null;
  /** Goes up whenever the picture jumps to another time or place, so that nothing is left over from the last one. */
  take?: number;
  /** How fast time passes on this screen. 1 unless something is being played back slowly. */
  pace?: number;
  /** Something is being played back: whoever it is happening to, and whoever is doing it if they fit. -1 for nobody. */
  film?: { who: readonly [number, number] };
  /** The live round. Unused on the title screen, which plays its own demo. */
  world: () => WorldView;
}

/** What the app needs from a renderer. Both of them provide it. */
export interface StageLike {
  /** React to what just happened in the round. */
  onEvents(events: RoundEvent[], src: StageSource): void;
  /** World angle from an owl to a point on the screen, in CSS pixels. */
  aimAt(clientX: number, clientY: number, from: { x: number; y: number }): number;
  /** The same for the middle of the screen, when the picture is from behind them. */
  aimAhead?(from: { x: number; y: number; z?: number }): number;
  /** Tiles toward the bottom of the screen for each tile toward the side, as drawn. */
  readonly slope: number;
  destroy(): void;
}
