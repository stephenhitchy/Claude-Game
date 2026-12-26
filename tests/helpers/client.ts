import type { TestContext } from 'node:test';
import { WebSocket } from 'ws';
import { PROTOCOL_VERSION, TICK_DT } from '../../src/shared/constants.ts';
import type { Look } from '../../src/shared/looks.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { THING_KINDS, thingSpec } from '../../src/shared/sim/chaos/things.ts';
import type { ThingRow } from '../../src/shared/sim/round.ts';
import type { RoomSettings, RoomView, ServerMessage, Snapshot } from '../../src/shared/protocol.ts';
import { startServer, type GameServer } from '../../src/server/app.ts';
import type { ServerConfig } from '../../src/server/config.ts';

/** Short timings so a whole match fits in a couple of seconds. */
export const FAST: Partial<ServerConfig> = {
  countdownMs: 250,
  hostGraceMs: 250,
  playerGraceMs: 1200,
  emptyRoomMs: 900,
  heartbeatMs: 300,
  forceRoundSeconds: 1.5,
  createBurst: 500,
  lookupBurst: 500,
  maxConnsPerIp: 500,
};
export const testServer = (config: Partial<ServerConfig> = {}): Promise<GameServer> =>
  startServer({ port: 0, config: { ...FAST, ...config } });

/** A server that is always closed, even when the test fails. */
export async function serverFor(t: TestContext, config: Partial<ServerConfig> = {}): Promise<GameServer> {
  const s = await testServer(config);
  t.after(() => s.close());
  return s;
}

export const LOOK: Look = { color: 'rose', hat: 'none', bird: 'mochi' };
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A player with no screen: speaks the real protocol over a real socket. */
export class SimClient {
  ws!: WebSocket;
  room: RoomView | null = null;
  you: string | null = null;
  token: string | null = null;
  /** What the server showed of the round. */
  readonly snaps: Snapshot[] = [];
  /** And of the street outside while everybody was waiting. */
  readonly idling: Snapshot[] = [];
  readonly log: ServerMessage[] = [];
  closed: { code: number } | null = null;
  bytesIn = 0;
  private seq = 0;
  private readonly waiters = new Set<() => void>();
  /** One-way delay and jitter added to both directions, ms. */
  lag = 0;
  jitter = 0;
  private readonly lines = { in: { due: 0, jobs: [] as Array<() => void> }, out: { due: 0, jobs: [] as Array<() => void> } };

  constructor(
    readonly port: number,
    readonly name = 'Test',
  ) {}

  static async open(port: number, name?: string): Promise<SimClient> {
    const c = new SimClient(port, name);
    await c.connect();
    return c;
  }

  connect(headers?: Record<string, string>): Promise<void> {
    this.closed = null;
    this.ws = new WebSocket(`ws://127.0.0.1:${this.port}/ws`, headers ? { headers } : undefined);
    const ws = this.ws;
    ws.on('message', (d) => {
      const s = d.toString();
      this.bytesIn += s.length;
      this.delay('in', () => ws === this.ws && this.take(JSON.parse(s) as ServerMessage));
    });
    ws.on('close', (code) => {
      if (ws === this.ws) this.closed = { code };
      this.poke();
    });
    return new Promise((res, rej) => {
      ws.on('open', res);
      ws.on('error', rej);
    });
  }

  /**
   * Delay without reordering, as TCP would. Timers due at almost the same
   * moment can fire in either order, so each one runs the oldest waiting job.
   */
  private delay(way: 'in' | 'out', fn: () => void): void {
    if (!this.lag && !this.jitter) return fn();
    const line = this.lines[way];
    line.due = Math.max(line.due, Date.now() + this.lag + Math.random() * this.jitter);
    line.jobs.push(fn);
    setTimeout(() => line.jobs.shift()!(), line.due - Date.now());
  }

  private take(m: ServerMessage): void {
    this.log.push(m);
    if (m.t === 'welcome') {
      this.you = m.you;
      this.token = m.token;
      this.room = m.room;
    } else if (m.t === 'room') this.room = m.room;
    else if (m.t === 'snap') (this.room?.phase === 'lobby' ? this.idling : this.snaps).push(m);
    this.poke();
  }
  private poke(): void {
    for (const w of this.waiters) w();
  }

  send(msg: object): void {
    this.sendText(JSON.stringify(msg));
  }
  sendText(s: string): void {
    const ws = this.ws;
    this.delay('out', () => ws.readyState === WebSocket.OPEN && ws.send(s));
  }

