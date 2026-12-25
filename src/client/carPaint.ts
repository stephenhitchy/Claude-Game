/** No yellow: that is the taxi's, and people need to know which one is coming for them. */
const PAINT = ['#4a7be0', '#b5405f', '#24a598', '#e4d6bb', '#7a63d6', '#4c9a5c'] as const;
/** What colour a parked car is, by its place on the street, so everybody sees the same one. */
export const carPaint = (id: number): string => PAINT[(id * 5 + 1) % PAINT.length]!;
export const CAR_PAINT: readonly string[] = PAINT;
