import { useEffect, useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { sfx } from '../audio.ts';
import { net } from '../net/connection.ts';
import { isCalm, setSettings, useApp } from '../store.ts';
import { Hud } from './Hud.tsx';
import { inviteLink, Lobby, Qr } from './Lobby.tsx';
import { Button, Dialog, Icon, joinNames } from './parts.tsx';
import { Results } from './Results.tsx';
import { Title } from './Title.tsx';

export function App() {
  const room = useApp((s) => s.room);
  const tv = useApp((s) => s.tv);
  const link = useApp((s) => s.link);
  const toast = useApp((s) => s.toast);
  const [settings, openSettings] = useState(false);
  const calm = useApp(() => isCalm());
  useEffect(() => {
    document.documentElement.classList.toggle('calm', calm);
  }, [calm]);

  return (
    <>
      {!room ? <Title /> : <InRoom room={room} tv={tv} />}
      {tv && room ? null : (
        <div className="corner">
          {room ? <Leave room={room} /> : null}
          <button type="button" className="round-btn" aria-label="Settings" onClick={() => openSettings(true)}>
            <Icon name="settings" />
          </button>
        </div>
      )}
      {settings ? <Settings onClose={() => openSettings(false)} /> : null}
      {link === 'lost' && room ? (
        <p className="link-lost" role="status">
          Connection lost. Getting you back in.
        </p>
      ) : null}
      {link === 'replaced' ? (
        <Dialog title="Playing in another tab" onClose={() => net.playHere()}>
          <p>You opened this room somewhere else, so this tab stepped aside.</p>
          <Button kind="main" onClick={() => net.playHere()}>
            Play here instead
          </Button>
        </Dialog>
      ) : null}
      {toast ? (
        <p key={toast.id} className="toast" role="status">
          {toast.text}
        </p>
      ) : null}
    </>
  );
}

function InRoom({ room, tv }: { room: RoomView; tv: boolean }) {
  if (room.phase === 'lobby') return tv ? <TvLobby room={room} /> : <Lobby room={room} />;
  if (room.phase === 'results') return <Results room={room} tv={tv} />;
  return <Hud room={room} tv={tv} />;
}

function TvLobby({ room }: { room: RoomView }) {
  const waiting = room.players.filter((p) => p.online && !p.ready && p.id !== room.hostId);
  return (
    <main className="tv-lobby">
      <section className="ticket tv-ticket" data-panel="">
        <Qr text={inviteLink(room.code)} />
        <p>Scan to join, or go to {location.host} and enter</p>
        <strong className="tv-code">{room.code}</strong>
        <p>
          {!room.players.length
            ? 'Nobody is here yet.'
            : waiting.length
              ? `Waiting for ${joinNames(waiting.map((p) => p.name))}`
              : `${room.players.length === 1 ? '1 owl' : `${room.players.length} owls`} at the door`}
        </p>
      </section>
    </main>
  );
}

function Leave({ room }: { room: RoomView }) {
  const [ask, setAsk] = useState(false);
  const busy = room.phase === 'countdown' || room.phase === 'playing';
  return (
    <>
      <button type="button" className="round-btn" aria-label="Leave room" onClick={() => setAsk(true)}>
        <Icon name="door" />
      </button>
      {ask ? (
        <Dialog title="Leave the room?" onClose={() => setAsk(false)}>
          <p>{busy ? 'You will drop every slice you are holding.' : 'You can come back with the same code while the room is open.'}</p>
          <Button kind="danger" onClick={() => net.leave()}>
            Leave room
          </Button>
          <Button onClick={() => setAsk(false)}>Stay</Button>
        </Dialog>
      ) : null}
    </>
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  const s = useApp((a) => a.settings);
  return (
    <Dialog title="Settings" onClose={onClose}>
      <label className="row">
        <span>Sound</span>
        <input type="checkbox" className="switch" checked={!s.muted} onChange={(e) => setSettings({ muted: !e.target.checked })} />
      </label>
      <label className="row">
        <span>Volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.volume}
          disabled={s.muted}
          onChange={(e) => {
            setSettings({ volume: Number(e.target.value) });
            sfx.tap();
          }}
        />
      </label>
      <label className="row">
        <span>
          Reduced motion
          <small>No screen shake, flicker or confetti</small>
        </span>
        <input type="checkbox" className="switch" checked={isCalm()} onChange={(e) => setSettings({ calm: e.target.checked })} />
      </label>
      <label className="row">
        <span>
          Left-handed controls
          <small>Steer with the right thumb</small>
        </span>
        <input type="checkbox" className="switch" checked={s.leftHanded} onChange={(e) => setSettings({ leftHanded: e.target.checked })} />
      </label>
    </Dialog>
  );
}