  until<T>(test: () => T | undefined | null | false, what = 'condition', ms = 4000): Promise<T> {
    return new Promise((res, rej) => {
      const check = () => {
        const v = test();
        if (!v) return;
        this.waiters.delete(check);
        clearTimeout(timer);
        res(v);
      };
      const timer = setTimeout(() => {
        this.waiters.delete(check);
        rej(new Error(`${this.name}: timed out waiting for ${what}`));
      }, ms);
      this.waiters.add(check);
      check();
    });
  }
  message<K extends ServerMessage['t']>(t: K): Promise<Extract<ServerMessage, { t: K }>> {
    return this.until(() => this.log.find((m): m is Extract<ServerMessage, { t: K }> => m.t === t), `a "${t}" message`);
  }
  phase(p: RoomView['phase']): Promise<unknown> {
    return this.until(() => this.room?.phase === p, `phase ${p}`);
  }

  async create(look = LOOK): Promise<string> {
    this.send({ t: 'create', v: PROTOCOL_VERSION, name: this.name, look });
    await this.until(() => this.room, 'room');
    return this.room!.code;
  }
  async join(code: string, look = LOOK, token?: string): Promise<void> {
    this.send({ t: 'join', v: PROTOCOL_VERSION, code, name: this.name, look, ...(token ? { token } : {}) });
    await this.until(() => this.room?.code === code, 'join');
  }
  ready(ready = true): void {
    this.send({ t: 'ready', ready });
  }
  input(x: number, y: number, dash = false, aim?: number, buttons?: number): void {
    this.send({ t: 'input', s: this.seq++, x, y, d: dash ? 1 : 0, ...(aim === undefined ? {} : { a: aim }), ...(buttons === undefined ? {} : { b: buttons }) });
  }
  /** Hand the controls to a bot. Returns a function that takes them back. */
  autopilot(): () => void {
    const bot = new Bot(this.me!.slot);
    const t = setInterval(() => {
      const snap = this.snaps.at(-1);
      if (!snap || this.room?.phase !== 'playing') return;
      const gear = [...this.things().values()].filter((o) => thingSpec(THING_KINDS[o[1]]!).weapon && o[7] === 0).map((o) => [o[2] / 100, o[3] / 100] as const);
      const i = bot.think(snap, this.snaps.findLast((x) => x.l)?.l ?? [], TICK_DT, gear);
      this.input(clamp(i.x), clamp(i.y), i.dash, i.aim ?? 0, i.buttons ?? 0);
    }, TICK_DT * 1000);
    // A test that fails before it stops this must still be able to end.
    t.unref();
    return () => clearInterval(t);
  }
  /** Everything this player has been told about loose and damaged things, up to a tick. */
  things(tick = Infinity): Map<number, ThingRow> {
    const all = new Map<number, ThingRow>();
    for (const s of this.snaps) {
      if (s.k > tick) break;
      if (s.full) all.clear();
      for (const id of s.gone ?? []) all.delete(id);
      for (const o of s.o ?? []) all.set(o[0], o);
    }
    return all;
  }
  get me() {
    return this.room?.players.find((p) => p.id === this.you);
  }
  /** Walk toward the nearest slice, like a person would. */
  chase(): void {
    const loot = this.snaps.findLast((s) => s.l)?.l ?? [];
    const me = this.row();
    if (!me) return;
    const d = (l: readonly (number | undefined)[]) => Math.hypot(l[1]! - me[1], l[2]! - me[2]);
    // The nearest, unless that has not worked for a while: there may be a bench in the way.
    const near = loot.toSorted((a, b) => d(a) - d(b))[Math.floor(Date.now() / 3500) % Math.min(2, loot.length || 1)];
    if (!near) return this.input(0, 0);
    const k = Math.max(1, d(near));
    // A little wobble gets it around corners.
    const wob = Math.sin(Date.now() / 200) * 0.35;
    this.input(clamp((near[1] - me[1]) / k + wob), clamp((near[2] - me[2]) / k - wob));
  }
  /** Latest snapshot row for a slot (default: this player). */
  row(slot = this.me?.slot) {
    return this.snaps.at(-1)?.p.find((r) => r[0] === slot);
  }
  /** Vanish like a phone in a tunnel: no close frame. */
  drop(): void {
    this.ws.terminate();
  }
  close(): void {
    this.ws.close();
  }
}

/** A room with n players, everyone but the host ready. Classic unless told otherwise. */
export async function party(port: number, n: number, settings: Partial<RoomSettings> = { mode: 'classic' }): Promise<SimClient[]> {
  const clients = await Promise.all(Array.from({ length: n }, (_, i) => SimClient.open(port, `Owl ${i + 1}`)));
  const code = await clients[0]!.create();
  clients[0]!.send({ t: 'settings', ...settings });
  for (const c of clients.slice(1)) {
    await c.join(code);
    c.ready();
  }
  await clients[0]!.until(
    () => clients[0]!.room!.players.length === n && clients[0]!.room!.players.slice(1).every((p) => p.ready),
    'everyone ready',
  );
  return clients;
}
