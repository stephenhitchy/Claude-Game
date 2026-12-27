import { useEffect, useRef } from 'react';
import { ARENA } from '../../shared/sim/arena.ts';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import { RARITY, weapon } from '../../shared/sim/chaos/weapons.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { FEATHER, PRIZE_STATE } from '../../shared/sim/prize.ts';
import { colorHex } from '../../shared/looks.ts';
import type { RoomView } from '../../shared/protocol.ts';
import { resting } from '../net/game.ts';
import { game } from '../net/connection.ts';
import { DANCE, FLOOR } from '../plan.ts';
import { isCalm } from '../store.ts';

const WIDE = 196;
const TALL = 134;
const SLANT = Math.sin((40 * Math.PI) / 180);
/** You can see a brawl from here. Anyone further off is on their own. */
const EARSHOT = 8.5;

/** Street to map, at the same slant as the street itself, so left is left. */
function plan(map: StreetMap) {
  const reach = map.w + map.d;
  const k = Math.min((WIDE - 14) / reach, (TALL - 14) / (reach * SLANT));
  const ox = WIDE / 2 - ((map.w - map.d) / 2) * k;
  const oy = TALL / 2 - (reach / 2) * SLANT * k;
  return (x: number, y: number): [number, number] => [ox + (x - y) * k, oy + (x + y) * SLANT * k];
}

/**
 * Where you are, where the ring is, and whoever is winning. The rest of the
 * room only shows when it is close enough to hear, because finding people is
 * half the fun and being found is the other half.
 */
