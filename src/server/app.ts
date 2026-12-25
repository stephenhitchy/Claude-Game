import { readdirSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';
import { TICK_HZ } from '../shared/constants.ts';
import { DEFAULT_CONFIG, type ServerConfig } from './config.ts';
import { Conn } from './conn.ts';
import { Bucket } from './limits.ts';
import { Lobby } from './lobby.ts';

export interface GameServer {
  port: number;
  lobby: Lobby;
  close(): Promise<void>;
}

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  // Older Safari does not treat same-origin wss: as 'self'.
  "connect-src 'self' ws: wss:",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const MIME: Record<string, string> = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary' };

export async function startServer(opts: {
  port: number;
  clientDir?: string;
  config?: Partial<ServerConfig>;
}): Promise<GameServer> {
  const cfg: ServerConfig = { ...DEFAULT_CONFIG, ...opts.config };
  const lobby = new Lobby(cfg);

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.get('/healthz', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, rooms: lobby.rooms.size, connections: wss.clients.size, uptime: Math.round(process.uptime()) });
  });
  if (opts.clientDir) {
    const dir = opts.clientDir;
    // The build leaves a compressed copy beside anything big. Send that when the browser can read it.
    const packed = new Set(readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.br')).map((f) => `/${f.split(path.sep).join('/')}`));
    app.use((req, res, next) => {
      const type = MIME[path.extname(req.path)];
      if (type && packed.has(`${req.path}.br`)) {
        res.setHeader('Vary', 'Accept-Encoding');
        if (/\bbr\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
          req.url = `${req.path}.br`;
          res.setHeader('Content-Encoding', 'br');
          res.setHeader('Content-Type', type);
        }
      }
      next();
    });
    app.use(
      express.static(dir, {
        index: false,
        setHeaders: (res, file) => {
          const hashed = file.includes(`${path.sep}assets${path.sep}`);
          res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
        },
      }),
    );
    // Pages live at /, /CODE and /tv/CODE. Anything else is a real 404.
    app.get(/^\/(?:tv\/)?[A-Za-z0-9]{0,6}$/, (_req, res) => {
      res.sendFile(path.join(dir, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } });
    });
  }
  app.use((_req, res) => {
    res.status(404).type('text/plain').send('Not found');
  });

  const server = createServer(app);
  const perIp = new Map<string, number>();
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 2048,
    perMessageDeflate: false,
    // Other websites may not open sockets here. Non-browser clients send no Origin.
    verifyClient: ({ origin, req }) => {
      if (origin) {
        try {
          if (new URL(origin).host !== req.headers.host) return false;
        } catch {
          return false;
        }
      }
      return (perIp.get(clientIp(req, cfg)) ?? 0) < cfg.maxConnsPerIp;
    },
  });

  const conns = new Map<WebSocket, Conn>();
  wss.on('connection', (ws, req) => {
    const ip = clientIp(req, cfg);
    perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
    const conn = new Conn(ws, ip, new Bucket(cfg.msgRate, cfg.msgBurst));
    conns.set(ws, conn);
    ws.on('message', (data: RawData, isBinary) => {
      conn.alive = true;
      if (isBinary) return;
      try {
        lobby.receive(conn, data.toString());
      } catch (e) {
        // One bad message must never take every room down with it.
        console.error('message failed', e);
      }
    });
    ws.on('pong', () => {
      conn.alive = true;
    });
    ws.on('error', () => {});
    ws.on('close', () => {
      conns.delete(ws);
      const left = (perIp.get(ip) ?? 1) - 1;
      if (left > 0) perIp.set(ip, left);
      else perIp.delete(ip);
      conn.room?.detach(conn);
    });
  });

  const guard = (fn: () => void) => () => {
    try {
      fn();
    } catch (e) {
      console.error('timer failed', e);
    }
  };
  // Poll faster than the tick rate; each room keeps its own exact schedule.
  const tick = setInterval(guard(() => lobby.step(Date.now())), 1000 / TICK_HZ / 2);
  const house = setInterval(guard(() => lobby.housekeep(Date.now())), 250);
  // Phones often vanish without closing the socket. Pings find them.
  const beat = setInterval(
    guard(() => {
      for (const [ws, conn] of conns) {
        if (!conn.alive) ws.terminate();
        else {
          conn.alive = false;
          ws.ping();
        }
      }
    }),
    cfg.heartbeatMs,
  );

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(opts.port, '0.0.0.0', resolve);
  });

  return {
    port: (server.address() as AddressInfo).port,
    lobby,
    async close() {
      clearInterval(tick);
      clearInterval(house);
      clearInterval(beat);
      for (const r of lobby.rooms.values()) r.shutdown();
      for (const ws of conns.keys()) ws.close(1012, 'restarting');
      const force = setTimeout(() => {
        for (const ws of conns.keys()) ws.terminate();
      }, 500);
      wss.close();
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeIdleConnections();
      });
      clearTimeout(force);
    },
  };
}

/**
 * Behind Render's proxy the caller is the first X-Forwarded-For entry. A
 * client can forge it, so this only feeds soft limits and never identity.
 */
function clientIp(req: IncomingMessage, cfg: ServerConfig): string {
  if (cfg.trustProxy) {
    const fwd = req.headers['x-forwarded-for'];
    const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? 'unknown';
}
