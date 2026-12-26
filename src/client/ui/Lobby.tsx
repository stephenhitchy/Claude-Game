import { useMemo, useState } from 'react';
import { MAX_PLAYERS, ROUND_SECONDS } from '../../shared/constants.ts';
import { colorHex } from '../../shared/looks.ts';
import type { ModeId, PlayerView, RoomView } from '../../shared/protocol.ts';
import { chooseMap, MAP_IDS, MAPS } from '../../shared/sim/chaos/maps.ts';
import { SUPPLY, SUPPLY_IDS } from '../../shared/sim/chaos/supply.ts';
import { HUMOR, HUMOR_IDS } from '../../shared/sim/chaos/humor.ts';
import { CHAOS, CHAOS_IDS, CHAOS_KEYS, CHAOS_RANGES, type ChaosSettings } from '../../shared/sim/chaos/settings.ts';
import { sfx } from '../audio.ts';
import { net } from '../net/connection.ts';
import { encodeQr } from '../qr.ts';
import { type Action, prompt } from '../input.ts';
import { toast, useApp } from '../store.ts';
import { Touch } from './Hud.tsx';
import { Button, Cap, Choice, Dialog, Icon, joinNames, Owl } from './parts.tsx';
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
  const [dialog, setDialog] = useState<'qr' | 'owl' | 'rules' | 'tune' | PlayerView | null>(null);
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
        <div className="flyer">
          <Tonight room={room} />
          <Button onClick={() => setDialog('rules')}>House rules</Button>
        </div>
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
      {dialog === 'rules' ? (
        <Dialog title="House rules" side onClose={() => setDialog(null)}>
          <Rules room={room} isHost={isHost} onTune={() => setDialog('tune')} />
          {isHost ? null : <p>{host?.name ?? 'The host'} sets these.</p>}
        </Dialog>
      ) : null}
      {dialog === 'tune' ? <Tune room={room} isHost={isHost} onClose={() => setDialog('rules')} /> : null}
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

/** What is on tonight, in one glance. The details are behind House rules. */
function Tonight({ room }: { room: RoomView }) {
  const s = room.settings;
  const tuned = Object.keys(s.tweaks).length > 0;
  return (
    <p>
      <strong>Fowl Play</strong>
      <span>{s.mode === 'classic' ? 'Classic' : `Mayhem, ${CHAOS[s.chaos].name}${tuned ? ', adjusted' : ''}`}</span>
      <span>{`${s.roundSeconds} seconds${s.mode === 'mayhem' ? ` on ${MAPS[chooseMap(s.map, room.players.filter((p) => p.online).length, room.round)].name}` : ''}`}</span>
    </p>
  );
}

const MODES: ReadonlyArray<{ id: ModeId; name: string; hint: string }> = [
  { id: 'mayhem', name: 'Mayhem', hint: 'Weapons, respawns and property damage' },
  { id: 'classic', name: 'Classic', hint: 'Just loot, dashing and the taxi' },
];

const FLAPS: ReadonlyArray<{ id: 'on' | 'off'; name: string; hint: string }> = [
  { id: 'on', name: 'On', hint: 'Press jump again in the air. Once, and it is not dignified' },
  { id: 'off', name: 'Off', hint: 'One jump each' },
];

function Rules({ room, isHost, onTune }: { room: RoomView; isHost: boolean; onTune: () => void }) {
  const s = room.settings;
  const mayhem = s.mode === 'mayhem';
  const tuned = Object.keys(s.tweaks).length;
  return (
    <div className="rules">
      <Choice label="Fowl Play" value={s.mode} options={MODES} disabled={!isHost} onPick={(mode) => net.settings({ mode })} />
      <p>
        {mayhem
          ? `Hold the most Hoot Loot when time runs out. ${CHAOS[s.chaos].blurb} ${HUMOR[s.humor].blurb}`
          : 'Hold the most Hoot Loot when time runs out. Dash into owls to knock some loose. Mind the taxi.'}
      </p>
      {mayhem ? (
        <>
          <Choice
            label="Street" value={s.map} disabled={!isHost} onPick={(map) => net.settings({ map })}
            options={[{ id: 'auto', name: 'Auto', hint: 'A different street every round, to suit how many of you there are' }, ...MAP_IDS.map((id) => ({ id, name: MAPS[id].name, hint: MAPS[id].blurb }))]}
          />
          <Choice
            label="Chaos" value={s.chaos} disabled={!isHost} onPick={(chaos) => net.settings({ chaos })}
            options={CHAOS_IDS.map((id) => ({ id, name: CHAOS[id].name, hint: CHAOS[id].blurb }))}
          />
          <Choice
            label="Humor" value={s.humor} disabled={!isHost} onPick={(humor) => net.settings({ humor })}
            options={HUMOR_IDS.map((id) => ({ id, name: HUMOR[id].name, hint: HUMOR[id].blurb }))}
          />
          <Choice
            label="Weapons" value={s.supply} disabled={!isHost} onPick={(supply) => net.settings({ supply })}
            options={SUPPLY_IDS.map((id) => ({ id, name: SUPPLY[id].name, hint: SUPPLY[id].blurb }))}
          />
          <Choice label="Panic Flap" value={s.flap ? 'on' : 'off'} options={FLAPS} disabled={!isHost} onPick={(flap) => net.settings({ flap: flap === 'on' })} />
        </>
      ) : null}
      <Choice
        label="Round" value={s.roundSeconds} disabled={!isHost} onPick={(roundSeconds) => net.settings({ roundSeconds })}
        options={ROUND_SECONDS.map((id) => ({ id, name: `${id} sec` }))}
      />
      {mayhem ? (
        <button type="button" className="link" onClick={onTune}>
          {tuned ? `Fine-tuned (${tuned} changed)` : isHost ? 'Fine-tune the chaos' : 'See the exact settings'}
        </button>
      ) : null}
    </div>
  );
}

function Tune({ room, isHost, onClose }: { room: RoomView; isHost: boolean; onClose: () => void }) {
  const { chaos, tweaks } = room.settings;
  const base = CHAOS[chaos].settings;
  const [draft, setDraft] = useState<Partial<ChaosSettings>>(tweaks);
  const save = (next: Partial<ChaosSettings>) => {
    setDraft(next);
    net.settings({ tweaks: next });
  };
  return (
    <Dialog title={`${CHAOS[chaos].name}, adjusted`} onClose={onClose}>
      {CHAOS_KEYS.map((k) => {
        const r = CHAOS_RANGES[k];
        const v = draft[k] ?? base[k];
        return (
          <label key={k} className="row">
            <span>
              {r.name}
              <small>{r.step >= 1 ? v : `${Math.round(v * 100)}%`}</small>
            </span>
            <input
              type="range" min={r.min} max={r.max} step={r.step} value={v} disabled={!isHost}
              onChange={(e) => {
                const n = Number(e.target.value);
                const { [k]: _old, ...rest } = draft;
                save(Math.abs(n - base[k]) < r.step / 2 ? rest : { ...rest, [k]: n });
              }}
            />
          </label>
        );
      })}
      {isHost ? <Button onClick={() => save({})}>Reset to {CHAOS[chaos].name}</Button> : null}
    </Dialog>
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
