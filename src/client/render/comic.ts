import type { DamageKind } from '../../shared/sim/chaos/weapons.ts';

/** Each kind of hit has its own word, colour and outline. */
export const STYLE: Record<DamageKind, { words: readonly string[]; fill: string; edge: string; points: number; depth: number }> = {
  slap: { words: ['SLAP', 'SMACK', 'PAF'], fill: '#ffb3c9', edge: '#c22f66', points: 7, depth: 0.7 },
  clang: { words: ['BONG', 'CLANG', 'DONG', 'BWAAANG'], fill: '#dfe8ff', edge: '#4a5684', points: 16, depth: 0.84 },
  crack: { words: ['CRACK', 'THWACK', 'POW', 'YEET'], fill: '#ffd23f', edge: '#e0452f', points: 11, depth: 0.58 },
  blast: { words: ['KABOOM', 'BOOM', 'FWOOM', 'QUACKABOOM'], fill: '#ff8a2b', edge: '#7d1f2a', points: 14, depth: 0.52 },
  vehicle: { words: ['HONK', 'SPLAT', 'WHAM', 'FARE'], fill: '#ffbe2e', edge: '#131c38', points: 10, depth: 0.62 },
  object: { words: ['BONK', 'THUD', 'DOINK'], fill: '#c9e4ff', edge: '#2f62b8', points: 9, depth: 0.68 },
  crush: { words: ['CRUNCH', 'SQUISH', 'KRUMP'], fill: '#c9a6ff', edge: '#4c338f', points: 8, depth: 0.74 },
  shock: { words: ['ZAP', 'BZZZT', 'KZZT'], fill: '#9fe4ff', edge: '#1f5fc0', points: 9, depth: 0.42 },
  burn: { words: ['SSSS', 'TSSS', 'CRISP'], fill: '#ffb27a', edge: '#a3341e', points: 9, depth: 0.66 },
  wall: { words: ['SPLAT', 'WHUMP', 'THUD'], fill: '#dbe3ff', edge: '#4a5684', points: 9, depth: 0.7 },
  edge: { words: ['WHOOPS'], fill: '#dbe3ff', edge: '#4a5684', points: 9, depth: 0.7 },
  bite: { words: ['CHOMP', 'NOM'], fill: '#ffd6a6', edge: '#6b4334', points: 8, depth: 0.7 },
};
