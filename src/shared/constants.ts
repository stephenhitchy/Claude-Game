/** Bump when a message shape changes, so stale tabs are told to refresh. */
export const PROTOCOL_VERSION = 12;

export const TICK_HZ = 30;
export const TICK_DT = 1 / TICK_HZ;
/** Snapshots go out every N ticks (30 / 2 = 15 per second). */
export const SNAPSHOT_EVERY = 2;

export const MAX_PLAYERS = 8;
export const NAME_MAX = 14;
export const CODE_LENGTH = 6;
/** No 0/O, 1/I/L, or U/V pairs: codes get read aloud over loud music. */
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTWXYZ';

export const ROUND_SECONDS = [60, 90, 120, 180, 240] as const;
export type RoundSeconds = (typeof ROUND_SECONDS)[number];

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

export function isCode(code: string): boolean {
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c));
}
