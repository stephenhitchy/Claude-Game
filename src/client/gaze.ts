/**
 * Which way you are looking, for the camera behind you. Written by the mouse, the right stick or a thumb, read by the
 * picture and by the legs. Angles are world angles: 0 is along the shops, a quarter turn is toward the front.
 */
export const gaze = {
  /** Is the picture behind you at the moment? Everything else in here only matters if so. */
  on: false,
  yaw: -Math.PI * 0.75,
  /** Down is more. */
  pitch: 0.26,
  /** How much closer everything is than usual. Through a scope, a small move of the mouse is a small move. */
  zoom: 1,
  /** The picture is already the way a gunship sees it, so nobody has to put a filter on top. */
  warm: false,
};
/** As far up and as far down as it goes. */
export const PITCH = { least: -0.55, most: 1.05 } as const;
/** Radians for a pixel of mouse, at a sensitivity of 1, and for a pixel of thumb, which has less room. */
const PER_PIXEL = 0.0024;
const PER_THUMB = 0.0062;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function turn(yaw: number, pitch: number): void {
  if (!Number.isFinite(yaw + pitch)) return;
  gaze.yaw = wrap(gaze.yaw + yaw);
  gaze.pitch = Math.max(PITCH.least, Math.min(PITCH.most, gaze.pitch + pitch));
}
export function turnBy(dx: number, dy: number, how: 'mouse' | 'thumb', sensitivity = 1, upsideDown = false): void {
  const k = (how === 'mouse' ? PER_PIXEL : PER_THUMB) * sensitivity;
  // One mad report from a mouse should not spin anybody round.
  const cap = (v: number) => Math.max(-260, Math.min(260, v));
  turn((cap(dx) * k) / gaze.zoom, (cap(dy) * k * (upsideDown ? -1 : 1)) / gaze.zoom);
}
/** Look that way from now on: on arriving, and on coming back. */
export function face(yaw: number): void {
  gaze.yaw = wrap(yaw);
  gaze.pitch = 0.26;
}
/** The stick or the keys, as somebody seen from behind means them: up is away from you. */
export function stickToWorld(sx: number, sy: number, yaw = gaze.yaw): [number, number] {
  const mag = Math.min(1, Math.hypot(sx, sy));
  if (mag < 0.01) return [0, 0];
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const n = Math.hypot(sx, sy);
  return [((-sy * c - sx * s) / n) * mag, ((-sy * s + sx * c) / n) * mag];
}
