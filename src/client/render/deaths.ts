import type { HatId } from '../../shared/looks.ts';
import { type Ctx, INK, PAL, shade, withAlpha } from './iso.ts';
import { drawHat, drawOwl, star, type OwlPose } from './owl.ts';
import { arcs } from './things.ts';

/**
 * Little films that play where an owl died. They run on their own clock and
 * carry on after the owl is back, so they can take the time a joke needs.
 * `deaths.ts` in shared/sim/chaos picks which one; every id there needs a
 * film here (there is a test).
 *
 * The context arrives in tile units with 0,0 at the owl's feet.
 */
export interface Scene {
  c: Ctx;
  /** Seconds since the owl died. */
  t: number;
  color: string;
  hat: HatId;
  /** Which way the blow went on screen, unit length. */
  dx: number;
  dy: number;
  /** Height at the moment of death. */
  z: number;
  seed: number;
  /** Tiles from the feet to the top and bottom of the screen. */
  sky: number;
  floor: number;
  calm: boolean;
}
export interface Film {
  length: number;
  draw(s: Scene): void;
}

const { sin, cos, min, max, abs, PI } = Math;
const TAU = PI * 2;
/** 0 before a, 1 after b, smooth in between. */
const seg = (t: number, a: number, b: number) => max(0, min(1, (t - a) / (b - a)));
const easeIn = (k: number) => k * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
/** Falls and bounces to rest. */
const drop = (k: number) => (k < 0.55 ? 1 - (k / 0.55) ** 2 : k < 0.8 ? 0.18 * (1 - ((k - 0.675) / 0.125) ** 2) : 0);

const owl = (s: Scene, p: Partial<OwlPose> = {}, scale = 1.15): void => {
  s.c.save();
  s.c.scale(scale, scale);
  drawOwl(s.c, { color: s.color, hat: s.hat, turn: 0, run: 0, t: s.t + 1, ...p });
  s.c.restore();
};
const at = (c: Ctx, x: number, y: number, fn: () => void, rot = 0, k = 1) => {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  if (k !== 1) c.scale(k, k);
  fn();
  c.restore();
};
const hatAt = (s: Scene, x: number, y: number, rot = 0, k = 1.15) => at(s.c, x, y, () => drawHat(s.c, s.hat), rot, k);
const shadow = (c: Ctx, r = 0.5, a = 0.4) => {
  c.fillStyle = `rgba(17,25,54,${a})`;
  c.beginPath();
  c.ellipse(0, 0, r, r / 2, 0, 0, TAU);
  c.fill();
};
const puff = (c: Ctx, x: number, y: number, r: number, color: string, a: number) => {
  c.save();
  c.globalAlpha = max(0, a);
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * TAU;
    c.moveTo(x + cos(q) * r * 0.6 + r * 0.5, y + sin(q) * r * 0.45);
    c.arc(x + cos(q) * r * 0.6, y + sin(q) * r * 0.45, r * 0.5, 0, TAU);
  }
  c.fill();
  c.restore();
};

/** A pair of eyes with nobody attached. */
const eyes = (c: Ctx, look: { x: number; y: number }, shut: boolean, k = 1) => {
  c.lineJoin = c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.fillStyle = '#fff';
    c.strokeStyle = INK;
    c.lineWidth = 0.055;
    c.beginPath();
    c.ellipse(side * 0.24 * k, 0, 0.23 * k, 0.23 * k, 0, 0, TAU);
    c.fill();
    c.stroke();
    if (shut) {
      c.beginPath();
      c.moveTo(side * 0.24 * k - 0.15 * k, 0);
      c.lineTo(side * 0.24 * k + 0.15 * k, 0);
      c.stroke();
    } else {
      c.fillStyle = INK;
      c.beginPath();
      c.arc((side * 0.24 + look.x * 0.09) * k, look.y * 0.09 * k, 0.11 * k, 0, TAU);
      c.fill();
    }
  }
};

