/** Timing helpers for performances. All take and return 0 to 1 unless they say otherwise. */
export const TAU = Math.PI * 2;
/** How far `t` is through the stretch from a to b. */
export const seg = (t: number, a: number, b: number): number => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const out = (k: number): number => 1 - (1 - k) ** 3;
export const inn = (k: number): number => k * k;
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Up and back down. */
export const arc = (k: number): number => 4 * k * (1 - k);
/** Settles on 1 after going well past it. */
export const boing = (k: number, over = 1.9): number => 1 + (over + 1) * (k - 1) ** 3 + over * (k - 1) ** 2;
