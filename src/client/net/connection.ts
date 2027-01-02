import { streetOf } from '../../shared/sim/chaos/maps.ts';
import type { Look } from '../../shared/looks.ts';
import { isCode, normalizeCode, PROTOCOL_VERSION } from '../../shared/constants.ts';
import type { ClientMessage, RoomSettings, ServerMessage } from '../../shared/protocol.ts';
import { Tape } from '../replay.ts';
import { app, storage, toast } from '../store.ts';
import { GameClient } from './game.ts';

interface Seat {
  code: string;
  token: string;
}
const SEAT = 'ah:seat';
/** Nothing heard for this long means the connection is dead, whatever the browser says. */
const SILENCE_MS = 7000;

export const game = new GameClient();
/** This round so far, for the highlights. */
export const tape = new Tape();

let ws: WebSocket | null = null;
let hello: ClientMessage | null = null;
let seat: Seat | null = null;
let retries = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let lastHeard = 0;

function send(msg: ClientMessage): boolean {
  if (ws?.readyState !== WebSocket.OPEN) return false;
  ws.send(JSON.stringify(msg));
  return true;
}
game.sendInput = (s, i) => {
  send({
    t: 'input', s, x: round3(i.x), y: round3(i.y), d: i.dash ? 1 : 0,
    ...(i.lag === undefined ? {} : { a: round3(i.aim ?? 0), b: i.buttons ?? 0, l: Math.min(2000, i.lag) }),
  });
};
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** What to say when a socket opens: reclaim our seat, watch, or the first hello. */
function greeting(): ClientMessage | null {
  const { room, tv } = app.get();
  if (tv && room) return { t: 'watch', v: PROTOCOL_VERSION, code: room.code };
  if (seat && room) return { t: 'resume', v: PROTOCOL_VERSION, code: seat.code, token: seat.token };
  return hello;
}

function open(): void {
  clearTimeout(retryTimer);
  if (ws) {
    ws.onclose = ws.onmessage = ws.onopen = null;
    ws.close();
  }
  const { room } = app.get();
  app.set({ link: room ? 'lost' : 'connecting' });
  const sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws = sock;
  lastHeard = Date.now();
  sock.onopen = () => {
    game.clock.reset();
    const g = greeting();
    if (g) send(g);
    send({ t: 'ping', c: Date.now() });
  };
  sock.onmessage = (e) => {
    lastHeard = Date.now();
    receive(JSON.parse(e.data as string) as ServerMessage);
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    ws = null;
    if (app.get().link === 'replaced') return;
    const { room: inRoom, busy } = app.get();
    if (!inRoom && !busy) return app.set({ link: 'idle' });
    if (inRoom) app.set({ link: 'lost' });
    if (!inRoom && retries >= 3) {
      retries = 0;
      return app.set({ link: 'idle', busy: false, notice: 'Could not reach the game. Check your connection, then try again.' });
    }
    const wait = Math.min(4000, 250 * 2 ** retries++) + Math.random() * 200;
    retryTimer = setTimeout(open, wait);
  };
}

function receive(m: ServerMessage): void {
  switch (m.t) {
    case 'snap':
      game.onSnapshot(m);
      if (app.get().room?.phase !== 'lobby') tape.add(m);
      return;
    case 'pong':
      game.clock.sample(m.c, m.now);
      return;
    case 'welcome': {
      retries = 0;
      hello = null;
      game.reset();
      game.clock.seed(m.now);
      if (m.token) {
        seat = { code: m.room.code, token: m.token };
        storage.write(SEAT, seat);
      }
      app.set({ link: 'online', busy: false, you: m.you, room: m.room, notice: null, invite: null, invitePeek: null });
      syncGame();
      const path = app.get().tv ? `/tv/${m.room.code}` : `/${m.room.code}`;
      if (location.pathname !== path) history.pushState(null, '', path);
      return;
    }
    case 'room':
      app.set({ room: m.room });
      syncGame();
      return;
    case 'peek':
      app.set({ invitePeek: { players: m.players, full: m.full, host: m.host }, link: 'online' });
      return;
    case 'bye':
      if (m.why === 'replaced') {
        app.set({ link: 'replaced' });
      } else if (m.why === 'kicked') leaveLocally('The host removed you from the room.');
      else if (m.why === 'restart') toast('The server is restarting. Hang tight.');
      return;
    case 'error':
      onError(m.code, m.msg);
  }
}

