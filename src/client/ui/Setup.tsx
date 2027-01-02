import { type ReactNode, useEffect, useState } from 'react';
import { MAX_PLAYERS, ROUND_SECONDS } from '../../shared/constants.ts';
import type { ModeId, RoomView } from '../../shared/protocol.ts';
import { chooseMap, goodWith, MAP_IDS, MAPS, type MapChoice, type MapId, roomFor, streetOf } from '../../shared/sim/chaos/maps.ts';
import { HUMOR, HUMOR_IDS } from '../../shared/sim/chaos/humor.ts';
import { CHAOS, CHAOS_IDS, CHAOS_KEYS, CHAOS_RANGES, type ChaosSettings } from '../../shared/sim/chaos/settings.ts';
import { LIMITS_FFA, MINUTES_FFA } from '../../shared/sim/ffa/rules.ts';
import { PLAYTEST, SHELF_IDS, SHELVES, shelvesAt, TRIAL_IDS, TRIALS } from '../../shared/sim/ffa/trials.ts';
import { SUPPLY, SUPPLY_IDS } from '../../shared/sim/chaos/supply.ts';
import { RARITIES, RARITY, weapon, WEAPON_IDS, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { sfx } from '../audio.ts';
import { net } from '../net/connection.ts';
import { picture } from '../picture.ts';
import { TIPS } from '../tips.ts';
import { Button, Choice, Dialog, Icon } from './parts.tsx';

export type SetupTab = 'map' | 'items' | 'rules';
const TABS: ReadonlyArray<{ id: SetupTab; name: string }> = [{ id: 'map', name: 'Map' }, { id: 'items', name: 'Items' }, { id: 'rules', name: 'Rules' }];

/** Worst first, which is also the order they are in on a platform's lights. */
export const ITEMS: readonly WeaponId[] = WEAPON_IDS.filter((id) => weapon(id).weight > 0).toSorted((a, b) => RARITIES.indexOf(weapon(a).rarity) - RARITIES.indexOf(weapon(b).rarity));
export const clock = (s: number): string => (s < 60 ? `${s} sec` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`);
const online = (room: RoomView) => room.players.filter((p) => p.online).length;
/** The map the next round is on, as far as anybody can tell now. */
export const nextMap = (room: RoomView): MapId => (room.settings.mode === 'classic' ? 'corner' : chooseMap(room.settings.map, online(room), room.round));
/** What can turn up, out of what there is. */
export function itemsOn(room: RoomView): number {
  const { off, supply, mode } = room.settings;
  return mode === 'classic' || supply === 'bare' ? 0 : ITEMS.length - off.length;
}

/** Everything the host decides, in one place, with pictures. Everybody else can look, and see it change. */
export function Setup({ room, isHost, tab, onTab, onClose }: { room: RoomView; isHost: boolean; tab: SetupTab; onTab: (t: SetupTab) => void; onClose: () => void }) {
  const host = room.players.find((p) => p.id === room.hostId)?.name ?? 'The host';
  const mayhem = room.settings.mode !== 'classic';
  return (
    <Dialog
      title={isHost ? 'Set up the night' : 'Tonight'} wide onClose={onClose}
      head={
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => (sfx.page(), onTab(t.id))}>
              {t.name}
            </button>
          ))}
        </div>
      }
    >
      <div className={`setup setup-${tab}`} role="tabpanel">
        {tab === 'rules' ? <Rules room={room} isHost={isHost} /> : !mayhem ? <Classic isHost={isHost} /> : tab === 'map' ? <Maps room={room} isHost={isHost} /> : <Items room={room} isHost={isHost} />}
      </div>
      <footer className="setup-foot">
        <p>{isHost ? 'Everybody sees this change as you change it.' : `${host} decides. You can look.`}</p>
        <Button kind="main" onClick={onClose}>Done</Button>
      </footer>
    </Dialog>
  );
}

function Classic({ isHost }: { isHost: boolean }) {
  return (
    <div className="setup-none">
      <img src={picture('corner')} alt="" />
      <p>
        <strong>Classic is always on The Corner</strong>
        Bare wings, a taxi, and nothing to pick up. Maps and items are for Mayhem.
      </p>
      {isHost ? <Button onClick={() => (sfx.tap(), net.settings({ mode: 'mayhem' }))}>Play Mayhem instead</Button> : null}
    </div>
  );
}

/* ---------- where ---------- */

const SIZES: ReadonlyArray<readonly [upTo: number, name: string]> = [[300, 'Tiny'], [800, 'Medium'], [1200, 'Big'], [Infinity, 'Huge']];
const sizeOf = (id: MapId) => SIZES.find(([n]) => MAPS[id].w * MAPS[id].d < n)![1];
const CROWDS = { few: '2 or 3', some: '4 or 5', many: '6 to 8' } as const;
/** "2 to 5 players", from which of the three lists it is on. */
function crowd(id: MapId): string {
  const { best } = MAPS[id];
  if (best) return `Best with ${best} players, room for ${MAX_PLAYERS}`;
  const on = goodWith(id);
  if (on.length === 3 || !on.length) return 'Any number of players';
  return `Best with ${on.length === 2 ? (on[0] === 'few' ? '2 to 5' : '4 to 8') : CROWDS[on[0] ?? 'some']} players`;
}

function Maps({ room, isHost }: { room: RoomView; isHost: boolean }) {
  const chosen = room.settings.map;
  // What the big picture is of. Guests can go through them all without changing anything.
  const [at, setAt] = useState<MapChoice>(chosen);
  const [over, setOver] = useState<MapChoice | null>(null);
  useEffect(() => setAt(chosen), [chosen]);
  const seen = over ?? at;
  const pick = (map: MapChoice) => {
    sfx.pick();
    setAt(map);
    if (isHost) net.settings({ map });
  };
  const card = (id: MapChoice, name: string, inside: ReactNode) => (
    <button
      key={id} type="button" role="radio" aria-label={name} aria-checked={chosen === id} className={`map-card${at === id && !isHost ? ' looking' : ''}`}
      onClick={() => pick(id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(id)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(null)}
    >
      <span className="map-pic">
        {inside}
        {chosen === id ? <i><Icon name="check" size={18} /></i> : null}
      </span>
      <strong>{name}</strong>
    </button>
  );
  return (
    <>
      <article className="map-hero" aria-live="polite">
        <div className="map-big">
          {seen === 'auto' ? <Four /> : <img key={seen} src={picture(seen)} alt={`${MAPS[seen].name}, during a round`} />}
          <h3>{seen === 'auto' ? 'Auto' : MAPS[seen].name}</h3>
        </div>
        {seen === 'auto' ? (
          <>
            <p className="map-blurb">A different map every round, to suit how many of you there are.</p>
            <p className="map-facts"><span>{`Next: ${MAPS[chooseMap('auto', online(room), room.round)].name}`}</span></p>
          </>
        ) : (
          <>
            <p className="map-blurb">{MAPS[seen].blurb}.</p>
            <p className="map-facts">
              <span>{sizeOf(seen)}</span>
              <span>{crowd(seen)}</span>
              <span>{`${streetOf(seen, room.settings.mode === 'ffa' && shelvesAt(seen, room.settings.shelves).spare).pads.length} item platforms`}</span>
            </p>
            <ul className="map-tips">
              {TIPS[seen].slice(0, 3).map((t) => <li key={t}>{t}</li>)}
            </ul>
          </>
        )}
      </article>
      <div className="map-grid" role="radiogroup" aria-label="Map">
        {card('auto', 'Auto', <Four />)}
        {MAP_IDS.map((id) => card(id, MAPS[id].name, <img src={picture(id)} alt="" loading="lazy" />))}
      </div>
    </>
  );
}
const Four = () => <span className="four">{(['yard', 'casino', 'forest', 'corner'] as const).map((id) => <img key={id} src={picture(id)} alt="" />)}</span>;

/* ---------- with what ---------- */

function Items({ room, isHost }: { room: RoomView; isHost: boolean }) {
  const { off, supply, chaos, tweaks } = room.settings;
  const bare = supply === 'bare';
  const tame = (tweaks.weirdness ?? CHAOS[chaos].settings.weirdness) <= 0;
  const set = (next: readonly WeaponId[]) => {
    sfx.toggle(next.length < off.length);
    // Switching something on is a way of saying that there should be something.
    net.settings({ off: [...next], ...(bare && next.length < off.length ? { supply: 'balanced' as const } : {}) });
  };
  const n = bare ? 0 : ITEMS.length - off.length;
  return (
    <>
      <div className="items-bar">
        <p>
          <strong>{`${n} of ${ITEMS.length} on`}</strong>
          <span>{bare ? 'Bare Knuckle: the platforms stay empty, whatever is on here.' : !n ? 'The platforms stay empty. There are always chairs.' : 'What is off never turns up, from anywhere.'}</span>
        </p>
        {isHost ? (
          <>
            <button type="button" className="pill" disabled={!off.length && !bare} onClick={() => (sfx.toggle(true), net.settings({ off: [], ...(bare ? { supply: 'balanced' as const } : {}) }))}>All on</button>
            <button type="button" className="pill" disabled={off.length === ITEMS.length} onClick={() => set(ITEMS)}>All off</button>
          </>
        ) : null}
      </div>
      <div className={`items-grid${bare ? ' bare' : ''}`}>
        {ITEMS.map((id) => {
          const w = weapon(id);
          const on = !off.includes(id);
          return (
            <button
              key={id} type="button" role="switch" aria-checked={on} aria-label={w.name} disabled={!isHost} className="item-card" style={{ '--c': RARITY[w.rarity].color }}
              onClick={() => set(on ? [...off, id] : off.filter((o) => o !== id))}
            >
              <span className="item-pic"><img src={picture(`item-${id}`)} alt="" /></span>
              <span className="item-words">
                <strong>{w.name}</strong>
                <em>{RARITY[w.rarity].name}</em>
                <small>{on && tame && w.category !== 'standard' ? `Too silly for ${CHAOS[chaos].name}` : w.hint}</small>
              </span>
              <span className="switch" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="setup-choice">
        <Choice
          label="How often platforms fill up" value={supply} disabled={!isHost} onPick={(id) => net.settings({ supply: id })}
          options={SUPPLY_IDS.map((id) => ({ id, name: SUPPLY[id].name, hint: SUPPLY[id].blurb }))}
        />
        <p>{SUPPLY[supply].blurb}</p>
      </div>
    </>
  );
}

/* ---------- how ---------- */

const MODES: ReadonlyArray<{ id: ModeId; name: string; hint: string }> = [
  { id: 'ffa', name: 'Free-for-all', hint: 'Everybody for themselves. Most eliminations wins' },
  { id: 'mayhem', name: 'Mayhem', hint: 'Items, knock-outs and a street full of loot' },
  { id: 'classic', name: 'Classic', hint: 'Just loot, dashing and the taxi' },
];

function Rules({ room, isHost }: { room: RoomView; isHost: boolean }) {
  const s = room.settings;
  const mayhem = s.mode !== 'classic';
  const ffa = s.mode === 'ffa';
  return (
    <>
      <div className="modes" role="radiogroup" aria-label="Game">
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-label={m.name} aria-checked={s.mode === m.id} disabled={!isHost} onClick={() => (sfx.tap(), net.settings({ mode: m.id }))}>
            <strong>{m.name}</strong>
            <span>{m.hint}</span>
          </button>
        ))}
      </div>
      {ffa ? (
        <>
          <div className="setup-choice">
            <Choice label="First to" value={s.limit} disabled={!isHost} onPick={(limit) => net.settings({ limit })} options={LIMITS_FFA.map((id) => ({ id, name: String(id) }))} />
            <p>One point for an elimination, however it was arranged. One off for doing it to yourself.</p>
          </div>
          <div className="setup-choice">
            <Choice label="At most" value={s.match} disabled={!isHost} onPick={(match) => net.settings({ match })} options={MINUTES_FFA.map((id) => ({ id, name: clock(id) }))} />
            <p>Whoever has the most by then. If that is two people, they settle it.</p>
          </div>
          <div className="setup-choice">
            <Choice label="Hits" value={s.hits} disabled={!isHost} onPick={(hits) => net.settings({ hits })} options={[{ id: 1, name: 'Normal' }, { id: 1.25, name: 'Harder' }, { id: 1.5, name: 'Hardest' }]} />
            <p>{s.hits === 1 ? 'Everybody has 300 health, and it takes some getting through.' : s.hits === 1.25 ? 'A quarter harder. About the same as having 240 health.' : 'Half as hard again. About the same as having 200 health.'}</p>
          </div>
          <div className="setup-choice">
            <Choice label="On trial" value={s.trial} disabled={!isHost} onPick={(trial) => net.settings({ trial })} options={TRIAL_IDS.map((id) => ({ id, name: TRIALS[id].name, hint: TRIALS[id].blurb }))} />
            <p>{TRIALS[s.trial].blurb}</p>
            {isHost ? <button type="button" className="pill" onClick={() => (sfx.toggle(true), net.settings({ ...PLAYTEST, off: [...PLAYTEST.off] }))}>Set up the Dead Letter playtest</button> : null}
          </div>
          {s.map !== 'auto' && roomFor(s.map) ? (
            <div className="setup-choice">
              <Choice label="Platforms on trial" value={s.shelves} disabled={!isHost} onPick={(shelves) => net.settings({ shelves })} options={SHELF_IDS.map((id) => ({ id, name: SHELVES[id].name, hint: SHELVES[id].blurb }))} />
              <p>{SHELVES[s.shelves].blurb}{s.supply === 'balanced' || !SHELVES[s.shelves].quick ? '' : ' How fast they fill only counts with Balanced, under Items.'}</p>
            </div>
          ) : null}
        </>
      ) : (
      <div className="setup-choice">
        <Choice label="Round length" value={s.roundSeconds} disabled={!isHost} onPick={(roundSeconds) => net.settings({ roundSeconds })} options={ROUND_SECONDS.map((id) => ({ id, name: clock(id) }))} />
        <p>Hold the most Hoot Loot when time runs out.</p>
      </div>
      )}
      {mayhem ? (
        <>
          <div className="setup-choice">
            <Choice label="Chaos" value={s.chaos} disabled={!isHost} onPick={(chaos) => net.settings({ chaos })} options={CHAOS_IDS.map((id) => ({ id, name: CHAOS[id].name, hint: CHAOS[id].blurb }))} />
            <p>{CHAOS[s.chaos].blurb}</p>
          </div>
          <div className="setup-choice">
            <Choice label="Humor" value={s.humor} disabled={!isHost} onPick={(humor) => net.settings({ humor })} options={HUMOR_IDS.map((id) => ({ id, name: HUMOR[id].name, hint: HUMOR[id].blurb }))} />
            <p>{HUMOR[s.humor].blurb}</p>
          </div>
          <button type="button" role="switch" aria-checked={s.flap} aria-label="Panic Flap" className="flap-row" disabled={!isHost} onClick={() => (sfx.toggle(!s.flap), net.settings({ flap: !s.flap }))}>
            <span>
              <strong>Panic Flap</strong>
              <small>Press jump again in the air. Once, and it is not dignified.</small>
            </span>
            <span className="switch" aria-hidden="true" />
          </button>
          <Tune room={room} isHost={isHost} />
        </>
      ) : null}
    </>
  );
}

function Tune({ room, isHost }: { room: RoomView; isHost: boolean }) {
  const { chaos, tweaks } = room.settings;
  const base = CHAOS[chaos].settings;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<ChaosSettings>>(tweaks);
  // Another preset, or somebody else's screen: what the room says is right.
  useEffect(() => setDraft(tweaks), [JSON.stringify(tweaks), chaos]);
  const save = (next: Partial<ChaosSettings>) => {
    setDraft(next);
    net.settings({ tweaks: next });
  };
  const n = Object.keys(tweaks).length;
  return (
    <div className="tune">
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {n ? `Fine-tuned (${n} changed)` : isHost ? 'Fine-tune the chaos' : 'See the exact settings'}
      </button>
      {open ? (
        <div className="tune-rows">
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
                    const to = Number(e.target.value);
                    const { [k]: _old, ...rest } = draft;
                    save(Math.abs(to - base[k]) < r.step / 2 ? rest : { ...rest, [k]: to });
                  }}
                />
              </label>
            );
          })}
          {isHost && n ? <button type="button" className="pill" onClick={() => save({})}>Reset to {CHAOS[chaos].name}</button> : null}
        </div>
      ) : null}
    </div>
  );
}
