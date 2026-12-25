import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { clampZoom, ELEVATION, Follow, Glide, Lens, SLOPE, wholeMap, ZOOM_RANGE, ZOOMS } from '../../src/client/render3d/view.ts';

const SCREENS = [[1366, 768], [1920, 1080], [2560, 1440], [3440, 1440]] as const;
const still = (x: number, y: number) => ({ x, y, z: 0, vx: 0, vy: 0, dead: 0 });

describe('3D camera', () => {
  test('a pixel turned into a spot on the street turns back into the same pixel', () => {
    for (const [w, h] of SCREENS) for (const tall of [ZOOM_RANGE.min, ZOOMS.close, ZOOMS.medium, ZOOMS.wide, ZOOM_RANGE.max]) for (const z of [0, 0.55, 2]) {
      const l = new Lens();
      Object.assign(l, { w, h, offX: 37, offY: -12, shot: { x: 5.5, y: 8, z: 0.4, tall } });
      for (const [px, py] of [[0, 0], [w, h], [w * 0.3, h * 0.8], [w / 2, h / 2]] as const) {
        const p = l.unproject(px, py, z);
        const q = l.project(p.x, p.y, z);
        assert.ok(Math.abs(q.x - px) < 1e-6 && Math.abs(q.y - py) < 1e-6, `${w}x${h} at ${tall}`);
      }
    }
  });
  test('an average player fills 7-12% of the screen height, or a little more in close', () => {
    // An average bird is about 1.4 tiles, seen from above.
    const share = (tall: number) => (1.4 * Math.cos(ELEVATION)) / tall;
    for (const z of ['medium', 'wide'] as const) assert.ok(share(ZOOMS[z]) > 0.07 && share(ZOOMS[z]) < 0.12, `${z}: ${(share(ZOOMS[z]) * 100).toFixed(1)}%`);
    assert.ok(share(ZOOMS.close) < 0.14);
    const closer = wholeMap(16 / 9).tall / ZOOMS.medium;
    assert.ok(closer >= 1.6 && closer <= 2.05, `${closer.toFixed(2)}x closer than the whole-map view`);
    assert.ok(ELEVATION >= (35 * Math.PI) / 180 && ELEVATION <= (50 * Math.PI) / 180);
  });
  test('up on the keyboard is up on the screen', () => {
    const l = new Lens();
    Object.assign(l, { w: 1000, h: 1000 });
    for (const [sx, sy] of [[0, -1], [1, 0], [1, -1], [-1, 1]] as const) {
      const [wx, wy] = [sx + sy * SLOPE, sy * SLOPE - sx];
      const a = l.project(5, 5);
      const b = l.project(5 + wx, 5 + wy);
      assert.ok(Math.abs(Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(sy, sx)) < 1e-6);
    }
  });
  test('smoothing gives the same path at 30, 60 and 144 frames a second', () => {
    const ends = [30, 60, 144].map((fps) => {
      const g = new Glide(0);
      for (let i = 0; i < fps / 2; i++) g.to(10, 0.3, 1 / fps);
      return g.x;
    });
    for (const e of ends) assert.ok(Math.abs(e - ends[0]!) < 0.02, ends.join(' '));
    assert.ok(ends[0]! > 8 && ends[0]! <= 10);
  });
  test('small shuffles do not move the picture; running does, and never overshoots into the void', () => {
    const f = new Follow();
    f.cut(9, 6.5, 8.8);
    for (let i = 0; i < 60; i++) f.update(1 / 60, still(9 + Math.sin(i) * 0.2, 6.5), 8.8, 16 / 9, null, false);
    const a = f.update(1 / 60, still(9, 6.5), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(a.x - 9, a.y - 6.5) < 0.05);
    let x = 9;
    let shot = a;
    for (let i = 0; i < 240; i++) {
      x = Math.min(17.7, x + 5.4 / 60);
      shot = f.update(1 / 60, { ...still(x, 6.5), vx: x < 17.7 ? 5.4 : 0 }, 8.8, 16 / 9, null, false);
    }
    assert.ok(shot.x > 13 && shot.x < 16, `${shot.x}`);
  });
  test('you are on screen in every corner, at every zoom and size', () => {
    for (const [w, h] of SCREENS) for (const tall of Object.values(ZOOMS)) for (const [x, y] of [[0.4, 0.4], [17.6, 0.4], [0.4, 12.6], [17.6, 12.6]] as const) {
      const f = new Follow();
      const l = new Lens();
      Object.assign(l, { w, h });
      f.cut(9, 6.5, tall);
      for (let i = 0; i < 200; i++) l.shot = f.update(1 / 60, still(x, y), tall, w / h, null, false);
      assert.ok(l.sees(x, y, 0.7, -h * 0.05), `${w}x${h} zoom ${tall} corner ${x},${y}`);
    }
  });
  test('dying holds the shot, and coming back glides there instead of cutting', () => {
    const f = new Follow();
    f.cut(4, 4, 8.8);
    const dead = { ...still(4, 4), dead: 2 };
    let s = f.update(1 / 60, dead, 8.8, 16 / 9, null, false);
    for (let i = 0; i < 60; i++) s = f.update(1 / 60, dead, 8.8, 16 / 9, null, false);
    const held = { ...s };
    s = f.update(1 / 60, still(14, 9), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(s.x - held.x, s.y - held.y) < 0.6, 'no cut');
    for (let i = 0; i < 90; i++) s = f.update(1 / 60, still(14, 9), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(s.x - 14, s.y - 9) < 1, 'arrived');
  });
  test('zoom settings are kept within reason, and the TV view shows the whole block', () => {
    assert.equal(clampZoom(1), ZOOM_RANGE.min);
    assert.equal(clampZoom(99), ZOOM_RANGE.max);
    assert.equal(clampZoom(Number.NaN), ZOOMS.medium);
    for (const [w, h] of SCREENS) {
      const l = new Lens();
      Object.assign(l, { w, h, shot: wholeMap(w / h) });
      for (const [x, y] of [[0, 0], [18, 0], [0, 13], [18, 13]] as const) assert.ok(l.sees(x, y), `${w}x${h}`);
    }
  });
});
