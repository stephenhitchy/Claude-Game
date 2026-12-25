import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { clampZoom, ELEVATION, Follow, Glide, Lens, resettle, SLOPE, wholeMap, ZOOM_RANGE, ZOOMS } from '../../src/client/render3d/view.ts';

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
  test('an average player fills 10-15% of the screen height, and you still see a good deal more than yourself', () => {
    // An average bird is about 1.4 tiles, seen from above.
    const share = (tall: number) => (1.4 * Math.cos(ELEVATION)) / tall;
    for (const z of ['medium', 'wide'] as const) assert.ok(share(ZOOMS[z]) > 0.1 && share(ZOOMS[z]) < 0.15, `${z}: ${(share(ZOOMS[z]) * 100).toFixed(1)}%`);
    assert.ok(share(ZOOMS.close) < 0.17);
    // What the owner asked for: 15 to 25% nearer than the 9.4 it used to be.
    const nearer = 1 - ZOOMS.medium / 9.4;
    assert.ok(nearer >= 0.15 && nearer <= 0.25, `${(nearer * 100).toFixed(0)}% nearer`);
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
  test('dying holds the shot, and coming back starts with you in the picture', () => {
    const f = new Follow();
    f.cut(4, 4, 8.8);
    const dead = { ...still(4, 4), dead: 2 };
    let s = f.update(1 / 60, dead, 8.8, 16 / 9, null, false);
    for (let i = 0; i < 60; i++) s = f.update(1 / 60, dead, 8.8, 16 / 9, null, false);
    const held = { ...s };
    s = f.update(1 / 60, still(6, 5), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(s.x - held.x, s.y - held.y) < 0.6, 'no cut for two steps to the left');
    f.update(1 / 60, { ...still(6, 5), dead: 2 }, 8.8, 16 / 9, null, false);
    s = f.update(1 / 60, still(14, 9), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(s.x - 14, s.y - 9) < 2.4, 'you never have to look for yourself');
    for (let i = 0; i < 90; i++) s = f.update(1 / 60, still(14, 9), 8.8, 16 / 9, null, false);
    assert.ok(Math.hypot(s.x - 14, s.y - 9) < 1, 'and it settles on you');
  });
  test('however hard you are launched, you do not leave the picture', () => {
    for (const [w, h] of SCREENS) for (const tall of [ZOOM_RANGE.min, ZOOMS.close, ZOOMS.medium]) for (const [vx, vy] of [[19, 0], [-19, 0], [0, 19], [0, -19], [13, 13], [-13, -13]] as const) {
      const f = new Follow();
      const l = new Lens();
      Object.assign(l, { w, h });
      f.cut(9, 6.5, tall);
      let [x, y] = [9, 6.5];
      for (let t = 0; t < 0.7; t += 1 / 60) {
        x = Math.max(0.4, Math.min(17.6, x + vx / 60));
        y = Math.max(0.4, Math.min(12.6, y + vy / 60));
        const z = Math.max(0, 7 * t - 10 * t * t);
        l.shot = f.update(1 / 60, { x, y, z, vx, vy, dead: 0 }, tall, w / h, null, false);
        assert.ok(l.sees(x, y, z + 0.6, -h * 0.06), `${w}x${h} at ${tall}, going ${vx},${vy}, after ${t.toFixed(2)}s`);
      }
    }
  });
  test('running, the picture gets ahead of you, and in the air it opens up', () => {
    const f = new Follow();
    f.cut(5, 6.5, ZOOMS.medium);
    let shot = f.update(1 / 60, still(5, 6.5), ZOOMS.medium, 16 / 9, null, false);
    let x = 5;
    for (let i = 0; i < 60; i++) shot = f.update(1 / 60, { ...still((x += 5.4 / 60), 6.5), vx: 5.4 }, ZOOMS.medium, 16 / 9, null, false);
    assert.ok(shot.x < x + 1.2 && shot.x > x - 1.3, `camera at ${shot.x.toFixed(2)}, owl at ${x.toFixed(2)}`);
    const stood = shot.tall;
    for (let i = 0; i < 30; i++) shot = f.update(1 / 60, { ...still(x, 6.5), z: 2, vx: 3 }, ZOOMS.medium, 16 / 9, null, false);
    assert.ok(shot.tall > stood * 1.08);
  });
  test('saved settings from before the camera moved keep their preset, and only once', () => {
    for (const [old, now] of [[7.8, ZOOMS.close], [9.4, ZOOMS.medium], [12, ZOOMS.wide], [8.7, 8.7]] as const) {
      const s = resettle({ zoom: old, volume: 0.4 } as { zoom: number; volume: number; lens?: number })!;
      assert.equal(s.zoom, now);
      assert.equal(s.volume, 0.4);
      assert.deepEqual(resettle(s), s);
    }
    assert.equal(resettle(null), null);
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
