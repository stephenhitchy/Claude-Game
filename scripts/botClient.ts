import { WebSocket } from 'ws';
import { PROTOCOL_VERSION, TICK_DT } from '../src/shared/constants.ts';
import { BIRD_IDS, COLOR_IDS, HAT_IDS } from '../src/shared/looks.ts';
import type { ClientMessage, RoomSettings, RoomView, ServerMessage, Snapshot } from '../src/shared/protocol.ts';
import { Bot } from '../src/shared/sim/bot.ts';
import { homeOf } from '../src/shared/sim/homes.ts';
import { Loiterer } from '../src/shared/sim/loiter.ts';
import { THING_KINDS, thingSpec } from '../src/shared/sim/chaos/things.ts';

const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

/** An ordinary network player whose thumbs are a Bot. */
export class BotClient {
  room: RoomView | null = null;
  bytesIn = 0;
  messagesIn = 0;
  /** Milliseconds between consecutive snapshots, for measuring smoothness. */
  readonly gaps: number[] = [];
  private lastSnapAt = 0;
  private ws!: WebSocket;
  private you: string | null = null;
  private snap: Snapshot | null = null;
  private loot: NonNullable<Snapshot['l']> = [];
  /** Weapons lying around, by id. */
  private readonly gear = new Map<number, readonly [number, number]>();
  private seq = 0;
  private bot: Bot | null = null;
  private idler: Loiterer | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly url: string,
    private readonly name: string,
  ) {}

  private open(first: ClientMessage): Promise<RoomView> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`${this.url.replace(/^http/, 'ws')}/ws`);
      this.ws.on('open', () => this.send(first));
      this.ws.on('error', reject);
      this.ws.on('close', () => clearInterval(this.timer));
      this.ws.on('message', (d) => {
        const s = d.toString();
        this.bytesIn += s.length;
        this.messagesIn++;
        const m = JSON.parse(s) as ServerMessage;
        if (m.t === 'error') reject(new Error(m.msg));
        this.take(m);
        if (m.t === 'welcome') resolve(m.room);
      });
      this.timer = setInterval(() => this.play(), TICK_DT * 1000);
    });
  }
  create(): Promise<RoomView> {
    return this.open({ t: 'create', v: PROTOCOL_VERSION, name: this.name, look: { color: pick(COLOR_IDS), hat: pick(HAT_IDS), bird: BIRD_IDS[(this.name.charCodeAt(0) + this.name.charCodeAt(1) * 3) % BIRD_IDS.length]! } });
  }
  join(code: string): Promise<RoomView> {
    return this.open({ t: 'join', v: PROTOCOL_VERSION, code, name: this.name, look: { color: pick(COLOR_IDS), hat: pick(HAT_IDS), bird: BIRD_IDS[(this.name.charCodeAt(0) + this.name.charCodeAt(1) * 3) % BIRD_IDS.length]! } });
  }
  send(m: ClientMessage): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  configure(s: Partial<RoomSettings>): void {
    this.send({ t: 'settings', ...s });
  }
  leave(): void {
    this.send({ t: 'leave' });
    this.ws.close();
  }

  private take(m: ServerMessage): void {
    if (m.t === 'welcome') this.you = m.you;
    if (m.t === 'welcome' || m.t === 'room') {
      const was = this.room?.phase;
      this.room = m.room;
      const me = m.room.players.find((p) => p.id === this.you);
      if (m.room.phase === 'lobby' && me && !me.ready && m.room.hostId !== this.you) this.send({ t: 'ready', ready: true });
      if (m.room.phase === 'lobby' && was !== 'lobby') {
        this.seq = 0;
        this.idler = me ? new Loiterer(me.slot, homeOf(me.slot, m.room.players)) : null;
      }
      if (m.room.phase === 'countdown' && was !== 'countdown') {
        this.seq = 0;
        this.lastSnapAt = 0;
        this.bot = me ? new Bot(me.slot) : null;
      }
    } else if (m.t === 'snap') {
      const now = performance.now();
      if (this.lastSnapAt && !m.full) this.gaps.push(now - this.lastSnapAt);
      this.lastSnapAt = now;
      this.snap = m;
      if (m.l) this.loot = m.l;
      if (m.full) this.gear.clear();
      for (const id of m.gone ?? []) this.gear.delete(id);
      for (const o of m.o ?? []) {
        if (thingSpec(THING_KINDS[o[1]]!).weapon && o[7] === 0 && o[4] < 60) this.gear.set(o[0], [o[2] / 100, o[3] / 100]);
        else this.gear.delete(o[0]);
      }
    }
  }

  private play(): void {
    const phase = this.room?.phase;
    if (!this.snap || (phase !== 'playing' && phase !== 'lobby')) return;
    const i = phase === 'lobby' ? this.idler?.think(this.snap, TICK_DT) : this.bot?.think(this.snap, this.loot, TICK_DT, [...this.gear.values()]);
    if (!i) return;
    this.send({ t: 'input', s: this.seq++, x: +i.x.toFixed(3), y: +i.y.toFixed(3), d: i.dash ? 1 : 0, a: +(i.aim ?? 0).toFixed(3), b: i.buttons ?? 0 });
  }
}
