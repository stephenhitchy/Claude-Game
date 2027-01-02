import { useMemo, useState } from 'react';
import { MAX_PLAYERS } from '../../shared/constants.ts';
import { colorHex } from '../../shared/looks.ts';
import type { PlayerView, RoomView } from '../../shared/protocol.ts';
import { MAPS, roomFor } from '../../shared/sim/chaos/maps.ts';
import { CHAOS } from '../../shared/sim/chaos/settings.ts';
import { sfx } from '../audio.ts';
import { net } from '../net/connection.ts';
import { encodeQr } from '../qr.ts';
import { type Action, prompt } from '../input.ts';
import { picture } from '../picture.ts';
import { toast, useApp } from '../store.ts';
import { Touch } from './Hud.tsx';
import { Button, Cap, Dialog, Icon, joinNames, Owl } from './parts.tsx';
import { clock, ITEMS, itemsOn, nextMap, Setup, type SetupTab } from './Setup.tsx';
import { Wardrobe } from './Wardrobe.tsx';

export const inviteLink = (code: string) => `${location.origin}/${code}`;

export function Qr({ text }: { text: string }) {
  const { d, n } = useMemo(() => {
    const g = encodeQr(text);
    let path = '';
    g.forEach((row, r) => row.forEach((on, c) => on && (path += `M${c + 3} ${r + 3}h1v1h-1z`)));
    return { d: path, n: g.length + 6 };
  }, [text]);
  return (
    <svg className="qr" viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label={`QR code for ${text}`}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}

async function share(code: string): Promise<void> {
  const url = inviteLink(code);
  if (navigator.share) {
    try {
      await navigator.share({ title: 'After Hours', text: 'Join my After Hours room', url });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied. Send it to somebody.');
  } catch {
    toast(url);
  }
}

export function Lobby({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const [dialog, setDialog] = useState<'qr' | 'owl' | SetupTab | PlayerView | null>(null);
  const me = room.players.find((p) => p.id === you);
  const isHost = room.hostId === you;
  const host = room.players.find((p) => p.id === room.hostId);
  const waiting = room.players.filter((p) => p.online && !p.ready && p.id !== room.hostId);
  const others = room.players.filter((p) => p.online && p.id !== you).length;

  return (
    <main className="lobby">
      <Touch mayhem />
      <section className="door" data-panel="" data-ui="">
        <div className="stub">
          <div className="stub-code">
            <span>Room code</span>
            <strong>{room.code}</strong>
          </div>
          <Button kind="night" onClick={() => void share(room.code)}>
            Invite
          </Button>
          <Button kind="night" onClick={() => setDialog('qr')}>
            QR
          </Button>
        </div>
        <div className="list">
          <h2>
            Guest list <span>{`${room.players.length} of ${MAX_PLAYERS}`}</span>
          </h2>
          <ul>
            {room.players.map((p) => (
              <li key={p.id}>
                <Guest
                  p={p}
                  mine={p.id === you}
                  host={p.id === room.hostId}
                  onClick={p.id === you ? () => setDialog('owl') : isHost ? () => setDialog(p) : undefined}
                />
              </li>
            ))}
          </ul>
          {isHost ? <Regulars room={room} /> : null}
        </div>
      </section>

      {me && dialog !== 'owl' ? <You me={me} onChange={() => setDialog('owl')} /> : null}

      <section className="tonight" data-ui="">
        <Tonight room={room} isHost={isHost} onOpen={setDialog} />
        <div className="go">
          {isHost ? (
            <>
              <Button kind="main" disabled={waiting.length > 0} onClick={() => net.startRound()}>
                {others === 0 ? 'Practice solo' : 'Start round'}
              </Button>
              <p>
                {waiting.length
                  ? `Waiting for ${joinNames(waiting.map((p) => p.name))}`
                  : others === 0
                    ? 'Invite somebody, or add a few regulars.'
                    : 'Everyone is ready.'}
              </p>
            </>
          ) : (
            <>
              <Button
                kind={me?.ready ? 'plain' : 'main'}
                pressed={!!me?.ready}
                onClick={() => {
                  if (!me?.ready) sfx.ready();
                  net.ready(!me?.ready);
                }}
              >
                {me?.ready ? 'Ready. Tap to undo' : "I'm ready"}
              </Button>
              <p>{me?.ready ? `Waiting for ${host?.name ?? 'the host'} to start` : `${host?.name ?? 'The host'} starts once everyone is ready.`}</p>
            </>
          )}
        </div>
      </section>

      {dialog === 'qr' ? (
        <Dialog title="Scan to join" onClose={() => setDialog(null)}>
          <Qr text={inviteLink(room.code)} />
          <p className="big-link">{inviteLink(room.code).replace(/^https?:\/\//, '')}</p>
          <p>
            Got a TV or laptop handy? Open <strong>{`${location.host}/tv/${room.code}`}</strong> on it to show the whole street.
          </p>
        </Dialog>
      ) : null}
      {dialog === 'map' || dialog === 'items' || dialog === 'rules' ? <Setup room={room} isHost={isHost} tab={dialog} onTab={setDialog} onClose={() => setDialog(null)} /> : null}
      {dialog === 'owl' && me ? <Wardrobe room={room} me={me} onClose={() => setDialog(null)} /> : null}
      {dialog && typeof dialog === 'object' ? (
        <Dialog title={dialog.name} onClose={() => setDialog(null)}>
          {dialog.regular ? null : (
            <Button
              disabled={!dialog.online}
              onClick={() => {
                net.makeHost(dialog.id);
                setDialog(null);
              }}
            >
              Make host
            </Button>
          )}
          <Button
            kind="danger"
            onClick={() => {
              net.kick(dialog.id);
              setDialog(null);
            }}
          >
            Remove from room
          </Button>
        </Dialog>
      ) : null}
    </main>
  );
}

/** Your owl, in the corner it will have during the round, with what the keys do. */
function You({ me, onChange }: { me: PlayerView; onChange: () => void }) {
  useApp((s) => s.settings.keys);
  const pad = useApp((s) => s.pad);
  const key = (a: Action) => <kbd>{prompt(a, pad)}</kbd>;
  return (
    <section className="you" data-ui="">
      <button type="button" className="you-owl" aria-label="Change your owl" onClick={onChange}>
        <span className="mugshot">
          <Cap color={colorHex(me.look.color)} />
          <span className="mug fine"><Owl look={me.look} size={104} face /></span>
        </span>
        <span className="you-name">
          <strong>{me.name}</strong>
          <span>Change owl</span>
        </span>
      </button>
      <p className="you-keys">
        <span>{key('up')}{pad ? null : <>{key('left')}{key('down')}{key('right')}</>} walk</span>
        <span>{key('attack')} swing</span>
        <span>{key('jump')} jump</span>
        <span>{key('dash')} dash</span>
        <span>{key('interact')} grab</span>
        <span>{key('taunt')} taunt</span>
      </p>
    </section>
  );
}

/** What is on tonight, in one glance and with a picture. All of it opens the page where it is decided. */
function Tonight({ room, isHost, onOpen }: { room: RoomView; isHost: boolean; onOpen: (t: SetupTab) => void }) {
  const s = room.settings;
  const mayhem = s.mode !== 'classic';
  const id = nextMap(room);
  const n = itemsOn(room);
  return (
    <div className="bill">
      <button type="button" className="bill-map" aria-label={`${isHost ? 'Change map' : 'See the maps'}. Next is ${MAPS[id].name}`} onClick={() => (sfx.tap(), onOpen('map'))}>
        <img key={id} src={picture(id)} alt="" />
        <span className="bill-where">
          <small>{mayhem && s.map === 'auto' ? 'Auto, next up' : 'Next up'}</small>
          <strong>{MAPS[id].name}</strong>
        </span>
        <span className="bill-change">{isHost ? 'Change map' : 'All maps'}</span>
      </button>
      <div className="bill-facts">
        <button type="button" onClick={() => (sfx.tap(), onOpen('items'))}>
          <small>Items</small>
          <strong>{!mayhem || !n ? 'None' : n === ITEMS.length ? `All ${n}` : `${n} of ${ITEMS.length}`}</strong>
        </button>
        <button type="button" onClick={() => (sfx.tap(), onOpen('rules'))}>
          <small>House rules</small>
          <strong>{s.mode === 'ffa' ? `Free-for-all, first to ${s.limit}${s.trial === 'none' && (s.shelves === 'usual' || !roomFor(id)) ? '' : ', on trial'}` : `${mayhem ? CHAOS[s.chaos].name : 'Classic'}, ${clock(s.roundSeconds)}`}</strong>
        </button>
      </div>
    </div>
  );
}

/** For when it is just you, or nearly. */
function Regulars({ room }: { room: RoomView }) {
  const n = room.players.filter((p) => p.regular).length;
  const free = MAX_PLAYERS - room.players.length;
  if (!n && !free) return null;
  return (
    <div className="regulars" role="group" aria-label="Regulars">
      <span>
        <strong>Regulars</strong>
        <small>Not real people. Do not tell them.</small>
      </span>
      <button type="button" className="step" aria-label="One fewer regular" disabled={n === 0} onClick={() => (sfx.tap(), net.regulars(n - 1))}>
        −
      </button>
      <em aria-live="polite">{n}</em>
      <button type="button" className="step" aria-label="One more regular" disabled={free === 0} onClick={() => (sfx.join(), net.regulars(n + 1))}>
        +
      </button>
    </div>
  );
}

function Guest({ p, mine, host, onClick }: { p: PlayerView; mine: boolean; host: boolean; onClick?: () => void }) {
  const status = p.regular ? 'Regular' : !p.online ? 'Away' : host ? 'Host' : p.ready ? 'Ready' : 'Not ready';
  const inner = (
    <>
      <Owl look={p.look} size={40} asleep={!p.online} />
      <span className="guest-name">
        <strong>{p.name}</strong>
        <span>
          {status}
          {p.wins ? `, ${p.wins} ${p.wins === 1 ? 'win' : 'wins'}` : ''}
        </span>
      </span>
      {(p.ready || host) && p.online ? (
        <span className="stamp">
          <Icon name="check" size={20} />
        </span>
      ) : null}
    </>
  );
  const cls = `guest${mine ? ' mine' : ''}${p.online ? '' : ' away'}`;
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-label={mine ? `${p.name}, ${status}. Change your owl` : `${p.name}, ${status}. Host options`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
