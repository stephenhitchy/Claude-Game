import { randomBytes, randomInt } from 'node:crypto';
import { MAX_PLAYERS, SNAPSHOT_EVERY, TICK_DT } from '../shared/constants.ts';
import { COLOR_IDS, type Look } from '../shared/looks.ts';
import type { ClientMessage, ErrorCode, Phase, RoomSettings, RoomView, RoundResults, Snapshot } from '../shared/protocol.ts';
import { chooseMap, type MapId } from '../shared/sim/chaos/maps.ts';
import { Hangout } from '../shared/sim/hangout.ts';
import { busy, type Input } from '../shared/sim/movement.ts';
import type { Round } from '../shared/sim/round.ts';
import type { ServerConfig } from './config.ts';
import type { Conn } from './conn.ts';
import { MODES } from './modes.ts';
import { cleanName, uniqueName } from './names.ts';

const TICK_MS = TICK_DT * 1000;
/** Inputs waiting beyond this are merged so a stalled phone does not lag forever. */
const QUEUE_TARGET = 3;
const QUEUE_MAX = 12;
/** Repeat the last input for this many ticks when the network goes quiet. */
const HOLD_TICKS = 8;

export interface Player {
  id: string;
  /** Secret. Only ever sent to the player it belongs to. */
  token: string;
  slot: number;
  name: string;
  look: Look;
  ready: boolean;
  wins: number;
  conn: Conn | null;
  offlineSince: number | null;
  queue: Array<{ s: number; input: Input }>;
  held: Input;
  heldFor: number;
  lastSeq: number;
  ack: number;
}

export class RoomError extends Error {
  constructor(
    readonly code: ErrorCode,
    msg: string,
  ) {
    super(msg);
  }
}

export class Room {
  phase: Phase = 'lobby';
  readonly players = new Map<string, Player>();
  readonly watchers = new Set<Conn>();
  private hostId: string | null = null;
  private settings: RoomSettings = { roundSeconds: 60, mode: 'mayhem', map: 'auto', chaos: 'party', tweaks: {}, humor: 'unfiltered' };
  /** What is being played on the street outside. In the lobby that is nothing in particular. */
  private round: Round = new Hangout({ slots: [], seed: randomInt(2 ** 31) });
  /** The street people are standing on. */
  private map: MapId = 'corner';
  private roundNo = 0;
  /** Counts every round and every wait between rounds, so late packets can be told apart. */
  private sceneNo = 1;
  private startsAt: number | null = null;
  private endsAt: number | null = null;
  private resultsAt = 0;
  private results: RoundResults | null = null;
  private nextTickAt = 0;
  private emptySince: number | null;

  constructor(
    readonly code: string,
    private readonly cfg: ServerConfig,
    now = Date.now(),
  ) {
    this.emptySince = now;
    this.nextTickAt = now + TICK_MS;
  }

  /* ---------- people ---------- */

  get host(): Player | null {
    return this.hostId ? (this.players.get(this.hostId) ?? null) : null;
  }
  private online(): Player[] {
    return [...this.players.values()].filter((p) => p.conn);
  }

