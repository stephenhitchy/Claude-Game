import { WebSocket } from 'ws';
import type { ServerMessage } from '../shared/protocol.ts';
import type { Bucket } from './limits.ts';
import type { Room } from './room.ts';

/** Skip snapshots for a phone that is this far behind; it will get a full one later. */
const BACKLOG_LIMIT = 48 * 1024;

/** One live socket. A player can outlive several of these. */
export class Conn {
  room: Room | null = null;
  /** Null while unjoined, and for spectators. */
  playerId: string | null = null;
  alive = true;
  dropped = 0;
  needsFull = false;

  constructor(
    readonly ws: WebSocket,
    readonly ip: string,
    readonly bucket: Bucket,
  ) {}

  send(msg: ServerMessage): void {
    this.sendRaw(JSON.stringify(msg));
  }
  sendRaw(data: string): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(data);
  }
  /** Returns false if the snapshot was skipped because the socket is backed up. */
  sendSnapshot(data: string): boolean {
    if (this.ws.bufferedAmount > BACKLOG_LIMIT) {
      this.needsFull = true;
      return false;
    }
    this.sendRaw(data);
    return true;
  }
  close(code: number, reason: string): void {
    this.ws.close(code, reason);
  }
}
