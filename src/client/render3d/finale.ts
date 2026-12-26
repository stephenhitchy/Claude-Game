import { AdditiveBlending, BufferAttribute, CanvasTexture, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { DOOR } from '../../shared/sim/chaos/doorman.ts';
import { MAPS } from '../../shared/sim/chaos/maps.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import type { ThingView } from '../net/things.ts';

/**
 * What happens after the clock runs out: everybody back outside The Roost, the
 * winner on the carpet, and the only exception the bouncer has ever made. It
 * lasts about eight seconds. Then he remembers himself.
 *
 * Nothing here touches the game. The round is over and the scores are in; this
 * moves pictures of owls about on your own screen.
 */
const { sin, cos, max, min, PI } = Math;
const ease = (k: number) => k * k * (3 - 2 * k);
const ramp = (a: number, b: number, t: number) => ease(max(0, min(1, (t - a) / (b - a))));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Seconds on the spot, dancing, before the picture closes. */
const BOW = 1.25;
const IRIS = 0.42;
/** Everything below counts from the picture opening again. */
export const BEAT = { list: 1.0, fine: 2.7, door: 3.1, walk: 3.35, inside: 4.9, enough: 8.7, out: 9.15, land: 10.1, up: 11.4 } as const;

/** [across, down] on the screen, best first. Nobody stands in front of the winner. */
const PLACES: ReadonlyArray<readonly [number, number]> = [[0.6, 5.3], [-1.25, 5.55], [2.3, 5.7], [-2.55, 6.1], [3, 7.2], [-1.7, 7.1], [1.75, 7.9]];
/** Last place, by itself, at the edge of the road. */
const ALONE: readonly [number, number] = [-3.7, 7.7];
const spot = ([across, down]: readonly [number, number]) => ({ x: (down + across) / 2, y: (down - across) / 2 });
const CARPET = spot(PLACES[0]!);
export const LANDING = { x: 3.6, y: 3.5 };
/**
 * What the stagehands leave. Anything bolted down stays, wrecked or not. A taxi
 * on the winner's mark does not, and nor does a duck.
 */
const swept = (t: { fixed: boolean; kind: string; x: number; y: number }): boolean =>
  (t.fixed && t.kind !== 'statue' && t.kind !== 'van') || Math.hypot(t.x - 4, t.y - 3) > 5.2;

/** The corner before anybody has done anything to it. */
const TIDY: readonly ThingView[] = MAPS.corner.layout.map((p, id) => ({
  id, kind: p.kind, x: p.x, y: p.y, z: p.z ?? 0, a: 0, fixed: p.fixed, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0,
})).filter(swept);

const LINES = {
  list: ['Let me look at the list.', 'Name?', 'Hang on. Checking.', 'Is that yours? All of it?'],
  fine: ['\u2026Fine. Five minutes.', '\u2026Go on, then. Quickly.', 'Don\u2019t touch anything.', '\u2026In you go. Wipe your feet.'],
  out: ['Time\u2019s up.', 'That\u2019s five minutes.', 'You touched something.', 'There was a second list.', 'We checked your ID.'],
} as const;
export const ending = (k: keyof typeof LINES): string => LINES[k][Math.floor(Math.random() * LINES[k].length)]!;

export type Cue = 'cut' | 'list' | 'fine' | 'open' | 'in' | 'enough' | 'out' | 'land' | 'worth' | 'nobody' | 'beat';

export class Finale {
  /** Seconds since the results came up. */
  private t = 0;
  private was = 0;
  /** 0 open, 1 shut. */
  iris = 0;
  staged = false;
  /** The one who gets to go in. The rest of a tie dances on the carpet. */
  readonly star: number | null;

  /** `order` is every slot from first place to last. */
  constructor(
    private readonly order: readonly number[],
    private readonly winners: ReadonlySet<number>,
    private readonly calm: boolean,
  ) {
    this.star = order.find((s) => winners.has(s)) ?? null;
  }

  /** Seconds since the picture opened on the carpet. Negative before that. */
  get at(): number {
    return this.t - BOW - IRIS;
  }
  /** Nobody is getting in, or this browser asked for less movement. */
  private get plain(): boolean {
    return this.calm || this.star === null || this.order.length < 2;
  }

  step(dt: number): Cue[] {
    this.was = this.at;
    this.t += dt;
    const cues: Cue[] = [];
    const hit = (when: number) => this.was < when && this.at >= when;
    const { t } = this;
    this.iris = this.calm ? 0 : t < BOW ? 0 : t < BOW + IRIS ? ramp(BOW, BOW + IRIS, t) : 1 - ramp(BOW + IRIS + 0.12, BOW + IRIS * 2 + 0.12, t);
    if (hit(0)) {
      this.staged = true;
      cues.push('cut');
    }
    if (this.star === null && hit(1.2)) cues.push('nobody');
    if (this.plain) return cues;
    for (const [k, c] of [['list', 'list'], ['fine', 'fine'], ['door', 'open'], ['inside', 'in'], ['enough', 'enough'], ['out', 'out'], ['land', 'land'], ['up', 'worth']] as const) if (hit(BEAT[k])) cues.push(c);
    // Whatever they are playing in there, it is in four.
    const beat = 0.46;
    if (this.at > BEAT.inside && this.at < BEAT.enough && Math.floor(this.was / beat) !== Math.floor(this.at / beat)) cues.push('beat');
    return cues;
  }

  /** How far open the door is, and how loud it is in there. */
  get glow(): number {
    if (this.plain) return 0;
    const { at } = this;
    const shut = 0.22 * (at > BEAT.inside && at < BEAT.enough ? 0.7 + 0.3 * sin((at * PI * 2) / 0.46) : 0);
    return max(shut, ramp(BEAT.door, BEAT.door + 0.35, at) * (1 - ramp(BEAT.inside + 0.1, BEAT.inside + 0.35, at)), ramp(BEAT.enough + 0.25, BEAT.out, at) * (1 - ramp(BEAT.out + 0.35, BEAT.out + 0.7, at)));
  }
  /** The bouncer, one step to the side. */
  get aside(): number {
    if (this.plain) return 0;
    const { at } = this;
    return ramp(BEAT.fine + 0.15, BEAT.door + 0.25, at) * (1 - ramp(BEAT.inside + 0.35, BEAT.inside + 0.95, at));
  }

  /** The street as it should look now. The real one, until the cut. */
  view(world: WorldView): WorldView {
    if (!this.staged) return world;
    const { at } = this;
    const owls: OwlView[] = [];
    this.order.forEach((slot, i) => {
      const real = world.owls.find((o) => o.slot === slot);
      if (!real) return;
      const home = spot(i > 0 && i === this.order.length - 1 ? ALONE : PLACES[min(i, PLACES.length - 1)]!);
      const o: OwlView = {
        ...real, ...home, vx: 0, vy: 0, z: 0, dash: false, stun: false, safe: false, combat: false, hp: null, dead: 0, weapon: null, item: null, carry: -1, floating: false, dancing: false, big: false, taunting: false, ticking: false, giant: false,
        a: PI / 4, aim: PI / 4,
      };
      if (slot === this.star && !this.plain) this.lead(o, at);
      else {
        // Half towards the door, half towards you.
        const look = Math.atan2(CARPET.y - home.y, CARPET.x - home.x);
        const off = Math.atan2(sin(look - PI / 4), cos(look - PI / 4));
        o.a = o.aim = PI / 4 + max(-0.8, min(0.8, off)) * 0.75;
      }
      owls.push(o);
    });
    // Everybody gets a lift back to the corner, which is how they left it.
    if (world.map?.away) return { ...world, map: MAPS.corner, owls, taxi: null, prize: null, van: null, loot: [], zones: [], food: [], floorAt: () => 0, wallAt: () => false, things: world.things && [...TIDY] };
    return { ...world, owls, taxi: null, prize: null, van: null, loot: [], things: world.things && world.things.filter(swept) };
  }
  /** True once, on the frame the picture changes, so the camera jumps rather than flies. */
  cut(): boolean {
    const now = this.staged && !this.jumped;
    if (now) this.jumped = true;
    return now;
  }
  private jumped = false;
  /** 0 for first. */
  place(slot: number): number {
    return this.order.indexOf(slot);
  }
  /** Is this owl dancing at the moment? */
  glad(slot: number): boolean {
    if (!this.winners.has(slot)) return false;
    if (slot !== this.star || this.plain) return true;
    const { at } = this;
    return at < BEAT.walk - 0.1 || at > BEAT.up;
  }

  private lead(o: OwlView, at: number): void {
    if (at < BEAT.walk) return;
    if (at < BEAT.inside) {
      // In. Actually in. Round the bouncer, chest out.
      const k = (at - BEAT.walk) / (BEAT.inside - BEAT.walk);
      const bend = sin(min(1, k * 1.05) * PI) * 0.42;
      o.x = mix(CARPET.x, DOOR.x, k) + bend;
      o.y = mix(CARPET.y, 0.34, k);
      o.a = o.aim = -PI / 2;
      return;
    }
    if (at < BEAT.out) {
      o.dead = 1;
      return;
    }
    if (at < BEAT.land) {
      // Out, over his head.
      const k = (at - BEAT.out) / (BEAT.land - BEAT.out);
      o.x = mix(DOOR.x, LANDING.x, k);
      o.y = mix(0.5, LANDING.y, k);
      o.z = 1.1 * (1 - k) + 4 * k * (1 - k) * 2.6;
      o.stun = true;
      o.a = o.aim = PI / 2 - 0.3;
      return;
    }
    Object.assign(o, LANDING);
    o.stun = at < BEAT.up - 0.25;
  }
}

/** Light out of a door that is not usually open. */
export class Doorway {
  readonly root = new Group();
  private readonly door = new Group();
  private readonly pane: MeshBasicMaterial;
  private readonly spill: MeshBasicMaterial;
  private readonly tint = new Color();
  private readonly pool: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly beam: Mesh<CylinderGeometry, MeshBasicMaterial>;
  private lit = 0;
  private readonly at = { x: DOOR.x, y: 2.4 };

  constructor() {
    const paint = (map: CanvasTexture | null) => new MeshBasicMaterial({ map, color: '#ff9ac4', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false });
    const pane = new Mesh(new PlaneGeometry(1.18, 1.56), (this.pane = paint(null)));
    pane.position.set(DOOR.x, 0.81, 0.29);
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d')!;
    // Wider the further it gets, and gone by the kerb.
    for (let y = 0; y < 128; y++) {
      const k = y / 128;
      const half = 11 + k * 20;
      const row = g.createLinearGradient(32 - half, 0, 32 + half, 0);
      const a = (1 - k) ** 1.6;
      row.addColorStop(0, 'rgba(255,255,255,0)');
      row.addColorStop(0.25, `rgba(255,255,255,${a})`);
      row.addColorStop(0.75, `rgba(255,255,255,${a})`);
      row.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = row;
      g.fillRect(0, y, 64, 1);
    }
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    const spill = new Mesh(new PlaneGeometry(3.6, 4.4).rotateX(-PI / 2), (this.spill = paint(map)));
    spill.position.set(DOOR.x, 0.045, 2.45);
    spill.renderOrder = 3;
    this.door.add(pane, spill);
    this.door.visible = false;

    const round = document.createElement('canvas');
    round.width = round.height = 96;
    const q = round.getContext('2d')!;
    const soft = q.createRadialGradient(48, 48, 26, 48, 48, 46);
    soft.addColorStop(0, 'rgba(255,255,255,1)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = soft;
    q.fillRect(0, 0, 96, 96);
    this.pool = new Mesh(new PlaneGeometry(2.7, 2.7).rotateX(-PI / 2), paint(new CanvasTexture(round)));
    this.pool.material.color.set('#ffe3a6');
    this.pool.renderOrder = 3;
    // The beam comes from a long way up, and fades before it gets there.
    const shaft = new CylinderGeometry(0.5, 1.12, 7, 40, 1, true).translate(0.0, 3.5, 0);
    const n = shaft.attributes.position!.count;
    const shade = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) shade.fill(shaft.attributes.position!.getY(i) > 3 ? 0 : 1, i * 3, i * 3 + 3);
    shaft.setAttribute('color', new BufferAttribute(shade, 3));
    this.beam = new Mesh(shaft, paint(null));
    this.beam.material.color.set('#ffe9bd');
    this.beam.material.vertexColors = true;
    this.beam.renderOrder = 6;
    this.root.add(this.door, this.pool, this.beam);
    this.pool.visible = this.beam.visible = false;
  }
  /** Keep the spotlight on somebody, or put it out. */
  follow(o: { x: number; y: number } | null, dt: number): void {
    this.lit += ((o ? 1 : 0) - this.lit) * min(1, dt * (o ? 5 : 9));
    if (o) {
      const k = this.lit < 0.1 ? 1 : min(1, dt * 9);
      this.at.x += (o.x - this.at.x) * k;
      this.at.y += (o.y - this.at.y) * k;
    }
    this.pool.visible = this.beam.visible = this.lit > 0.01;
    this.pool.position.set(this.at.x, 0.05, this.at.y);
    this.beam.position.set(this.at.x, 0, this.at.y);
    this.pool.material.opacity = 0.5 * this.lit;
    this.beam.material.opacity = 0.2 * this.lit;
  }
  /** `party` runs while somebody is inside, for the colours. */
  set(k: number, party: number | null): void {
    this.door.visible = k > 0.01;
    if (party === null) this.tint.set('#ff9ac4');
    else this.tint.setHSL((Math.floor(party / 0.46) * 0.31) % 1, 0.9, 0.62);
    this.pane.color.copy(this.tint);
    this.spill.color.copy(this.tint);
    this.pane.opacity = min(0.95, k * 1.1);
    this.spill.opacity = min(0.6, k * 0.62);
  }
}