  join(conn: Conn, rawName: string, look: Look): Player {
    if (this.players.size >= MAX_PLAYERS) throw new RoomError('room_full', 'That room already has 8 owls in it.');
    const used = new Set([...this.players.values()].map((p) => p.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    const player: Player = {
      id: randomBytes(6).toString('base64url'),
      token: randomBytes(24).toString('base64url'),
      slot,
      name: uniqueName(cleanName(rawName), [...this.players.values()].map((p) => p.name)),
      look: this.freeLook(look, null),
      ready: false,
      wins: 0,
      conn: null,
      offlineSince: null,
      queue: [],
      held: { x: 0, y: 0, dash: false },
      heldFor: 0,
      lastSeq: -1,
      ack: -1,
    };
    this.players.set(player.id, player);
    this.hostId ??= player.id;
    this.round.addPlayer(slot);
    this.attach(conn, player);
    return player;
  }

  /** Reclaim an existing owl. Returns null if the token matches nobody here. */
  resume(conn: Conn, token: string): Player | null {
    const player = [...this.players.values()].find((p) => p.token === token);
    if (!player) return null;
    const old = player.conn;
    if (old && old !== conn) {
      // Same person in a second tab: the newest tab wins, so nobody plays twice.
      old.room = null;
      old.playerId = null;
      old.send({ t: 'bye', why: 'replaced' });
      old.close(4001, 'replaced');
    }
    this.attach(conn, player);
    return player;
  }

  watch(conn: Conn): void {
    conn.room = this;
    conn.playerId = null;
    this.watchers.add(conn);
    this.emptySince = null;
    this.welcome(conn, null);
    this.broadcast();
  }

  private attach(conn: Conn, player: Player): void {
    conn.room = this;
    conn.playerId = player.id;
    player.conn = conn;
    player.offlineSince = null;
    // A reloaded page starts counting inputs from zero again.
    player.queue = [];
    player.lastSeq = -1;
    player.ack = -1;
    this.emptySince = null;
    this.round.setAway(player.slot, false);
    this.welcome(conn, player);
    this.broadcast();
  }

  private welcome(conn: Conn, player: Player | null): void {
    conn.send({ t: 'welcome', you: player?.id ?? null, token: player?.token ?? null, room: this.view(), now: Date.now() });
    this.sendFull(conn);
  }

  /** The socket is gone. The owl stays until the grace period runs out. */
  detach(conn: Conn, now = Date.now()): void {
    conn.room = null;
    if (this.watchers.delete(conn)) {
      this.checkEmpty(now);
      this.broadcast();
      return;
    }
    const p = conn.playerId ? this.players.get(conn.playerId) : undefined;
    if (!p || p.conn !== conn) return;
    p.conn = null;
    p.offlineSince = now;
    p.queue = [];
    p.held = { x: 0, y: 0, dash: false };
    this.round.setAway(p.slot, true);
    this.checkEmpty(now);
    this.broadcast();
  }

  private remove(p: Player): void {
    this.players.delete(p.id);
    this.round.removePlayer(p.slot);
    if (p.conn) {
      p.conn.room = null;
      p.conn.playerId = null;
      p.conn = null;
    }
    if (this.hostId === p.id) this.passHost();
    this.checkEmpty(Date.now());
  }

  private passHost(): void {
    const next = this.online()[0] ?? [...this.players.values()][0];
    this.hostId = next?.id ?? null;
    if (next) next.ready = false;
  }

  private checkEmpty(now: number): void {
    const anyone = this.online().length > 0 || this.watchers.size > 0;
    this.emptySince = anyone ? null : (this.emptySince ?? now);
  }

  private freeLook(want: Look, self: Player | null): Look {
    const taken = new Set([...this.players.values()].filter((p) => p !== self).map((p) => p.look.color));
    if (!taken.has(want.color)) return { ...want };
    return { ...want, color: COLOR_IDS.find((c) => !taken.has(c)) ?? want.color };
  }

  /* ---------- messages ---------- */

  handle(conn: Conn, msg: ClientMessage): void {
    const p = conn.playerId ? this.players.get(conn.playerId) : undefined;
    if (!p) return;
    const isHost = p.id === this.hostId;
    switch (msg.t) {
      case 'input':
        this.onInput(p, msg);
        return;
      case 'profile': {
        const others = [...this.players.values()].filter((o) => o !== p).map((o) => o.name);
        p.name = uniqueName(cleanName(msg.name), others);
        p.look = this.freeLook(msg.look, p);
        break;
      }
      case 'ready':
        if (this.phase !== 'lobby') return;
        p.ready = msg.ready;
        break;
      case 'settings':
        if (!isHost || this.phase !== 'lobby') return;
        {
          const { t: _t, ...patch } = msg;
          // Picking a preset clears the fine-tuning made on top of the last one.
          if (patch.chaos && !patch.tweaks) patch.tweaks = {};
          this.settings = { ...this.settings, ...patch };
          // Everyone waits on the street the round will use, so they can look round it first.
          if (this.outside() !== this.map) {
            this.hangAbout();
            return;
          }
        }
        break;
      case 'start':
        if (!isHost) return;
        this.start();
        break;
      case 'lobby':
        if (!isHost || this.phase !== 'results') return;
        this.toLobby();
        return;
      case 'host': {
        const next = this.players.get(msg.id);
        if (!isHost || !next?.conn) return;
        this.hostId = next.id;
        break;
      }
      case 'kick': {
        const out = this.players.get(msg.id);
        if (!isHost || !out || out === p) return;
        const c = out.conn;
        this.remove(out);
        c?.send({ t: 'bye', why: 'kicked' });
        break;
      }
      case 'leave':
        this.remove(p);
        conn.send({ t: 'bye', why: 'left' });
        break;
      default:
        return;
    }
    this.broadcast();
  }

  private onInput(p: Player, msg: Extract<ClientMessage, { t: 'input' }>): void {
    if ((this.phase !== 'playing' && this.phase !== 'lobby') || msg.s <= p.lastSeq) return;
    p.lastSeq = msg.s;
    p.queue.push({ s: msg.s, input: { x: msg.x, y: msg.y, dash: msg.d === 1, aim: msg.a, buttons: msg.b ?? 0, lag: msg.l } });
    if (p.queue.length > QUEUE_MAX) p.queue.splice(0, p.queue.length - QUEUE_MAX);
  }

  /* ---------- the round ---------- */

  private start(now = Date.now()): void {
    if (this.phase !== 'lobby' && this.phase !== 'results') return;
    if (this.phase === 'lobby') {
      const waiting = this.online().filter((p) => p.id !== this.hostId && !p.ready);
      if (waiting.length) throw new RoomError('not_ready', `Waiting for ${waiting.map((p) => p.name).join(', ')}.`);
    }
    const seconds = this.cfg.forceRoundSeconds ?? this.settings.roundSeconds;
    const slots = [...this.players.values()].map((p) => p.slot);
    this.map = this.settings.mode === 'classic' ? 'corner' : chooseMap(this.settings.map, this.online().length);
    this.round = MODES[this.settings.mode]({ seconds, slots, seed: randomInt(2 ** 31), settings: this.settings, map: this.map });
    this.newScene();
    this.roundNo++;
    this.results = null;
    this.phase = 'countdown';
    this.startsAt = now + this.cfg.countdownMs;
    this.endsAt = this.startsAt + seconds * 1000;
    // Players must hear about the round before its first snapshot.
    this.broadcast();
    for (const c of this.conns()) this.sendFull(c);
  }

  /** Everyone starts counting inputs again whenever the street is swapped for a new one. */
  private newScene(): void {
    this.sceneNo++;
    for (const p of this.players.values()) {
      p.queue = [];
      p.held = { x: 0, y: 0, dash: false };
      p.lastSeq = -1;
      p.ack = -1;
      if (!p.conn) this.round.setAway(p.slot, true);
    }
  }

  private toLobby(now = Date.now()): void {
    this.phase = 'lobby';
    this.results = null;
    this.startsAt = null;
    this.endsAt = null;
    for (const p of this.players.values()) p.ready = false;
    this.hangAbout(now);
  }
  /** The street to wait on. With `auto` nobody knows yet how many will come, so it is the corner. */
  private outside(): MapId {
    return this.settings.mode === 'mayhem' && this.settings.map === 'strip' ? 'strip' : 'corner';
  }
  /** Put everybody outside, on a fresh street. */
  private hangAbout(now = Date.now()): void {
    this.map = this.outside();
    this.round = new Hangout({ slots: [...this.players.values()].map((p) => p.slot), seed: randomInt(2 ** 31), map: this.map });
    this.newScene();
    this.nextTickAt = now + TICK_MS;
    // Players must hear about the lobby before the first look at it.
    this.broadcast();
    for (const c of this.conns()) this.sendFull(c);
  }

  private finish(now: number): void {
    const { round } = this;
    const bySlot = new Map([...this.players.values()].map((p) => [p.slot, p]));
    const scores = round.scores().filter((s) => bySlot.has(s.slot));
    const top = scores[0]?.score ?? 0;
    const rows = scores.map((s) => {
      const p = bySlot.get(s.slot)!;
      return { ...s, id: p.id, name: p.name, look: p.look, place: 1 + scores.filter((o) => o.score > s.score).length };
    });
    // A tie at the top is shared. A round nobody scored in has no winner.
    const winners = top > 0 ? rows.filter((r) => r.score === top) : [];
    if (rows.length > 1) for (const w of winners) bySlot.get(w.slot)!.wins++;
    const awards = round.awards().flatMap((a) => {
      const p = bySlot.get(a.slot);
      return p ? [{ ...a, id: p.id, name: p.name }] : [];
    });
    this.results = { rows, awards, winners: winners.map((w) => w.id), mode: this.settings.mode, certificates: round.certificates?.() ?? [] };
    this.phase = 'results';
    this.resultsAt = now;
  }

  /** Called at the server's tick rate. Cheap when nothing is being played. */
  step(now: number): void {
    if (this.phase === 'countdown' && now >= this.startsAt!) {
      this.phase = 'playing';
      this.nextTickAt = this.startsAt! + TICK_MS;
      this.broadcast();
    }
    if (this.phase === 'lobby') {
      if (this.emptySince !== null || this.asleep()) {
        this.nextTickAt = now + TICK_MS;
        return;
      }
    } else if (this.phase !== 'playing') return;
    const { round } = this;
    for (let n = 0; now >= this.nextTickAt && !round.over; n++) {
      round.tick(this.takeInputs());
      this.nextTickAt += TICK_MS;
      if (round.tickCount % SNAPSHOT_EVERY === 0 || round.over) this.broadcastSnapshot(now);
      // After a long stall, carry on from now rather than sprinting to catch up.
      if (n >= 5) {
        const skipped = Math.max(0, now - this.nextTickAt);
        this.nextTickAt += skipped;
        if (this.endsAt !== null) this.endsAt += skipped;
        break;
      }
    }
    if (round.over) {
      this.finish(now);
      this.broadcast();
    }
  }

  /** A lobby nobody is touching costs nothing until somebody moves. */
  private asleep(): boolean {
    const { round } = this;
    if (!(round instanceof Hangout) || !round.napping) return false;
    for (const p of this.players.values()) {
      if (p.queue.some((q) => busy(q.input))) {
        round.wake();
        return false;
      }
      p.queue = [];
    }
    return true;
  }

  /** At most one input per player per tick, so sending faster gains nothing. */
  private takeInputs(): Map<number, Input> {
    const out = new Map<number, Input>();
    for (const p of this.players.values()) {
      let next = p.queue.shift();
      if (next && p.queue.length > QUEUE_TARGET) {
        const { dash, buttons } = next.input;
        next = p.queue.shift()!;
        next.input.dash ||= dash;
        next.input.buttons = (next.input.buttons ?? 0) | (buttons ?? 0);
      }
      if (next) {
        p.ack = next.s;
        p.held = { ...next.input, dash: false, buttons: 0 };
        p.heldFor = 0;
        out.set(p.slot, next.input);
      } else if (++p.heldFor <= HOLD_TICKS) {
        out.set(p.slot, p.held);
      }
    }
    return out;
  }

  /** Slow checks: grace periods and automatic returns. Returns true to delete the room. */
  housekeep(now: number): boolean {
    if (this.emptySince !== null) return now - this.emptySince >= this.cfg.emptyRoomMs;
    let changed = false;
    const anyOnline = this.online().length > 0;
    if (anyOnline) {
      for (const p of [...this.players.values()]) {
        if (p.offlineSince !== null && now - p.offlineSince >= this.cfg.playerGraceMs) {
          this.remove(p);
          changed = true;
        }
      }
      const host = this.host;
      if (!host || (host.offlineSince !== null && now - host.offlineSince >= this.cfg.hostGraceMs)) {
        this.passHost();
        changed = true;
      }
    }
    if (this.phase === 'results' && now - this.resultsAt >= this.cfg.resultsMs) {
      this.toLobby(now);
      changed = false;
    }
    if (changed) this.broadcast();
    return false;
  }

  /* ---------- sending ---------- */

  private *conns(): Iterable<Conn> {
    for (const p of this.players.values()) if (p.conn) yield p.conn;
    yield* this.watchers;
  }

  view(): RoomView {
    return {
      code: this.code,
      phase: this.phase,
      hostId: this.hostId,
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        slot: p.slot,
        name: p.name,
        look: p.look,
        ready: p.ready,
        online: p.conn !== null,
        wins: p.wins,
      })),
      watchers: this.watchers.size,
      round: this.roundNo,
      settings: this.settings,
      map: this.map,
      startsAt: this.startsAt,
      endsAt: this.endsAt,
      results: this.results,
    };
  }

  private broadcast(): void {
    const data = JSON.stringify({ t: 'room', room: this.view() });
    for (const c of this.conns()) c.sendRaw(data);
  }

  private snapshot(full: boolean, now: number): Snapshot {
    const { round } = this;
    const snap: Snapshot = { t: 'snap', r: this.sceneNo, k: round.tickCount, n: now, ...round.snapshot(full) };
    snap.a = [...this.players.values()].filter((p) => p.ack >= 0).map((p) => [p.slot, p.ack]);
    if (full) snap.full = 1;
    return snap;
  }

  private sendFull(conn: Conn): void {
    conn.needsFull = false;
    conn.sendSnapshot(JSON.stringify(this.snapshot(true, Date.now())));
  }

  private broadcastSnapshot(now: number): void {
    // One string shared by everyone: the cost of a tick barely grows with players.
    const data = JSON.stringify(this.snapshot(false, now));
    for (const c of this.conns()) {
      if (c.needsFull) this.sendFull(c);
      else c.sendSnapshot(data);
    }
  }

  shutdown(): void {
    for (const c of this.conns()) c.send({ t: 'bye', why: 'restart' });
  }
}