export function Minimap({ room }: { room: RoomView }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const look = useRef(room);
  look.current = room;
  useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(devicePixelRatio || 1, 2) * 1.5;
    cv.width = WIDE * dpr;
    cv.height = TALL * dpr;
    const c = cv.getContext('2d')!;
    const { map } = game;
    const at = plan(map);
    const poly = (g: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      for (const [x, y] of pts) g.lineTo(...at(x, y));
      g.closePath();
      g.fill();
    };
    const rect = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, fill: string) => poly(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill);

    // The part that never changes, drawn once.
    const base = document.createElement('canvas');
    base.width = cv.width;
    base.height = cv.height;
    const b = base.getContext('2d')!;
    b.scale(dpr, dpr);
    b.lineJoin = 'round';
    b.strokeStyle = '#131c38';
    b.lineWidth = 7;
    b.beginPath();
    for (const [x, y] of [[0, 0], [map.w, 0], [map.w, map.d], [0, map.d]] as const) b.lineTo(...at(x, y));
    b.closePath();
    b.stroke();
    rect(b, 0, 0, map.w, map.d, '#6d6a96');
    if (!map.away) rect(b, 0, ARENA.road.y0, map.w, ARENA.road.y1, map.shut ? '#5a5782' : '#39375c');
    if (map.strip) {
      rect(b, 0, 13, 15.2, 20.4, '#357a5e');
      rect(b, 15.2, 10.4, map.id === 'district' ? 32 : map.w, map.id === 'district' ? 22.6 : map.d, '#4c4a70');
    }
    if (map.id === 'district') {
      for (let i = 0; i < 5; i++) rect(b, FLOOR.x + i * 1.28, FLOOR.y, FLOOR.x + (i + 1) * 1.28, FLOOR.y + 5.6, DANCE[i]!);
      rect(b, 31.6, 21.4, 39.8, 31.8, '#7d6652');
    }
    // Floors over the ground, paler the higher they are.
    for (const p of map.layout.filter((q) => q.size && !q.path).toSorted((a, z) => Number(!a.pit) - Number(!z.pit) || (a.z ?? 0) + a.size!.h - (z.z ?? 0) - z.size!.h)) {
      if (p.fill) {
        rect(b, p.x - p.size!.w / 2, p.y - p.size!.d / 2, p.x + p.size!.w / 2, p.y + p.size!.d / 2, p.belt ? '#2f6fc4' : '#4fc8ec');
        continue;
      }
      if (p.pit) {
        rect(b, p.x - p.size!.w / 2, p.y - p.size!.d / 2, p.x + p.size!.w / 2, p.y + p.size!.d / 2, '#0d0f22');
        continue;
      }
      if (p.round) {
        // Mushrooms in their own colors: they are how you get about.
        const r = p.size!.w / 2;
        poly(b, Array.from({ length: 16 }, (_, i) => [p.x + Math.cos((i / 16) * 2 * Math.PI) * r, p.y + Math.sin((i / 16) * 2 * Math.PI) * r] as const), p.paint ?? '#c79a68');
        continue;
      }
      const { w, d, h } = p.size!;
      const top = (p.z ?? 0) + h + (p.slope ? 1.2 : 0);
      const tone = Math.round(116 + Math.min(1, top / 5) * 120);
      rect(b, p.x - w / 2, p.y - d / 2, p.x + w / 2, p.y + d / 2, `rgb(${tone}, ${tone - 6}, ${Math.min(255, tone + 26)})`);
    }
    // Shop fronts along the two walls, in the colour of their signs.
    const fronts: ReadonlyArray<readonly [number, number, 'x' | 'y', string]> = [[0.35, 5.25, 'y', '#ff5d98'], [5.6, 9.2, 'y', '#ff9a45'], [14, 18, 'y', '#6fc6ff'], [18.2, 25.4, 'y', '#ffd23f'], [25.6, 30, 'y', '#ff7aa8'], [0.4, 4.8, 'x', '#ffc857'], [9.4, 13, 'x', '#6ff2cf'], [13.2, 20.3, 'x', '#ff5d98']];
    b.lineWidth = 3.4;
    b.lineCap = 'round';
    for (const [from, to, wall, col] of map.away ? [] : fronts) {
      if (to > (wall === 'y' ? map.w : map.d) + 0.5) continue;
      b.strokeStyle = col;
      b.beginPath();
      b.moveTo(...(wall === 'y' ? at(from, -0.3) : at(-0.3, from)));
      b.lineTo(...(wall === 'y' ? at(to, -0.3) : at(-0.3, to)));
      b.stroke();
    }
    if (map.strip) {
      const [fx, fy] = at(7.2, 16.7);
      b.fillStyle = '#7fb4ff';
      b.beginPath();
      b.ellipse(fx, fy, 5.4, 5.4 * SLANT, 0, 0, Math.PI * 2);
      b.fill();
    }

    let raf = 0;
    const paint = (now: number) => {
      raf = requestAnimationFrame(paint);
      const world = game.view();
      const { room: r } = { room: look.current };
      const calm = isCalm();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(base, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.lineJoin = 'round';
      const dot = (x: number, y: number, size: number, fill: string, edge = '#131c38') => {
        const [px, py] = at(x, y);
        c.fillStyle = fill;
        c.strokeStyle = edge;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(px, py, size, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      };
      const horn = world.taxi?.[0] === 1 ? ARENA.lanes[world.taxi[1]]! : null;
      if (horn !== null && (calm || Math.floor(now / 160) % 2 === 0)) rect(c, 0, horn - 0.9, map.w, horn + 0.9, 'rgba(255, 178, 46, .8)');
      const me = world.owls.find((o) => o.slot === game.slot) ?? null;
      const top = Math.max(0, ...world.owls.map((o) => o.score));
      const p = world.prize;
      if (p) {
        const [px, py] = at(p[1] / 100, p[2] / 100);
        const beat = calm ? 0.5 : (now / (p[6] === PRIZE_STATE.contested ? 380 : 900)) % 1;
        c.strokeStyle = c.fillStyle = p[3] >= FEATHER ? '#ffd45c' : '#8fe8ff';
        c.lineWidth = 2.5;
        c.globalAlpha = 1 - beat;
        c.beginPath();
        c.ellipse(px, py, 6 + beat * 13, (6 + beat * 13) * SLANT, 0, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = 1;
        c.strokeStyle = '#131c38';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(px, py - 7);
        c.lineTo(px + 6, py);
        c.lineTo(px, py + 7);
        c.lineTo(px - 6, py);
        c.closePath();
        c.stroke();
        c.fill();
      }
      const { show } = world;
      if (show) {
        // Wherever it is, in the colour of the banner.
        const [px, py] = at(show.x, show.y);
        c.strokeStyle = c.fillStyle = show.id === 'parcel' ? '#ffd45c' : '#ff3b4e';
        c.globalAlpha = calm ? 0.9 : 0.55 + 0.45 * Math.abs(Math.sin(now / 130));
        if (show.id === 'geese') {
          const r = 60;
          c.lineWidth = 9;
          c.save();
          c.beginPath();
          for (const [x, y] of [[0, 0], [map.w, 0], [map.w, map.d], [0, map.d]] as const) c.lineTo(...at(x, y));
          c.clip();
          c.beginPath();
          c.moveTo(...at(show.x - Math.cos(show.a) * r, show.y - Math.sin(show.a) * r));
          c.lineTo(...at(show.x + Math.cos(show.a) * r, show.y + Math.sin(show.a) * r));
          c.globalAlpha *= 0.55;
          c.stroke();
          c.restore();
        } else {
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(px, py, 9, 9 * SLANT, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      const van = world.van;
      if (van && van[0] !== VAN_PHASE.leaving) {
        // The egg on its roof, near enough.
        const [px, py] = at(van[1] / 100, van[2] / 100);
        c.fillStyle = '#7ff0c4';
        c.strokeStyle = '#131c38';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(px - 7, py - 5 - (calm ? 0 : Math.abs(Math.sin(now / 170)) * 2.5), 14, 9, 2.5);
        c.stroke();
        c.fill();
      }
      // Something to eat, in the colour of your health. Brighter the more you need it.
      const hurt = me && me.hp !== null ? 1 - me.hp / HEALTH : 0;
      for (const f of world.food ?? []) {
        if (f.wait > 0) continue;
        c.globalAlpha = 0.45 + Math.min(0.55, hurt);
        const [px, py] = at(f.x, f.y);
        const arm = f.kind === 1 ? 5.5 : 3.6;
        for (const [colour, w] of [['#131c38', 5.4], ['#6ff2cf', 2.6]] as const) {
          c.strokeStyle = colour;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(px - arm, py);
          c.lineTo(px + arm, py);
          c.moveTo(px, py - arm);
          c.lineTo(px, py + arm);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      // The platforms, always, and in the colour of what is on them when there is something on them.
      for (const q of world.pads ?? []) {
        const t = world.things?.find((v) => resting(q, v));
        const w = t && thingSpec(t.kind).weapon;
        dot(q.x, q.y, w ? 3.6 : 2.2, w ? RARITY[weapon(w).rarity].color : '#4a5590');
      }
      // Dropped ones only if they are worth crossing the street for.
      for (const t of world.things ?? []) {
        const w = thingSpec(t.kind).weapon;
        const rarity = w ? weapon(w).rarity : t.kind === 'crate' ? 'epic' : 'common';
        if ((rarity !== 'epic' && rarity !== 'legendary') || t.thrown || t.fuse > 0) continue;
        const [px, py] = at(t.x, t.y);
        const r = calm ? 5 : 4.5 + Math.sin(now / 220 + t.id) * 0.9;
        c.fillStyle = RARITY[rarity].color;
        c.strokeStyle = '#131c38';
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i < 10; i++) c.lineTo(px + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.5 : r), py - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.5 : r));
        c.closePath();
        c.stroke();
        c.fill();
      }
      const duck = world.things?.find((t) => t.kind === 'statue');
      if (duck) dot(duck.x, duck.y, 5, '#ffd23f');
      const paintOf = (slot: number) => colorHex(r.players.find((q) => q.slot === slot)?.look.color ?? 'slate');
      for (const o of world.owls) {
        if (o.dead > 0 || o.slot === game.slot) continue;
        const first = top > 0 && o.score === top;
        const close = me && me.dead <= 0 && Math.hypot(o.x - me.x, o.y - me.y) < EARSHOT;
        if (!first && !close) continue;
        dot(o.x, o.y, first ? 4.4 : 3.4, paintOf(o.slot));
        if (!first) continue;
        const [px, py] = at(o.x, o.y);
        c.fillStyle = '#ffd45c';
        c.strokeStyle = '#131c38';
        c.lineWidth = 1.6;
        c.beginPath();
        for (const [x, y] of [[-5, -5], [-5.5, -11], [-2.4, -8.4], [0, -12], [2.4, -8.4], [5.5, -11], [5, -5]] as const) c.lineTo(px + x, py + y);
        c.closePath();
        c.stroke();
        c.fill();
      }
      if (me && me.dead <= 0) dot(me.x, me.y, 5.4, paintOf(me.slot), '#ffffff');
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [room.map, room.round]);
  return <canvas ref={ref} className="minimap" aria-hidden="true" />;
}
