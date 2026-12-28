import { clampZoom, ZOOM_RANGE, ZOOMS, type ZoomId } from '../render3d/view.ts';
import { useEffect, useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { sfx } from '../audio.ts';
import { type Action, ACTION_IDS, ACTIONS, bind, bindUi, keyName, keysFor } from '../input.ts';
import { net } from '../net/connection.ts';
import { isCalm, setSettings, useApp } from '../store.ts';
import { Hud } from './Hud.tsx';
import { inviteLink, Lobby, Qr } from './Lobby.tsx';
import { Button, Choice, Dialog, Icon, joinNames } from './parts.tsx';
import { Speed } from './Speed.tsx';
import { Highlights } from './Highlights.tsx';
import { Results } from './Results.tsx';
import { Title } from './Title.tsx';

export function App() {
  const room = useApp((s) => s.room);
  const tv = useApp((s) => s.tv);
  const link = useApp((s) => s.link);
  const toast = useApp((s) => s.toast);
  const speed = useApp((s) => s.settings.speed);
  const [settings, openSettings] = useState(false);
  const [board, showBoard] = useState(false);
  const calm = useApp(() => isCalm());
  useEffect(() => {
    bindUi((a, down) => (a === 'menu' ? openSettings(true) : showBoard(down)));
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('calm', calm);
  }, [calm]);

  return (
    <>
      {!room ? <Title /> : <InRoom room={room} tv={tv} board={board} />}
      {tv && room ? null : (
        <div className="corner">
          {room ? <Leave room={room} /> : null}
          {document.fullscreenEnabled ? (
            <button type="button" className="round-btn desk-only" aria-label="Full screen" onClick={toggleFullscreen}>
              <Icon name="full" />
            </button>
          ) : null}
          <button type="button" className="round-btn" aria-label="Settings" onClick={() => openSettings(true)}>
            <Icon name="settings" />
          </button>
        </div>
      )}
      {speed ? <Speed /> : null}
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

function InRoom({ room, tv, board }: { room: RoomView; tv: boolean; board: boolean }) {
  const reel = useApp((s) => s.reel);
  if (room.phase === 'lobby') return tv ? <TvLobby room={room} /> : <Lobby room={room} />;
  if (reel) return <Highlights room={room} card={reel} tv={tv} />;
  if (room.phase === 'results') return <Results room={room} tv={tv} />;
  return <Hud room={room} tv={tv} board={board} />;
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
          <p>{busy ? 'You will drop all the loot you are holding.' : 'You can come back with the same code while the room is open.'}</p>
          <Button kind="danger" onClick={() => net.leave()}>
            Leave room
          </Button>
          <Button onClick={() => setAsk(false)}>Stay</Button>
        </Dialog>
      ) : null}
    </>
  );
}