function onError(code: string, msg: string): void {
  if (code === 'not_ready') return toast(msg);
  if (code === 'gone' || code === 'version' || !app.get().room) {
    const wasInside = !!app.get().room;
    // Keep an invite code on screen unless the room itself is gone.
    const invite = code === 'no_room' || wasInside ? null : app.get().invite;
    leaveLocally(msg);
    app.set({ invite });
    if (code === 'no_room') history.replaceState(null, '', '/');
  }
}

function syncGame(): void {
  const { room, you } = app.get();
  game.slot = room?.players.find((p) => p.id === you)?.slot ?? null;
  const map = streetOf(room?.map ?? 'corner', room?.spare);
  if (map !== game.map) {
    // Nothing from the last street may be drawn on the new one, not even for the frame before the next update.
    game.map = map;
    game.things.reset(map);
  }
  // The lobby is the same street, so waiting is practice.
  game.playing = (room?.phase === 'playing' || room?.phase === 'lobby') && game.slot !== null;
}

function leaveLocally(notice: string | null): void {
  seat = null;
  hello = null;
  storage.write(SEAT, null);
  game.reset();
  game.playing = false;
  game.slot = null;
  app.set({ room: null, you: null, busy: false, notice, tv: false });
  if (location.pathname !== '/') history.pushState(null, '', '/');
}

/* ---------- actions used by the screens ---------- */

const act = (msg: ClientMessage) => {
  if (!send(msg)) toast('Not connected yet. Trying again.');
};

/** Send the first message now, or as soon as the socket opens. */
function start(msg: ClientMessage): void {
  hello = msg;
  app.set({ busy: true, notice: null });
  if (!send(msg)) open();
}

export const net = {
  create() {
    const { profile } = app.get();
    start({ t: 'create', v: PROTOCOL_VERSION, ...profile });
  },
  join(raw: string) {
    const code = normalizeCode(raw);
    if (!isCode(code)) {
      app.set({ notice: 'Room codes are 6 letters and numbers. Check it and try again.' });
      return;
    }
    const { profile } = app.get();
    const old = storage.read<Seat>(SEAT);
    start({ t: 'join', v: PROTOCOL_VERSION, code, ...profile, ...(old?.code === code ? { token: old.token } : {}) });
  },
  profile: () => act({ t: 'profile', ...app.get().profile }),
  /** Trying something on, without touching the name that may be half typed. */
  wear: (name: string, look: Look) => act({ t: 'profile', name, look }),
  ready: (ready: boolean) => act({ t: 'ready', ready }),
  settings: (patch: Partial<RoomSettings>) => act({ t: 'settings', ...patch }),
  regulars: (n: number) => act({ t: 'regulars', n }),
  startRound: () => act({ t: 'start' }),
  toLobby: () => act({ t: 'lobby' }),
  makeHost: (id: string) => act({ t: 'host', id }),
  kick: (id: string) => act({ t: 'kick', id }),
  leave() {
    send({ t: 'leave' });
    leaveLocally(null);
  },
  /** Take the seat back after opening the room in another tab. */
  playHere() {
    app.set({ link: 'lost' });
    open();
  },
};

/** Read the address bar: /CODE invites, /tv/CODE watches, / is the title screen. */
export function boot(): void {
  const m = /^\/(tv\/)?([A-Za-z0-9]{6})$/.exec(location.pathname);
  if (m) {
    const code = normalizeCode(m[2]!);
    if (m[1]) {
      app.set({ tv: true });
      start({ t: 'watch', v: PROTOCOL_VERSION, code });
    } else {
      const old = storage.read<Seat>(SEAT);
      if (old?.code === code && typeof old.token === 'string') {
        // Reloaded or reopened: walk straight back to our seat.
        seat = old;
        start({ t: 'resume', v: PROTOCOL_VERSION, code, token: old.token });
      } else {
        app.set({ invite: code });
        hello = { t: 'peek', v: PROTOCOL_VERSION, code };
        open();
      }
    }
  }

  setInterval(() => {
    if (!ws) return;
    if (ws.readyState === WebSocket.OPEN) send({ t: 'ping', c: Date.now() });
    if (Date.now() - lastHeard > SILENCE_MS) open();
  }, 2000);

  // Coming back from another app is when phones have quietly lost the socket.
  const wake = () => {
    if (document.visibilityState !== 'visible' || app.get().link === 'replaced') return;
    if (!app.get().room) return;
    if (!ws || ws.readyState > WebSocket.OPEN || Date.now() - lastHeard > 3000) {
      retries = 0;
      open();
    }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pageshow', wake);
  window.addEventListener('online', wake);
  window.addEventListener('popstate', () => {
    if (app.get().room && location.pathname === '/') net.leave();
    else if (!app.get().room && location.pathname !== '/') location.reload();
  });
}