/** Squashed flat, seen from above: wings out, tongue out, tire tread. */
const flatOwl = (c: Ctx, color: string, tread: boolean) => {
  const dark = shade(color, -0.3);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.07;
  c.fillStyle = '#ff9d2e';
  for (const x of [-0.3, 0.3]) {
    c.beginPath();
    c.ellipse(x, 0.72, 0.2, 0.12, 0, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.fillStyle = dark;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(side * 0.86, -0.05, 0.42, 0.2, side * -0.5, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-0.6, -0.55);
  c.lineTo(-0.72, -1.02);
  c.quadraticCurveTo(-0.4, -0.86, 0, -0.84);
  c.quadraticCurveTo(0.4, -0.86, 0.72, -1.02);
  c.lineTo(0.6, -0.55);
  c.bezierCurveTo(1.0, 0.1, 0.62, 0.76, 0, 0.76);
  c.bezierCurveTo(-0.62, 0.76, -1.0, 0.1, -0.6, -0.55);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade(color, 0.45);
  c.beginPath();
  c.ellipse(0, 0.35, 0.42, 0.34, 0, 0, TAU);
  c.fill();
  if (tread) {
    c.fillStyle = 'rgba(19,28,56,.55)';
    for (let i = -8; i < 9; i++) {
      c.beginPath();
      c.moveTo(-0.34, i * 0.15);
      c.lineTo(-0.08, i * 0.15 + 0.08);
      c.lineTo(-0.08, i * 0.15 + 0.15);
      c.lineTo(-0.34, i * 0.15 + 0.07);
      c.moveTo(0.16, i * 0.15 + 0.08);
      c.lineTo(0.42, i * 0.15);
      c.lineTo(0.42, i * 0.15 + 0.07);
      c.lineTo(0.16, i * 0.15 + 0.15);
      c.fill();
    }
  }
  c.restore();
  c.stroke();
  for (const side of [-1, 1]) {
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(side * 0.3, -0.38, 0.28, 0.25, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(side * 0.3 - 0.11, -0.49);
    c.lineTo(side * 0.3 + 0.11, -0.27);
    c.moveTo(side * 0.3 + 0.11, -0.49);
    c.lineTo(side * 0.3 - 0.11, -0.27);
    c.stroke();
  }
  c.fillStyle = '#ff7a9c';
  c.beginPath();
  c.ellipse(0.1, -0.02, 0.09, 0.16, -0.3, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = '#ff9d2e';
  c.beginPath();
  c.moveTo(-0.13, -0.24);
  c.lineTo(0.13, -0.24);
  c.lineTo(0, -0.04);
  c.closePath();
  c.fill();
  c.stroke();
};

/** A little hand-held sign, for owls with something to say. */
const placard = (c: Ctx, x: number, y: number, text: string, k: number) =>
  at(c, x, y, () => {
    c.strokeStyle = INK;
    c.lineWidth = 0.06;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0.1);
    c.lineTo(0, 0.75);
    c.stroke();
    c.fillStyle = '#fff8e4';
    c.beginPath();
    c.roundRect(-0.52, -0.34, 1.04, 0.46, 0.05);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.save();
    c.scale(1 / 40, 1 / 40);
    c.font = '13px Anton, Impact, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 0, -4);
    c.restore();
  }, -0.06, k);

const pick = <T,>(xs: readonly T[], seed: number): T => xs[abs(seed) % xs.length]!;

/** The eyes-and-hat routine, shared by everything that ends in an explosion. */
const leftovers = (s: Scene, t: number) => {
  const { c } = s;
  const cloud = seg(t, 0, 0.5);
  if (cloud < 1) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + s.seed;
      puff(c, cos(a) * cloud * 0.9, -0.7 + sin(a) * cloud * 0.6 - cloud * 0.3, 0.5 + cloud * 0.35, i % 2 ? '#56608c' : '#8d97c0', 1.2 - cloud * 1.2);
    }
  }
  if (t < 0.18) return;
  const fall = seg(t, 1.75, 2.35);
  const y = -0.95 * (fall > 0 ? drop(fall) : 1) - 0.18;
  const look = t < 0.8 ? { x: 0, y: 0 } : t < 1.05 ? { x: -1, y: 0 } : t < 1.3 ? { x: 1, y: 0 } : t < 1.7 ? { x: 0, y: 1 } : { x: 0, y: -0.6 };
  const shut = (t > 0.45 && t < 0.53) || (t > 0.63 && t < 0.71) || (t > 1.4 && t < 1.46);
  c.globalAlpha = 1 - seg(t, 2.7, 3);
  shadow(c, 0.3 + fall * 0.12, 0.25);
  at(c, 0, y, () => eyes(c, look, shut));
  // The hat only notices once the eyes have gone.
  const late = seg(t, 2.0, 2.6);
  hatAt(s, 0, -0.95 - 0.42 + (late > 0 ? (1 - drop(late)) * 0.92 : sin(t * 5) * 0.03), late > 0 ? sin(late * 9) * 0.2 * (1 - late) : 0);
  c.globalAlpha = 1;
};

export const FILMS: Record<string, Film> = {
  /** Flat on the tarmac, then peels up like a sticker and flutters off. */
  pancake: {
    length: 3.1,
    draw(s) {
      const { c, t } = s;
      const slap = 1 + 0.35 * Math.exp(-t * 9) * cos(t * 40);
      const peel = seg(t, 1.25, 2);
      const away = seg(t, 2.05, 3.1);
      if (t < 1.25) {
        c.save();
        c.scale(slap, 0.5 * (2 - slap));
        c.rotate((s.seed % 7) * 0.12 - 0.36);
        flatOwl(c, s.color, true);
        c.restore();
        hatAt(s, 1.0 + s.dx * 0.3, 0.02, 0.5 + sin(min(1, t * 2) * 12) * 0.2 * (1 - min(1, t)));
        return;
      }
      // Peeling: one corner first, wobbling, then all at once.
      const stand = easeOut(peel);
      const wob = sin(t * 26) * 0.12 * (1 - away);
      shadow(c, 0.7 * (1 - away * 0.8), 0.3 * (1 - away));
      at(c, sin(away * 9) * 1.1 * away, -away * (s.sky + 1) * 0.55 - stand * 0.75, () => {
        c.rotate((sin(t * 5) * 0.35 + wob) * (0.4 + away));
        c.scale(1 - away * 0.35, (0.5 + stand * 0.5) * (1 + wob));
        c.transform(1, wob * 2, (1 - stand) * 0.5, 1, 0, 0);
        c.globalAlpha = 1 - seg(away, 0.75, 1);
        flatOwl(c, s.color, true);
        c.globalAlpha = 1;
      });
      hatAt(s, 1.0 + s.dx * 0.3, 0.02, 0.5);
    },
  },

  /** Smoke clears. Two eyes and a hat have not been told yet. */
  blinkers: { length: 3, draw: (s) => leftovers(s, s.t) },

  /** A beat of understanding first. Reserved for people who did this to themselves. */
  regret: {
    length: 3.9,
    draw(s) {
      if (s.t < 0.95) {
        shadow(s.c);
        const look = s.t < 0.3 ? 0 : 1;
        owl(s, { mood: look ? 'bored' : 'scared', soot: 0.85, ruffle: 0.9, wide: look ? 0 : 0.8, gaze: { x: 0, y: look ? 0.15 : -0.3 }, wear: 0.5 });
        if (s.t > 0.35) placard(s.c, 0.72, -1.25, pick(['OOPS', 'MY BAD', 'WORTH IT', 'I SEE NOW'], s.seed), min(1, (s.t - 0.35) * 9));
      } else leftovers(s, s.t - 0.95);
    },
  },

  /** Over the rooftops, screaming, until there is only a twinkle. */
  horizon: {
    length: 1.95,
    draw(s) {
      const { c, t } = s;
      const k = seg(t, 0, 1.25);
      const side = abs(s.dx) < 0.15 ? 0.35 : s.dx;
      const x = side * 9 * easeOut(k) * 0.8;
      const y = -(s.sky - 0.9) * (1 - (1 - k) ** 2.2) - s.z;
      if (k < 1) {
        for (let i = 1; i < 6; i++) {
          const q = max(0, k - i * 0.035);
          puff(c, side * 7.2 * easeOut(q), -(s.sky - 0.9) * (1 - (1 - q) ** 2.2) - 0.5, 0.3 * (1 - q) + 0.04, '#dbe3ff', 0.5 - i * 0.08);
        }
        at(c, x, y, () => owl(s, { spin: t * 19 * Math.sign(side), mood: 'scared', wide: 1, beak: 1, flap: 1 + sin(t * 50) * 0.4 }), 0, max(0.05, (1 - k) ** 1.3));
        return;
      }
      const g = seg(t, 1.25, 1.9);
      at(c, x, y, () => {
        c.rotate(g * 1.4);
        c.fillStyle = '#fff';
        const r = sin(g * PI) * 0.75;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          c.lineTo(cos(a) * (i % 2 ? r * 0.14 : r), sin(a) * (i % 2 ? r * 0.14 : r));
        }
        c.closePath();
        c.fill();
      });
    },
  },

  /** Rings like a bell, goes rigid, falls like a plank. A daisy sees itself in. */
  timber: {
    length: 2.8,
    draw(s) {
      const { c, t } = s;
      const side = s.dx >= 0 ? 1 : -1;
      const ringing = 1 - seg(t, 0.15, 0.7);
      const fall = seg(t, 0.75, 1.25);
      const a = easeIn(min(1, fall * 1.6)) * (PI / 2) - (fall > 0.62 ? sin(seg(fall, 0.62, 1) * PI) * 0.16 : 0);
      c.globalAlpha = 1 - seg(t, 2.5, 2.8);
      shadow(c, 0.5 + fall * 0.3);
      c.save();
      c.translate(sin(t * 95) * 0.09 * ringing, 0);
      c.rotate(a * side);
      owl(s, { mood: 'dead', turn: side * 0.25, squash: sin(t * 70) * 0.13 * ringing, ruffle: ringing, bald: t > 1.1 });
      c.restore();
      if (t > 1.1) hatAt(s, side * 1.75, -0.05 - max(0, sin(seg(t, 1.1, 1.5) * PI)) * 0.4, side * 0.4);
      const grow = seg(t, 1.45, 1.8);
      if (grow > 0) {
        at(c, side * 0.62, -0.42, () => {
          c.strokeStyle = '#279a7f';
          c.lineWidth = 0.07;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(0.08, -0.3 * grow, sin(t * 3) * 0.05, -0.62 * grow);
          c.stroke();
          c.translate(sin(t * 3) * 0.05, -0.62 * grow);
          c.fillStyle = '#fff';
          for (let i = 0; i < 7; i++) {
            c.beginPath();
            c.ellipse(cos((i * TAU) / 7) * 0.13 * grow, sin((i * TAU) / 7) * 0.13 * grow, 0.09 * grow, 0.06 * grow, (i * TAU) / 7, 0, TAU);
            c.fill();
          }
          c.fillStyle = PAL.lamp;
          c.beginPath();
          c.arc(0, 0, 0.08 * grow, 0, TAU);
          c.fill();
        });
      }
      c.globalAlpha = 1;
    },
  },

  /** Spins like a drill, straight down, until only paperwork remains. */
  corkscrew: {
    length: 2.7,
    draw(s) {
      const { c, t } = s;
      const dig = easeIn(seg(t, 0.35, 1.05));
      c.fillStyle = '#1b2450';
      c.beginPath();
      c.ellipse(0, 0, 0.5 * seg(t, 0.2, 0.5), 0.25 * seg(t, 0.2, 0.5), 0, 0, TAU);
      c.fill();
      if (dig < 1) {
        c.save();
        c.beginPath();
        c.rect(-3, -6, 6, 6.12);
        c.clip();
        c.translate(sin(t * 60) * 0.03, dig * 1.75);
        owl(s, { turn: t * 38, squash: -0.18, mood: 'dizzy', flap: 0.9, wide: 0.8, beak: 0.7 });
        c.restore();
        for (let i = 0; i < 8; i++) {
          const q = (t * 3 + i / 8) % 1;
          if (t < 0.3) break;
          c.fillStyle = i % 2 ? '#7f90c4' : '#4a5a92';
          c.beginPath();
          c.arc(cos(i * 2.4) * (0.4 + q * 0.8), -sin(q * PI) * 0.9, 0.07, 0, TAU);
          c.fill();
        }
      }
      c.globalAlpha = 1 - seg(t, 2.4, 2.7);
      if (dig >= 1) hatAt(s, 0, 0.02 + max(0, 0.25 * (1 - seg(t, 1.05, 1.2))), sin(t * 3) * 0.04);
      const wave = seg(t, 1.5, 1.7);
      if (wave > 0) {
        at(c, 0.42, 0.05 - wave * 0.75, () => {
          c.strokeStyle = INK;
          c.lineWidth = 0.06;
          c.beginPath();
          c.moveTo(0, 0.7);
          c.lineTo(0, -0.15);
          c.stroke();
          c.fillStyle = '#fff';
          c.beginPath();
          c.moveTo(0, -0.18);
          c.quadraticCurveTo(0.25, -0.3 + sin(t * 14) * 0.08, 0.52, -0.16);
          c.lineTo(0.5, 0.16);
          c.quadraticCurveTo(0.25, 0.04 + sin(t * 14) * 0.08, 0, 0.16);
          c.closePath();
          c.fill();
          c.stroke();
        }, sin(t * 11) * 0.22);
      }
      c.globalAlpha = 1;
    },
  },

  /** Flat against the wall, then slowly down it, with the noise you imagine. */
  splat: {
    length: 2.6,
    draw(s) {
      const { c, t } = s;
      const slide = easeIn(seg(t, 0.7, 1.9));
      const y = -1.5 * (1 - slide) - 0.5;
      c.globalAlpha = 1 - seg(t, 2.3, 2.6);
      if (slide > 0) {
        c.fillStyle = withAlpha('#dbe3ff', 0.35);
        for (const x of [-0.45, -0.1, 0.35]) c.fillRect(x, -2, 0.14, 1.4 * slide);
      }
      shadow(c, 0.45, 0.3);
      const hit = 1 + 0.3 * Math.exp(-t * 8) * cos(t * 36);
      at(c, 0, y, () => {
        c.scale(hit * 0.92, (2 - hit) * 0.92);
        flatOwl(c, s.color, false);
      });
      hatAt(s, 0, y - 0.85 - (1 - seg(t, 0.25, 0.7)) * 0.4, sin(t * 4) * 0.1);
      c.globalAlpha = 1;
    },
  },

  /** You can see straight through the problem. */
  skeleton: {
    length: 2.8,
    draw(s) {
      const { c, t } = s;
      if (t < 1.05) {
        const jx = sin(t * 80) * 0.06;
        const bare = Math.floor(t * 15) % 2 === 0;
        shadow(c);
        c.save();
        c.translate(jx, -0.05 - abs(sin(t * 40)) * 0.08);
        if (bare) {
          c.save();
          c.scale(1.15, 1.15);
          c.fillStyle = '#0d1330';
          c.strokeStyle = '#8fd3ff';
          c.lineWidth = 0.08;
          c.lineJoin = 'round';
          c.beginPath();
          c.moveTo(-0.46, -0.42);
          c.bezierCurveTo(-0.5, -0.9, -0.5, -1.0, -0.5, -1.42);
          c.lineTo(-0.14, -1.16);
          c.lineTo(0.14, -1.16);
          c.lineTo(0.5, -1.42);
          c.bezierCurveTo(0.5, -1.0, 0.5, -0.9, 0.46, -0.42);
          c.bezierCurveTo(0.4, 0.02, -0.4, 0.02, -0.46, -0.42);
          c.closePath();
          c.fill();
          c.stroke();
          bones(c);
          c.restore();
          hatAt(s, 0, -1.65);
        } else owl(s, { mood: 'scared', wide: 1.2, beak: 1, flap: 1.1, ruffle: 1.2, hatLift: 0.35, squash: -0.2 });
        c.restore();
        arcs(c, 0, 0, 0.8, t, 4);
        return;
      }
      // What is left sits in a small tidy pile.
      const k = seg(t, 1.05, 1.35);
      c.globalAlpha = 1 - seg(t, 2.5, 2.8);
      shadow(c, 0.55);
      c.fillStyle = '#3a4266';
      c.beginPath();
      c.moveTo(-0.55, 0.05);
      c.quadraticCurveTo(-0.2, -0.5 * k, 0, -0.42 * k);
      c.quadraticCurveTo(0.25, -0.46 * k, 0.55, 0.05);
      c.quadraticCurveTo(0, 0.26, -0.55, 0.05);
      c.fill();
      at(c, 0, -0.3 - (1 - k) * 0.8, () => eyes(c, { x: t < 1.9 ? -0.7 : 0.7, y: 0 }, (t > 1.6 && t < 1.68) || (t > 2.1 && t < 2.18), 0.85));
      hatAt(s, 0, -0.52 - (1 - k) * 1.1, sin(k * 8) * 0.1);
      for (let i = 0; i < 3; i++) puff(c, sin(t * 2 + i * 2) * 0.2, -0.7 - ((t * 0.7 + i * 0.33) % 1) * 1.1, 0.14, '#aab6e0', 0.5 * (1 - ((t * 0.7 + i * 0.33) % 1)));
      c.globalAlpha = 1;
    },
  },

  /** Extra crispy. One cough and it falls apart. */
  toast: {
    length: 2.7,
    draw(s) {
      const { c, t } = s;
      const cough = seg(t, 1.2, 1.35) * (1 - seg(t, 1.35, 1.6));
      const fall = seg(t, 1.75, 2.05);
      c.globalAlpha = 1 - seg(t, 2.4, 2.7);
      shadow(c, 0.55);
      if (fall < 1) {
        c.save();
        c.translate(0, -0.55);
        c.scale(1 + cough * 0.25 + fall * 0.6, 1 - cough * 0.2 - fall * 0.8);
        c.fillStyle = '#262b42';
        c.beginPath();
        for (let i = 0; i <= 26; i++) {
          const a = (i / 26) * TAU;
          const r = i % 2 ? 0.66 : 0.52;
          c.lineTo(cos(a) * r, sin(a) * r);
        }
        c.closePath();
        c.fill();
        c.restore();
        at(c, 0, -0.62 + fall * 0.4, () => eyes(c, { x: 0, y: t < 1.1 ? 0 : -0.3 }, (t > 0.35 && t < 0.43) || (t > 0.55 && t < 0.63) || cough > 0.1, 1.2));
        hatAt(s, 0, -1.15 + fall * 0.9, 0.12);
      } else {
        c.fillStyle = '#262b42';
        c.beginPath();
        c.ellipse(0, -0.05, 0.6, 0.2, 0, 0, TAU);
        c.fill();
        hatAt(s, 0, -0.18, 0.1);
      }
      if (cough > 0) puff(c, 0.5 + cough * 0.4, -0.5, 0.25 * cough + 0.05, '#8d97c0', 0.9);
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.6 + i / 4) % 1;
        puff(c, sin(q * 6 + i) * 0.22, -1.1 - q * 1.5, 0.13 + q * 0.16, '#7b86b3', 0.55 * (1 - q));
      }
      c.globalAlpha = 1;
    },
  },

  /** Runs on air until it makes the mistake of checking. */
  cliff: {
    length: 2.5,
    draw(s) {
      const { c, t } = s;
      const gone = easeIn(seg(t, 1.5, 2.15));
      const y = -s.z * 0.6 + gone * (s.floor + 2.5);
      const word = pick(['BYE', 'RATS', 'HELP', 'TELL MUM', 'UH OH'], s.seed);
      if (gone < 1) {
        at(c, s.dx * min(0.55, t) * 0.8, y, () => {
          if (t < 0.55) owl(s, { run: 1, t: t * 1.6, turn: s.dx * 0.8, mood: 'normal' });
          else if (t < 0.85) owl(s, { turn: 0.1, gaze: { x: 0, y: 1 }, wide: 0.5 });
          else owl(s, { mood: 'bored', gaze: { x: 0, y: 0 }, squash: gone > 0 ? -0.45 : 0, wide: gone > 0 ? 1 : 0, beak: gone > 0 ? 1 : 0, bald: gone > 0 });
          if (t > 0.95) placard(c, 0.75, -1.2, word, min(1, (t - 0.95) * 9));
        });
        // The hat has better instincts, and stays a moment longer.
        if (gone > 0) hatAt(s, s.dx * 0.44, -s.z * 0.6 - 1.28 + easeIn(seg(t, 1.8, 2.45)) * (s.floor + 4), sin(t * 9) * 0.2);
      }
    },
  },

  /** Compressed into folds, bouncing off with a wheeze. */
  accordion: {
    length: 2.5,
    draw(s) {
      const { c, t } = s;
      const side = s.dx >= 0 ? 1 : -1;
      const b = (t * 2.1) % 1;
      const n = Math.floor(t * 2.1);
      const start = seg(t, 0, 0.25);
      const x = side * max(0, t - 0.25) * 1.5;
      const hop = t < 0.25 ? 0 : sin(b * PI) * 0.8 * 0.78 ** n;
      const open = t < 0.25 ? 0.12 + 0.05 * sin(t * 60) : 0.3 + sin(b * PI) * 0.75;
      c.globalAlpha = 1 - seg(t, 2.2, 2.5);
      at(c, x, 0, () => {
        shadow(c, 0.6 - hop * 0.2);
        c.translate(0, -hop - 0.08);
        c.lineJoin = 'round';
        c.strokeStyle = INK;
        c.lineWidth = 0.06;
        c.fillStyle = '#ff9d2e';
        for (const f of [-0.28, 0.28]) {
          c.beginPath();
          c.ellipse(f, 0.02, 0.16, 0.08, 0, 0, TAU);
          c.fill();
          c.stroke();
        }
        const folds = 5;
        const h = (0.15 + open * 0.17) * start + 0.05;
        c.beginPath();
        c.moveTo(-0.42, 0);
        for (let i = 0; i < folds; i++) {
          c.lineTo(-0.68, -(i + 0.5) * h);
          c.lineTo(-0.42, -(i + 1) * h);
        }
        c.lineTo(0.42, -folds * h);
        for (let i = folds - 1; i >= 0; i--) {
          c.lineTo(0.68, -(i + 0.5) * h);
          c.lineTo(0.42, -i * h);
        }
        c.closePath();
        c.fillStyle = s.color;
        c.fill();
        c.stroke();
        c.strokeStyle = shade(s.color, -0.35);
        c.beginPath();
        for (let i = 1; i < folds; i++) {
          c.moveTo(-0.42, -i * h);
          c.lineTo(0.42, -i * h);
        }
        c.stroke();
        c.translate(0, -folds * h);
        c.scale(1.25, 0.72);
        c.beginPath();
        c.moveTo(-0.48, 0.05);
        c.quadraticCurveTo(-0.56, -0.4, -0.5, -0.78);
        c.quadraticCurveTo(-0.3, -0.58, 0, -0.58);
        c.quadraticCurveTo(0.3, -0.58, 0.5, -0.78);
        c.quadraticCurveTo(0.56, -0.4, 0.48, 0.05);
        c.closePath();
        c.fillStyle = s.color;
        c.strokeStyle = INK;
        c.fill();
        c.stroke();
        at(c, 0, -0.24, () => eyes(c, { x: sin(t * 14), y: cos(t * 14) }, false, 0.92));
        c.scale(0.9, 1.4);
        c.translate(0, -0.42);
        drawHat(c, s.hat);
      }, sin(t * 7) * 0.12);
      c.globalAlpha = 1;
    },
  },

  /** The soul leaves, has a think, and climbs back in. */
  soul: {
    length: 3,
    draw(s) {
      const { c, t } = s;
      const side = s.dx >= 0 ? 1 : -1;
      const down = easeIn(seg(t, 0, 0.3));
      const back = seg(t, 2, 2.5);
      const twitch = back >= 1 ? sin(t * 60) * 0.05 : 0;
      c.globalAlpha = 1 - seg(t, 2.8, 3);
      shadow(c, 0.7);
      c.save();
      c.rotate(down * (PI / 2) * side + twitch);
      owl(s, { mood: 'dead', turn: side * 0.2 });
      c.restore();
      const up = easeOut(seg(t, 0.4, 1.3)) * (1 - easeIn(back));
      if (up > 0.02) {
        at(c, side * 0.55 + sin(t * 3) * 0.12, -0.35 - up * 1.9, () => {
          c.globalAlpha *= 0.62;
          const hurry = back > 0;
          c.scale(1 - back * 0.4, 1 - back * 0.3);
          c.fillStyle = '#eaf3ff';
          c.beginPath();
          c.moveTo(-0.34, 0.1);
          c.quadraticCurveTo(0, 0.75 + sin(t * 8) * 0.08, 0.1, 0.5);
          c.quadraticCurveTo(0.3, 0.4, 0.34, 0.1);
          c.fill();
          drawOwl(c, {
            color: '#dcebff', hat: 'none', turn: hurry ? 0 : sin(t * 1.4) * 0.3, run: 0, t, flap: hurry ? 1.2 : 0.7 + sin(t * 9) * 0.35,
            mood: hurry ? 'scared' : t > 1.35 ? 'normal' : 'happy', gaze: { x: -side * 0.5, y: t > 1.35 ? 0.9 : 0 }, wide: hurry ? 0.7 : 0,
          });
          c.strokeStyle = PAL.lamp;
          c.lineWidth = 0.07;
          c.beginPath();
          c.ellipse(0, -1.6, 0.27, 0.09, 0, 0, TAU);
          c.stroke();
        });
      }
      c.globalAlpha = 1;
    },
  },

  /** Inflates with surprise. Then somebody lets go of the end. */
  deflate: {
    length: 2.6,
    draw(s) {
      const { c, t } = s;
      const swell = seg(t, 0, 0.45);
      const zip = seg(t, 0.5, 1.95);
      if (zip <= 0) {
        shadow(c, 0.5 + swell * 0.3);
        owl(s, { squash: 0.05, wide: 1, beak: 0.1, mood: 'scared', bald: swell > 0.6, flap: 1 }, 1.15 * (1 + easeOut(swell) * 0.75 + sin(t * 70) * 0.03));
        return;
      }
      // A flight plan nobody filed: loops that tighten as the air runs out.
      const p = (k: number) => {
        const a = k * 15 + s.seed;
        const r = 2.4 * (1 - k * 0.55);
        return { x: sin(a) * r + sin(a * 0.43) * 1.5 + s.dx * 2 * k, y: -1.4 - abs(cos(a * 0.7)) * 2.1 * (1 - k * 0.7) + k * 1.2 };
      };
      if (zip < 1) {
        const q = p(zip);
        const n = p(min(1, zip + 0.01));
        for (let i = 1; i < 7; i++) {
          const o = p(max(0, zip - i * 0.012));
          puff(c, o.x, o.y, 0.12, '#dbe3ff', 0.5 - i * 0.07);
        }
        at(c, q.x, q.y, () => {
          c.rotate(Math.atan2(n.y - q.y, n.x - q.x) + PI / 2);
          c.scale(1, 1.3);
          owl(s, { mood: 'scared', wide: 1, beak: 1, bald: true, flap: 1.2 }, 1.7 * (1 - zip * 0.62));
        });
        return;
      }
      const e = p(1);
      const fall = drop(seg(t, 1.95, 2.3));
      c.globalAlpha = 1 - seg(t, 2.4, 2.6);
      at(c, e.x, e.y * fall, () => {
        c.scale(0.62, 0.2);
        c.rotate(0.2);
        flatOwl(c, s.color, false);
      });
      c.globalAlpha = 1;
    },
  },

  /** Straight at you. Drawn by the stage on top of everything (see `onLens`). */
  lens: { length: 2.4, draw: () => {} },

  /** Somebody will be along with the gravy. */
  rotisserie: {
    length: 3,
    draw(s) {
      const { c, t } = s;
      const k = seg(t, 0.2, 0.45);
      if (t < 0.5) for (let i = 0; i < 5; i++) puff(c, cos(i * 1.3) * t * 1.5, -0.6 + sin(i * 1.3) * t, 0.6, '#c9d3f2', 1 - t * 2);
      if (k <= 0) return;
      c.globalAlpha = 1 - seg(t, 2.7, 3);
      shadow(c, 0.9);
      at(c, 0, -0.1 - drop(seg(t, 0.2, 0.7)) * 0.4, () => {
        c.strokeStyle = INK;
        c.lineWidth = 0.06;
        c.lineJoin = 'round';
        c.fillStyle = '#dfe6ff';
        c.beginPath();
        c.ellipse(0, 0, 0.95, 0.36, 0, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = '#7cc24a';
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.ellipse(cos((i / 9) * TAU) * 0.7, sin((i / 9) * TAU) * 0.24, 0.17, 0.1, i, 0, TAU);
          c.fill();
        }
        c.fillStyle = '#c9762f';
        c.beginPath();
        c.moveTo(-0.62, -0.05);
        c.bezierCurveTo(-0.7, -0.62, -0.2, -0.86, 0.12, -0.72);
        c.bezierCurveTo(0.5, -0.66, 0.68, -0.4, 0.58, -0.05);
        c.quadraticCurveTo(0, 0.16, -0.62, -0.05);
        c.fill();
        c.stroke();
        for (const x of [0.52, 0.32]) {
          c.save();
          c.translate(x, -0.24);
          c.rotate(-0.5);
          c.beginPath();
          c.ellipse(0.12, 0, 0.28, 0.17, 0, 0, TAU);
          c.fill();
          c.stroke();
          c.fillStyle = '#fff';
          c.beginPath();
          c.roundRect(0.38, -0.06, 0.24, 0.12, 0.05);
          c.fill();
          c.stroke();
          c.fillStyle = '#c9762f';
          c.restore();
        }
        c.strokeStyle = 'rgba(255,230,180,.75)';
        c.beginPath();
        c.arc(-0.2, -0.42, 0.24, 3.6, 4.9);
        c.stroke();
        hatAt(s, -0.12, -0.74, -0.18, 0.95);
      });
      c.strokeStyle = 'rgba(255,255,255,.6)';
      c.lineWidth = 0.06;
      for (const x of [-0.35, 0, 0.35]) {
        c.beginPath();
        for (let i = 0; i < 8; i++) c.lineTo(x + sin(i * 0.9 + t * 5 + x * 9) * 0.08, -1.15 - i * 0.11);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
  },

  /** The outline arrives first. The owl does the polite thing. */
  chalk: {
    length: 3.1,
    draw(s) {
      const { c, t } = s;
      const k = seg(t, 0.1, 0.95);
      c.globalAlpha = 1 - seg(t, 2.8, 3.1);
      c.save();
      c.translate(0.95, 0.12);
      c.scale(1, 0.5);
      c.strokeStyle = '#fff';
      c.lineWidth = 0.1;
      c.lineJoin = c.lineCap = 'round';
      c.setLineDash([k * 7, 20]);
      c.beginPath();
      c.moveTo(-0.62, -0.5);
      c.lineTo(-0.78, -1.1);
      c.lineTo(-0.3, -0.86);
      c.lineTo(0.3, -0.86);
      c.lineTo(0.78, -1.1);
      c.lineTo(0.62, -0.5);
      c.lineTo(1.25, -0.3);
      c.lineTo(0.8, 0.1);
      c.quadraticCurveTo(0.6, 0.85, 0, 0.85);
      c.quadraticCurveTo(-0.6, 0.85, -0.8, 0.1);
      c.lineTo(-1.25, -0.3);
      c.closePath();
      c.stroke();
      c.restore();
      if (t < 1.55) {
        shadow(c);
        // Up at the sky, down at the drawing, out at you.
        owl(s, { turn: t < 0.95 ? 0.6 : 0, mood: t < 1.1 ? 'normal' : 'bored', gaze: t < 0.95 ? { x: 0.8, y: 0.9 } : { x: 0, y: 0 }, wear: 0.8 });
      } else {
        const j = seg(t, 1.55, 1.9);
        if (j < 1) at(c, 0.95 * j, 0.1 * j - sin(j * PI) * 1.2, () => owl(s, { mood: 'dead' }), j * 0.4);
        else {
          c.save();
          c.translate(0.95, 0.12);
          c.scale(1, 0.5);
          flatOwl(c, s.color, false);
          c.restore();
          at(c, -0.4, 0.15, () => {
            c.fillStyle = PAL.lamp;
            c.strokeStyle = INK;
            c.lineWidth = 0.05;
            c.beginPath();
            c.moveTo(-0.2, 0);
            c.lineTo(-0.12, -0.42);
            c.lineTo(0.12, -0.42);
            c.lineTo(0.2, 0);
            c.closePath();
            c.fill();
            c.stroke();
            c.save();
            c.scale(1 / 40, 1 / 40);
            c.fillStyle = INK;
            c.font = '12px Anton, Impact, sans-serif';
            c.textAlign = 'center';
            c.fillText('1', 0, -4);
            c.restore();
          }, 0, seg(t, 2, 2.15));
        }
      }
      c.globalAlpha = 1;
    },
  },

  abduction: {
    length: 3.4,
    draw(s) {
      const { c, t } = s;
      const come = easeOut(seg(t, 0, 0.7));
      const lift = easeIn(seg(t, 0.9, 2));
      const leave = easeIn(seg(t, 2.3, 3.1));
      const high = min(5.2, s.sky - 1.2);
      const ux = -6 * (1 - come) + leave * 14 + sin(t * 3) * 0.12;
      const uy = -high - (1 - come) * 2 - leave * 3;
      if (come > 0.95 && leave <= 0) {
        const g = c.createLinearGradient(0, uy, 0, 0);
        g.addColorStop(0, 'rgba(160,255,210,.75)');
        g.addColorStop(1, 'rgba(160,255,210,.12)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(ux - 0.4, uy + 0.2);
        c.lineTo(ux + 0.4, uy + 0.2);
        c.lineTo(1, 0.1);
        c.quadraticCurveTo(0, 0.6, -1, 0.1);
        c.closePath();
        c.fill();
      }
      if (lift < 1) {
        shadow(c, 0.5 * (1 - lift * 0.6));
        at(c, 0, -lift * (high - 0.4), () => owl(s, { mood: t < 0.9 ? 'dead' : 'scared', wide: t < 0.9 ? 0 : 0.9, spin: lift * 5, flap: 0.8 }), 0, 1 - lift * 0.55);
      }
      at(c, ux, uy, () => {
        c.strokeStyle = INK;
        c.lineWidth = 0.08;
        c.fillStyle = '#bfe4ff';
        c.beginPath();
        c.ellipse(0, -0.2, 0.55, 0.52, 0, PI, 0);
        c.fill();
        c.stroke();
        c.fillStyle = '#93a1cc';
        c.beginPath();
        c.ellipse(0, 0, 1.3, 0.36, 0, 0, TAU);
        c.fill();
        c.stroke();
        for (let i = 0; i < 6; i++) {
          c.fillStyle = (Math.floor(t * 8) + i) % 3 ? '#4a5684' : [PAL.rose, PAL.lamp, PAL.mint][i % 3]!;
          c.beginPath();
          c.arc(-1 + i * 0.4, 0.06 + (1 - abs(i - 2.5) / 3) * 0.13, 0.085, 0, TAU);
          c.fill();
        }
      }, sin(t * 4) * 0.06 + leave * 0.3);
    },
  },

  constellation: {
    length: 4.2,
    draw(s) {
      const { c, t } = s;
      const rise = easeOut(seg(t, 0.4, 1.7));
      const cy = -min(4.6, s.sky - 1.6);
      const pts = [[-0.5, -1.3], [-0.16, -1.05], [0.16, -1.05], [0.5, -1.3], [0.52, -0.6], [0.36, -0.1], [0, 0.1], [-0.36, -0.1], [-0.52, -0.6], [-0.2, -0.75], [0.2, -0.75]] as const;
      if (t < 0.6) {
        c.globalAlpha = 1 - t / 0.6;
        owl(s, { mood: 'happy' });
      }
      const fade = 1 - seg(t, 3.7, 4.2);
      const where = pts.map(([x, y]) => [x * (1 + rise * 1.1), y * (1 + rise * 1.1) + rise * cy] as const);
      const join = seg(t, 1.7, 2.5);
      c.globalAlpha = join * fade * 0.7;
      c.strokeStyle = '#c9d5ff';
      c.lineWidth = 0.045;
      c.beginPath();
      for (let i = 0; i <= 9; i++) (i ? c.lineTo.bind(c) : c.moveTo.bind(c))(...where[i % 9]!);
      c.stroke();
      c.fillStyle = '#fff';
      where.forEach(([x, y], i) => {
        c.globalAlpha = fade * (0.65 + 0.35 * sin(t * 6 + i * 1.9)) * min(1, t * 2);
        star(c, x, y, 0.13 + (i > 8 ? 0.06 : 0));
      });
      c.globalAlpha = 1;
    },
  },
};

function bones(c: Ctx): void {
  c.fillStyle = c.strokeStyle = '#f4f8ff';
  c.lineCap = 'round';
  c.beginPath();
  c.ellipse(0, -0.86, 0.33, 0.27, 0, 0, TAU);
  c.fill();
  c.lineWidth = 0.07;
  c.beginPath();
  c.moveTo(0, -0.6);
  c.lineTo(0, -0.1);
  for (const y of [-0.5, -0.36, -0.22]) {
    c.moveTo(-0.24, y - 0.05);
    c.quadraticCurveTo(0, y + 0.06, 0.24, y - 0.05);
  }
  c.moveTo(-0.24, -0.5);
  c.lineTo(-0.42, -0.2);
  c.moveTo(0.24, -0.5);
  c.lineTo(0.42, -0.2);
  c.stroke();
  c.fillStyle = '#0d1330';
  for (const x of [-0.13, 0.13]) {
    c.beginPath();
    c.arc(x, -0.88, 0.095, 0, TAU);
    c.fill();
  }
  c.beginPath();
  c.moveTo(-0.05, -0.74);
  c.lineTo(0.05, -0.74);
  c.lineTo(0, -0.64);
  c.fill();
}

/** Splat on the inside of the player's screen. Pixels, 0,0 at its centre. */
export function onLens(c: Ctx, t: number, color: string, hat: HatId, size: number): void {
  const land = seg(t, 0, 0.22);
  const slide = easeIn(seg(t, 0.75, 2.2));
  c.save();
  c.translate(0, slide * size * 2.2);
  const hit = land < 1 ? 0.15 + land * 0.95 : 1 + 0.12 * Math.exp(-(t - 0.22) * 8) * cos(t * 34);
  c.scale(size * hit, size * hit * (1 + slide * 0.18));
  c.globalAlpha = 1 - seg(t, 2.05, 2.4);
  if (slide > 0.02) {
    c.fillStyle = 'rgba(219,227,255,.22)';
    for (const x of [-0.7, -0.25, 0.3, 0.75]) c.fillRect(x, -slide * 2, 0.16, slide * 1.8);
  }
  flatOwl(c, color, false);
  c.translate(0.12, -0.86);
  c.rotate(0.12);
  c.scale(1.3, 1.3);
  drawHat(c, hat);
  c.restore();
}
