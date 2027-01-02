import { DEFAULT_CONFIG } from '../../src/server/config.ts';
import { Conn } from '../../src/server/conn.ts';
import { Bucket } from '../../src/server/limits.ts';
import { Lobby } from '../../src/server/lobby.ts';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { PLAYTEST } from '../../src/shared/sim/ffa/trials.ts';

/**
 * The game's own server, in the same page as the game. Nothing about either
 * end knows: the browser opens a socket, and this is what answers. So it is a
 * room with regulars in it, and nobody else can ever join it.
 */
const lobby = new Lobby({ ...DEFAULT_CONFIG, createBurst: 1e6 });
setInterval(() => lobby.step(Date.now()), 1000 / TICK_HZ / 2);
setInterval(() => lobby.housekeep(Date.now()), 250);

/** Who is in the room when you get there. */
const REGULARS = 7;

class HomeSocket {
  static readonly OPEN = 1;
  readyState = 0;
  readonly bufferedAmount = 0;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  private readonly conn: Conn;

  constructor() {
    // What the server holds is the other end of the same wire.
    const far = {
      bufferedAmount: 0,
      send: (data: string) => queueMicrotask(() => this.onmessage?.({ data })),
      close: () => this.close(),
    };
    Object.defineProperty(far, 'readyState', { get: () => this.readyState });
    this.conn = new Conn(far as never, 'here', new Bucket(1e6, 1e6));
    queueMicrotask(() => {
      if (this.readyState > 0) return;
      this.readyState = 1;
      this.onopen?.();
    });
  }
  send(data: string): void {
    if (this.readyState !== 1) return;
    lobby.receive(this.conn, data);
    if ((JSON.parse(data) as { t?: string }).t !== 'create') return;
    lobby.receive(this.conn, JSON.stringify({ t: 'regulars', n: REGULARS }));
    // Apply the preset and any explicit --start overrides together, before
    // the lobby draws a map. The standalone preset still opens Dead Letter.
    if (process.env.PLAYTEST || process.env.START) {
      const preset = process.env.PLAYTEST ? PLAYTEST : {};
      const start = process.env.START ? JSON.parse(process.env.START) : {};
      lobby.receive(this.conn, JSON.stringify({ t: 'settings', ...preset, ...start }));
    }
  }
  close(): void {
    if (this.readyState > 1) return;
    this.readyState = 3;
    this.conn.room?.detach(this.conn);
    queueMicrotask(() => this.onclose?.());
  }
}
Object.assign(window, { WebSocket: HomeSocket });
// A file has no address to change, and trying is an error.
history.pushState = history.replaceState = () => {};
