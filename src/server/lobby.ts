import { CODE_LENGTH, normalizeCode, PROTOCOL_VERSION } from '../shared/constants.ts';
import { ClientMessage, type ErrorCode } from '../shared/protocol.ts';
import type { ServerConfig } from './config.ts';
import type { Conn } from './conn.ts';
import { KeyedLimiter } from './limits.ts';
import { makeCode } from './names.ts';
import { Room, RoomError } from './room.ts';

/** Owns every room and routes each message to the right one. */
export class Lobby {
  readonly rooms = new Map<string, Room>();
  private readonly creates: KeyedLimiter;
  private readonly misses: KeyedLimiter;

  constructor(private readonly cfg: ServerConfig) {
    this.creates = new KeyedLimiter(1 / 20, cfg.createBurst);
    this.misses = new KeyedLimiter(1 / 3, cfg.lookupBurst);
  }

  receive(conn: Conn, raw: string): void {
    if (!conn.bucket.take()) {
      // Drop the excess; hang up on anything that keeps hammering.
      if (++conn.dropped > this.cfg.msgBurst * 4) conn.close(1008, 'too many messages');
      return;
    }
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return this.fail(conn, 'bad_message', 'That message could not be read.');
    }
    const parsed = ClientMessage.safeParse(json);
    if (!parsed.success) {
      const v = (json as { v?: unknown } | null)?.v;
      if (typeof v === 'number' && v !== PROTOCOL_VERSION) return this.stale(conn);
      return this.fail(conn, 'bad_message', 'That message was not valid.');
    }
    try {
      this.route(conn, parsed.data);
    } catch (e) {
      if (e instanceof RoomError) this.fail(conn, e.code, e.message);
      else throw e;
    }
  }

  private route(conn: Conn, msg: ClientMessage): void {
    if ('v' in msg && msg.v !== PROTOCOL_VERSION) return this.stale(conn);
    switch (msg.t) {
      case 'ping':
        conn.send({ t: 'pong', c: msg.c, now: Date.now() });
        return;
      case 'create': {
        if (conn.room) return;
        if (this.rooms.size >= this.cfg.maxRooms) {
          throw new RoomError('busy', 'Every room is taken right now. Try again in a few minutes.');
        }
        if (!this.creates.take(conn.ip)) {
          throw new RoomError('slow_down', 'Too many new rooms from this network. Wait a minute, then try again.');
        }
        const room = new Room(makeCode((c) => this.rooms.has(c)), this.cfg);
        this.rooms.set(room.code, room);
        room.join(conn, msg.name, msg.look);
        return;
      }
      case 'join': {
        if (conn.room) return;
        const room = this.find(conn, msg.code);
        if (msg.token && room.resume(conn, msg.token)) return;
        room.join(conn, msg.name, msg.look);
        return;
      }
      case 'resume': {
        if (conn.room) return;
        const room = this.rooms.get(normalizeCode(msg.code));
        if (!room?.resume(conn, msg.token)) {
          this.countMiss(conn);
          throw new RoomError('gone', 'That room has closed. Start a new one or ask for a new code.');
        }
        return;
      }
      case 'watch':
        if (!conn.room) this.find(conn, msg.code).watch(conn);
        return;
      case 'peek': {
        const room = this.find(conn, msg.code);
        conn.send({
          t: 'peek',
          code: room.code,
          players: room.players.size,
          full: room.players.size >= 8,
          host: room.host?.name ?? null,
        });
        return;
      }
      default:
        conn.room?.handle(conn, msg);
    }
  }

  private find(conn: Conn, rawCode: string): Room {
    const code = normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (room) return room;
    this.countMiss(conn);
    throw new RoomError(
      'no_room',
      code.length === CODE_LENGTH
        ? `There is no room ${code}. Check the code, or ask for a new link.`
        : `Room codes have ${CODE_LENGTH} characters.`,
    );
  }

  /** Slows down anyone guessing codes. */
  private countMiss(conn: Conn): void {
    if (!this.misses.take(conn.ip)) {
      throw new RoomError('slow_down', 'Too many wrong codes. Wait a minute, then try again.');
    }
  }

  private stale(conn: Conn): void {
    this.fail(conn, 'version', 'The game was updated. Refresh this page to keep playing.');
  }
  private fail(conn: Conn, code: ErrorCode, msg: string): void {
    conn.send({ t: 'error', code, msg });
  }

  step(now: number): void {
    for (const r of this.rooms.values()) r.step(now);
  }

  housekeep(now: number): void {
    for (const r of this.rooms.values()) if (r.housekeep(now)) this.rooms.delete(r.code);
    this.creates.sweep(now);
    this.misses.sweep(now);
  }
}