type Tab = 'sound' | 'picture' | 'controls';
function Settings({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('sound');
  return (
    <Dialog title="Settings" onClose={onClose}>
      <Choice
        label="Section" value={tab} onPick={setTab}
        options={[{ id: 'sound', name: 'Sound' }, { id: 'picture', name: 'Picture' }, { id: 'controls', name: 'Controls' }]}
      />
      {tab === 'sound' ? <SoundSettings /> : tab === 'picture' ? <PictureSettings /> : <ControlSettings />}
    </Dialog>
  );
}

function Slider(props: { label: string; value: number; onChange: (n: number) => void; disabled?: boolean; hint?: string }) {
  return (
    <label className="row">
      <span>
        {props.label}
        {props.hint ? <small>{props.hint}</small> : null}
      </span>
      <input type="range" min={0} max={1} step={0.05} value={props.value} disabled={props.disabled} onChange={(e) => props.onChange(Number(e.target.value))} />
    </label>
  );
}
function Toggle(props: { label: string; hint?: string; on: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="row">
      <span>
        {props.label}
        {props.hint ? <small>{props.hint}</small> : null}
      </span>
      <input type="checkbox" className="switch" checked={props.on} onChange={(e) => props.onChange(e.target.checked)} />
    </label>
  );
}

function SoundSettings() {
  const s = useApp((a) => a.settings);
  const set = (patch: Parameters<typeof setSettings>[0], sample: () => void) => {
    setSettings(patch);
    sample();
  };
  return (
    <>
      <Toggle label="Sound" on={!s.muted} onChange={(on) => setSettings({ muted: !on })} />
      <Slider label="Volume" value={s.volume} disabled={s.muted} onChange={(volume) => set({ volume }, sfx.tap)} />
      <Slider label="Music" hint="The band at The Roost" value={s.music} disabled={s.muted} onChange={(music) => setSettings({ music })} />
      <Slider label="Impacts" hint="Pans, explosions, taxis" value={s.effects} disabled={s.muted} onChange={(effects) => set({ effects }, sfx.tap)} />
      <Slider label="Crowd and stings" hint="Gasps, laughter, dramatic chords" value={s.crowd} disabled={s.muted} onChange={(crowd) => set({ crowd }, sfx.gasp)} />
    </>
  );
}

function PictureSettings() {
  const s = useApp((a) => a.settings);
  const deep = s.renderer === '3d';
  const zoom = (Object.keys(ZOOMS) as ZoomId[]).find((z) => Math.abs(ZOOMS[z] - s.zoom) < 0.05);
  return (
    <>
      <Choice
        label="Renderer" value={s.renderer} onPick={(renderer) => setSettings({ renderer })}
        options={[{ id: '3d', name: '3D' }, { id: '2d', name: 'Classic 2D', hint: 'For computers without a graphics card. Shows the whole street and one kind of owl.' }]}
      />
      {deep ? (
        <>
          <Choice
            label="Camera" value={s.camera} onPick={(camera) => setSettings({ camera })}
            options={[{ id: 'behind', name: 'Behind you', hint: 'Over your shoulder. The mouse, the right stick or a thumb turns your head.' }, { id: 'above', name: 'Overhead', hint: 'The whole corner from above. The mouse points at things.' }]}
          />
          {s.camera === 'behind' ? (
            <>
              <Slider label="Look speed" value={(s.look - 0.3) / 1.7} onChange={(v) => setSettings({ look: 0.3 + v * 1.7 })} />
              <Toggle label="Upside-down look" hint="Push up to look down" on={s.lookFlip} onChange={(lookFlip) => setSettings({ lookFlip })} />
            </>
          ) : null}
          <Choice
            label="Camera distance" value={zoom ?? ('' as ZoomId)} onPick={(z) => setSettings({ zoom: ZOOMS[z] })}
            options={[{ id: 'close', name: 'Close' }, { id: 'medium', name: 'Medium' }, { id: 'wide', name: 'Wide' }]}
          />
          <label className="row">
            <span>
              Fine tune
              <small>Or use the mouse wheel during a round</small>
            </span>
            <input type="range" aria-label="Camera distance, fine" min={ZOOM_RANGE.min} max={ZOOM_RANGE.max} step={0.1} value={s.zoom} onChange={(e) => setSettings({ zoom: clampZoom(Number(e.target.value)) })} />
          </label>
        </>
      ) : null}
      {deep ? (
        <Choice
          label="Effects on screen" value={s.show} onPick={(show) => setSettings({ show })}
          options={[{ id: 'fewest', name: 'Fewest', hint: 'Short, thin smoke, no flashes, few loose bits. The easiest to follow.' }, { id: 'clear', name: 'Clear', hint: 'Big bangs that get out of the way' }, { id: 'full', name: 'Everything', hint: 'All the smoke, wherever it goes' }]}
        />
      ) : null}
      <Choice
        label="Detail" value={s.quality} onPick={(quality) => setSettings({ quality })}
        options={[{ id: 'low', name: 'Low', hint: 'Fewer particles, softer picture' }, { id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }]}
      />
      {deep ? (
        <>
          <Choice
            label="Shadows" value={s.shadows} onPick={(shadows) => setSettings({ shadows })}
            options={[{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }]}
          />
          <Toggle label="Neon glow" hint={s.quality === 'low' ? 'Needs medium detail or better' : undefined} on={s.bloom && s.quality !== 'low'} onChange={(bloom) => setSettings({ bloom })} />
        </>
      ) : null}
      {document.fullscreenEnabled ? <Button onClick={toggleFullscreen}>{document.fullscreenElement ? 'Leave full screen' : 'Full screen'}</Button> : null}
      <Slider label="Camera shake" value={s.shake} disabled={isCalm()} onChange={(shake) => setSettings({ shake })} />
      <Toggle label="Fewer flashes" hint="Softer muzzle flashes and explosions, and no flicker" on={s.gentle} onChange={(gentle) => setSettings({ gentle })} />
      <Toggle label="Reduced motion" hint="No shake, tumbling, flicker or confetti" on={isCalm()} onChange={(calm) => setSettings({ calm })} />
      <Toggle label="Highlights" hint="Three awards, played back before the results" on={s.highlights} onChange={(highlights) => setSettings({ highlights })} />
      <Toggle label="Show speed" hint="Frames a second, now and over the last round" on={s.speed} onChange={(speed) => setSettings({ speed })} />
    </>
  );
}

function ControlSettings() {
  const s = useApp((a) => a.settings);
  const [waiting, wait] = useState<Action | null>(null);
  useEffect(() => {
    if (!waiting) return;
    const take = (code: string, e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      // Escape backs out, unless Settings itself is what is being rebound.
      if (code !== 'Escape' || waiting === 'menu') setSettings({ keys: bind(s.keys, waiting, code) });
      wait(null);
    };
    const key = (e: KeyboardEvent) => take(e.code, e);
    const mouse = (e: MouseEvent) => take(`Mouse${e.button}`, e);
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', key, true);
    window.addEventListener('mousedown', mouse, true);
    window.addEventListener('contextmenu', stop, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('mousedown', mouse, true);
      setTimeout(() => window.removeEventListener('contextmenu', stop, true), 300);
    };
  }, [waiting]);
  return (
    <>
      <p>Click one, then press the key or mouse button you want.</p>
      <div className="binds">
        {ACTION_IDS.map((a) => (
          <button key={a} type="button" className="bind" aria-label={`${ACTIONS[a].name}: ${keyName(keysFor(a, s.keys)[0])}`} onClick={() => wait(a)}>
            <span>{ACTIONS[a].name}</span>
            <kbd>{waiting === a ? 'Press a key' : keyName(keysFor(a, s.keys)[0])}</kbd>
          </button>
        ))}
      </div>
      <Button onClick={() => setSettings({ keys: {} })}>Use the default keys</Button>
      <div className="binds-pad">
        <h3>With a controller</h3>
        <p>Plug it in and press something. Left stick walks, right stick aims.</p>
        <dl>
          {([['A', 'Jump, again to flap, hold to glide'], ['X', 'Dash. In the air: dodge or dive'], ['RT', 'Attack'], ['LT or Y', 'Throw'], ['B', 'Pick up or swap'], ['RB', 'Use item'], ['LB', 'Taunt'], ['Hold View', 'Scoreboard'], ['Menu', 'Settings']] as const).map(([k, what]) => (
            <div key={k}>
              <dt><kbd>{k}</kbd></dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Toggle label="Left-handed touch controls" hint="Steer with the right thumb" on={s.leftHanded} onChange={(leftHanded) => setSettings({ leftHanded })} />
    </>
  );
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else {
    // Chrome and Edge can hand Escape to the game while in full screen.
    const kb = (navigator as { keyboard?: { lock?(keys: string[]): Promise<void> } }).keyboard;
    void document.documentElement
      .requestFullscreen()
      .then(() => kb?.lock?.(['Escape']))
      .catch(() => {});
  }
}
