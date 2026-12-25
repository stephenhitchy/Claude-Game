/** Frames a second, on the whole and at the worst one in a hundred. Takes milliseconds between frames. */
export function pace(gaps: readonly number[]): { fps: number; low: number } | null {
  if (gaps.length < 10) return null;
  const total = gaps.reduce((a, b) => a + b, 0);
  const slow = gaps.toSorted((a, b) => b - a).slice(0, Math.max(1, Math.round(gaps.length / 100)));
  return { fps: Math.round((gaps.length * 1000) / total), low: Math.round((slow.length * 1000) / slow.reduce((a, b) => a + b, 0)) };
}
