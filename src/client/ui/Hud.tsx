import { TICK_HZ } from '../../shared/constants.ts';
import { useEffect, useRef, useState } from 'react';
import { colorHex } from '../../shared/looks.ts';
import type { RoomView } from '../../shared/protocol.ts';
import type { KillEvent, RoundEvent } from '../../shared/sim/round.ts';
import { phrase } from '../../shared/sim/chaos/words.ts';
import { AURUM, RARITY, weapon, WEAPONS, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { LAST_CALL_SECONDS } from '../../shared/sim/lastSlice.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { MAPS } from '../../shared/sim/chaos/maps.ts';
import { SNACKS } from '../../shared/sim/chaos/food.ts';
import { HEALTH, MAYHEM_RULES } from '../../shared/sim/chaos/settings.ts';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { TAKE } from '../../shared/sim/chaos/reach.ts';
import { POST } from '../../shared/sim/chaos/post.ts';
import { BIG, FLOAT } from '../../shared/sim/chaos/tricks.ts';
import { FEATHER, PRIZE_STATE } from '../../shared/sim/prize.ts';
import { playRing, sfx, unlock } from '../audio.ts';
import { gaze, turnBy } from '../gaze.ts';
import { type Action, clearInput, hold, prompt, queueDash, setTouchAttack, setTouchJump, stick } from '../input.ts';
import type { Offer, OwlView } from '../net/game.ts';
import type { OutCard } from '../reel.ts';
import { game } from '../net/connection.ts';
import { showAim, showView } from '../shows.ts';
import { app, useApp } from '../store.ts';
import { tip } from '../tips.ts';
import { outFor } from '../../shared/sim/ffa/rules.ts';
import { Gunner, ZeroHour } from './Fame.tsx';
import { FullBoard, MatchBar } from './Ffa.tsx';
import { me, useFrame } from './frame.ts';
import { Minimap } from './Minimap.tsx';
import { Cap, Coin, Gear, Owl } from './parts.tsx';

const STICK_RADIUS = 52;

export function Hud({ room, tv, board }: { room: RoomView; tv: boolean; board: boolean }) {
  const { banner, feed } = useNews(room);
  // Everything with weapons in it. What is counted, and how, is the only difference between them here.
  const mayhem = room.settings.mode !== 'classic';
  const ffa = room.settings.mode === 'ffa';
  const out = useApp((s) => s.out);
  return (
    <main className={`hud${tv ? ' hud-tv' : ''}${out ? ` hud-out out-${out.scene}` : ''}`}>
      {mayhem && !tv && !out && room.phase === 'playing' ? <Gunner /> : null}
      {tv ? null : <Touch mayhem={mayhem} />}
      <div className="middle">
        {ffa ? <MatchBar room={room} tv={tv} tell={hudBanner} /> : <Clock room={room} />}
        {tv || ffa || room.phase !== 'playing' ? null : <Aim room={room} />}
      </div>
      {tv || ffa ? null : <Purse room={room} />}
      {ffa && !tv ? null : <Scores room={room} tv={tv} />}
      {/* The Corner fits on one screen, more or less. The Strip does not. */}
      {!tv && !ffa && room.map !== 'corner' && room.phase === 'playing' ? <Minimap room={room} /> : null}
      {mayhem ? <Feed room={room} feed={feed} /> : null}
      {mayhem && !tv && !out ? <Alarm /> : null}
      {mayhem && room.phase === 'playing' ? <ZeroHour room={room} /> : null}
      {mayhem && !tv ? <Kit room={room} out={out !== null} /> : null}
      {out && !tv ? <Out room={room} card={out} /> : null}
      {board && room.phase === 'playing' ? ffa ? <FullBoard room={room} /> : <Board room={room} /> : null}
      {room.phase === 'countdown' ? <Countdown room={room} tv={tv} mayhem={mayhem} /> : null}
      {banner && room.phase === 'playing' ? (
        <p key={banner.id} className={`banner ${banner.tone}`} role="status">
          {banner.text}
        </p>
      ) : null}
    </main>
  );
}

/* ---------- announcements ---------- */

interface FeedItem {
  id: number;
  e: KillEvent;
}
type Tone = 'plain' | 'odd' | 'news' | 'gem' | 'legend' | 'siren';
let announce: (text: string, tone?: Tone) => void = () => {};
let report: (e: KillEvent) => void = () => {};
export const hudBanner = (text: string, tone: Tone = 'plain') => announce(text, tone);
export const hudKill = (e: KillEvent) => report(e);
let took: (p: number, v: number) => void = () => {};
export const hudCapture = (p: number, v: number) => took(p, v);
/** How many of each you have ever picked up on this screen. After two you know. */
const met = new Map<WeaponId, number>();
const LESSONS = 2;
let found: (id: WeaponId) => void = () => {};
/** Somebody has hit you, and you would like to know from where. */
let struck: (e: Extract<RoundEvent, { k: 'hit' }>) => void = () => {};
export const hudStruck = (e: Extract<RoundEvent, { k: 'hit' }>) => struck(e);
let fed: (n: number) => void = () => {};
export const hudFed = (n: number) => fed(n);
export const hudTake = (id: WeaponId) => found(id);
const VERB: Record<string, string> = { swing: 'swing', lob: 'throw', tether: 'tie', blare: 'sing', ride: 'get in', roll: 'send it', sign: 'put it on you', free: 'let it out', shoot: 'fire', charge: 'hold to charge', draw: 'hold to draw', slam: 'slam', punt: 'launch', piston: 'punch', balloons: 'tie on', eyes: 'stick on' };

/** And what the other button does. */
const OTHERWISE = { waddle: 'set down', throw: 'throw', pump: 'climb, hold for water', shelter: 'hold up', self: 'go up', cling: 'hold on', shove: 'send it', sit: 'sit down', address: 'on somebody else', sic: 'at somebody', scope: 'aim', suck: 'hold to grab' } as const;

function useNews(room: RoomView) {
  const [banner, setBanner] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  useEffect(() => {
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    let busyUntil = 0;
    let sirenUntil = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    announce = (text, tone = 'plain') => {
      // One headline at a time. News that has to wait is not news.
      if (performance.now() < sirenUntil && tone !== 'siren') return;
      if (performance.now() < busyUntil && tone === 'news') return;
      busyUntil = performance.now() + 1500;
      if (tone === 'siren') sirenUntil = performance.now() + 2200;
      setBanner({ id: ++n, text, tone });
      clearTimeout(timer);
      timer = setTimeout(() => setBanner(null), tone === 'siren' ? 2700 : 2100);
    };
    took = (p, v) => announce(p === game.slot ? `Yours. Plus ${v}` : `${nameOf(room, p)} took the ${v >= FEATHER ? 'feather' : 'diamond'}`, 'gem');
    report = (e) => {
      // You got somebody. You should hear about it.
      if (e.by === game.slot && e.p !== game.slot) sfx.ready();
      const id = ++n;
      setFeed((f) => [...f.slice(1 - FEED), { id, e }]);
      const t = setTimeout(() => {
        timers.delete(t);
        setFeed((f) => f.filter((x) => x.id !== id));
      }, 6500);
      timers.add(t);
    };
    return () => {
      clearTimeout(timer);
      timers.forEach(clearTimeout);
      announce = () => {};
      took = () => {};
      report = () => {};
    };
  }, [room.round]);
  return { banner, feed };
}

const nameOf = (room: RoomView, slot: number) => room.players.find((p) => p.slot === slot)?.name ?? 'Somebody';
const colorOf = (room: RoomView, slot: number) => colorHex(room.players.find((p) => p.slot === slot)?.look.color ?? 'slate');
export function fill(line: string, room: RoomView, e: { p: number; by: number; what: string }): string {
  const text = line.replaceAll('{v}', nameOf(room, e.p)).replaceAll('{k}', nameOf(room, e.by)).replaceAll('{w}', phrase(e.what));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** As many as there is room to read. */
const FEED = 5;
/** Somebody small, over an edge. */
const Fell = () => (
  <svg viewBox="0 0 30 26" width="27" height="24" aria-hidden="true">
    <path d="M1 5h11v20H1z" fill="#8b95c4" />
    <path d="M21 4v13m-5.5-5l5.5 6 5.5-6" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 24h9" stroke="#8b95c4" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
/** What did it, as a picture if there is one, and otherwise in as few words as it can be said. */
function How({ what }: { what: string }) {
  // On the road it goes by another name.
  what = { basket: 'trolley', swivel: 'chair', honker: 'goose' }[what] ?? what;
  if (what in WEAPONS && what !== 'wing') return <Gear id={what as WeaponId} size={30} />;
  return <span className="feed-how">{what === 'wing' ? 'slap' : phrase(what).replace(/^(a|an|the|some) /, '')}</span>;
}
/** Who, with what, whom. That is all of it, and it is the only place it is said. */
function Feed({ room, feed }: { room: RoomView; feed: FeedItem[] }) {
  const name = (slot: number) => <strong style={{ '--c': colorOf(room, slot) }}>{nameOf(room, slot)}</strong>;
  return (
    <ol className="feed" aria-live="polite">
      {feed.map(({ id, e }) => {
        const off = e.what === 'edge' || e.what === 'pit';
        return (
          <li key={id} className={e.p === game.slot ? 'lost' : e.by === game.slot ? 'won' : ''}>
            {e.by >= 0 && e.by !== e.p ? name(e.by) : null}
            {off ? <>{e.via ? <How what={e.via} /> : null}<Fell /></> : <How what={e.what} />}
            {name(e.p)}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- your owl ---------- */


/** One notch round the rim for every use left. */
function Pips({ n, of }: { n: number; of: number }) {
  if (n <= 0 || of < 2 || of > 12) return null;
  const at = (i: number, r: number) => `${(50 + Math.sin(i) * r).toFixed(1)} ${(50 - Math.cos(i) * r).toFixed(1)}`;
  const span = Math.min(0.42, 4.6 / of);
  return (
    <svg className="pips" viewBox="0 0 100 100" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => {
        const a = (i - (of - 1) / 2) * span;
        return <path key={i} d={`M${at(a - span * 0.36, 45)}A45 45 0 0 1 ${at(a + span * 0.36, 45)}`} fill="none" stroke={i < n ? '#ffc857' : '#33427c'} strokeWidth="6" strokeLinecap="round" />;
      })}
    </svg>
  );
}
/** Two feathers and a sense of purpose. */
const Fist = () => (
  <svg viewBox="0 0 60 60" width="62" height="62" aria-hidden="true">
    <path d="M12 44C10 26 20 12 40 9c4 0 6 3 4 6l-6 5c6-1 11 0 12 3 1 4-3 6-8 7 5 0 7 3 6 6-2 5-9 5-14 5-6 0-10 3-13 7z" fill="#dbe1f7" stroke="#131c38" strokeWidth="4" strokeLinejoin="round" />
  </svg>
);
const Dash = () => (
  <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
    <path d="M8 9l11 11L8 31M20 9l11 11-11 11" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Things that wear off, how long they last, and what to call them. The server says when they start; the rest is a stopwatch. */
const SPELLS = [
  { id: 'safe', name: 'Protected', lasts: MAYHEM_RULES.spawnShield, on: (o: OwlView) => o.safe },
  { id: 'big', name: 'Enormous', lasts: BIG.seconds, on: (o: OwlView) => !!o.big },
  { id: 'labelled', name: 'Return to sender', lasts: POST.worn, on: (o: OwlView) => !!o.labelled },
  { id: 'tagged', name: 'Labelled', lasts: POST.stuck, on: (o: OwlView) => !!o.tagged },
  { id: 'unseen', name: 'Unseen', lasts: LEGENDS.veil.lasts, on: (o: OwlView) => !!o.unseen },
  { id: 'floating', name: 'Going up', lasts: FLOAT.owl, on: (o: OwlView) => !!o.floating },
] as const;

function Kit({ room, out }: { room: RoomView; out: boolean }) {
  const vitals = useRef<HTMLDivElement | null>(null);
  const lastHp = useRef(HEALTH);
  const hp = useRef<HTMLSpanElement | null>(null);
  const guard = useRef<HTMLDivElement | null>(null);
  const lastGuard = useRef(0);
  const dash = useRef<HTMLDivElement | null>(null);
  const hands = useRef<HTMLDivElement | null>(null);
  const pocket = useRef<HTMLDivElement | null>(null);
  const spells = useRef(new Map<string, number>());
  const bars = useRef<HTMLUListElement | null>(null);
  const [kit, setKit] = useState<{ weapon: WeaponId | null; charges: number; reloading: boolean; item: WeaponId | null; itemCharges: number }>({ weapon: null, charges: 0, reloading: false, item: null, itemCharges: 0 });
  const [gain, setGain] = useState<{ id: number; n: number } | null>(null);
  const [got, setGot] = useState<{ n: number; id: WeaponId; first: boolean } | null>(null);
  const [load, setLoad] = useState<string | null>(null);
  const [inIt, setInIt] = useState(false);
  const [active, setActive] = useState('');
  const used = useRef({ n: 0, at: -1e9, lasts: 1 });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let healed: ReturnType<typeof setTimeout>;
    let count = 0;
    found = (id) => {
      const n = (met.get(id) ?? 0) + 1;
      met.set(id, n);
      clearTimeout(timer);
      setGot({ n: ++count, id, first: n <= LESSONS });
      timer = setTimeout(() => setGot(null), n <= LESSONS ? 3800 : 1900);
    };
    fed = (n) => {
      clearTimeout(healed);
      setGain({ id: ++count, n });
      healed = setTimeout(() => setGain(null), 1100);
    };
    return () => {
      clearTimeout(timer);
      clearTimeout(healed);
      found = fed = () => {};
    };
  }, []);
  useApp((s) => s.settings.keys);
  const pad = useApp((s) => s.pad);
  useFrame(() => {
    const o = me();
    if (!o || o.hp === null) return;
    const v = vitals.current;
    if (v && o.hp !== lastHp.current) {
      v.style.setProperty('--hpn', (o.hp / HEALTH).toFixed(3));
      v.classList.toggle('low', o.hp > 0 && o.hp <= HEALTH * 0.3);
      const worse = o.hp < lastHp.current;
      // Restart it, even in the middle of the last one.
      v.classList.remove('hit', 'fed');
      void v.offsetWidth;
      v.classList.add(worse ? 'hit' : 'fed');
      lastHp.current = o.hp;
    }
    v?.classList.toggle('asleep', o.dead > 0);
    const round = Math.ceil(o.guard ?? 0);
    if (guard.current && round !== lastGuard.current) {
      const g = guard.current;
      g.style.setProperty('--gn', (round / LEGENDS.aegis.most).toFixed(3));
      g.lastElementChild!.textContent = String(round);
      g.classList.remove('soak');
      void g.offsetWidth;
      if (round < lastGuard.current) g.classList.add('soak');
      g.classList.toggle('on', round > 0);
      lastGuard.current = round;
    }
    if (hp.current && hp.current.textContent !== String(o.hp)) hp.current.textContent = String(o.hp);
    const wait = (el: HTMLElement | null, k: number) => {
      el?.style.setProperty('--cool', k.toFixed(3));
      el?.classList.toggle('ready', k === 0);
    };
    wait(dash.current, Math.max(0, Math.min(1, o.cool)));
    const reloading = (o.reloadTicks ?? 0) / (AURUM.reload * TICK_HZ);
    wait(hands.current, o.dead > 0 ? 0 : reloading || game.recovery);
    const now = performance.now();
    if (o.itemCharges < used.current.n && o.item) used.current = { n: o.itemCharges, at: now, lasts: weapon(o.item).cooldown * 1000 };
    used.current.n = o.itemCharges;
    wait(pocket.current, Math.max(0, 1 - (now - used.current.at) / used.current.lasts));
    const on: string[] = [];
    for (const q of SPELLS) {
      if (o.dead > 0 || !q.on(o)) spells.current.delete(q.id);
      else {
        if (!spells.current.has(q.id)) spells.current.set(q.id, now);
        on.push(q.id);
        const left = Math.max(0, 1 - (now - spells.current.get(q.id)!) / 1000 / q.lasts);
        bars.current?.querySelector<HTMLElement>(`[data-spell=${q.id}]`)?.style.setProperty('--left', left.toFixed(3));
      }
    }
    if (on.join() !== active) setActive(on.join());
    const over = o.carry !== undefined && o.carry >= 0 ? (game.things.kindOf(o.carry) ?? null) : null;
    if (over !== load) setLoad(over);
    if (!!o.seated !== inIt) setInIt(!!o.seated);
    if (o.weapon !== kit.weapon || o.charges !== kit.charges || !!o.reloadTicks !== kit.reloading || o.item !== kit.item || o.itemCharges !== kit.itemCharges) setKit({ weapon: o.weapon, charges: o.charges, reloading: !!o.reloadTicks, item: o.item, itemCharges: o.itemCharges });
  });
  const hand: WeaponId = kit.weapon ?? 'wing';
  const w = weapon(hand);
  const rifle = room.settings.mode === 'ffa' && hand === 'aurum';
  const endless = room.settings.mode === 'ffa' && hand !== 'wing' && !rifle;
  const you = useApp((s) => s.you);
  const loose = useApp((s) => s.loose);
  const look = room.players.find((p) => p.id === you)?.look ?? { color: 'slate', hat: 'none', bird: 'mochi' };
  if (room.phase !== 'playing') return null;
  const news = got && weapon(got.id);
  return (
    <>
      {news && !out ? (
        <div key={got.n} className={`got${got.first ? ' got-new' : ''}`} style={{ '--c': RARITY[news.rarity].color }} role="status">
          <span className="got-gear"><Gear id={got.id} size={got.first ? 92 : 70} /></span>
          <p>
            <small>{RARITY[news.rarity].name}</small>
            <strong>{news.name}</strong>
            <span>{got.first ? news.hint : news.slot === 'item' ? <><kbd>{prompt('item', pad)}</kbd> use it</> : <><kbd>{prompt('attack', pad)}</kbd> {VERB[got.id] ?? VERB[news.primary] ?? 'use'}</>}</span>
          </p>
        </div>
      ) : null}
      {loose && !out ? <p className="look-hint">Click to look around</p> : null}
      {out ? null : <Reach pad={pad} />}
      <div className="kit">
        <div ref={vitals} className="vitals" style={{ '--c': colorHex(look.color) }}>
          <div className="mugshot">
            <Cap color={colorHex(look.color)} />
            {/* Three pictures, one of them showing. Cheaper than a fourth wall. */}
            <span className="mug fine"><Owl look={look} size={104} face /></span>
            <span className="mug hurt"><Owl look={look} size={104} face mood="ouch" /></span>
            <span className="mug worried"><Owl look={look} size={104} face mood="scared" /></span>
          </div>
          <div className="health">
            <ul ref={bars} className="spells">
              {SPELLS.filter((q) => active.split(',').includes(q.id)).map((q) => (
                <li key={q.id} data-spell={q.id}>
                  <span>{q.name}</span>
                  <i />
                </li>
              ))}
            </ul>
            <div ref={guard} className="guard" role="img" aria-label="Shield">
              <i />
              <span>0</span>
            </div>
            <div className="hp" role="img" aria-label="Health">
              <i className="hp-lost" />
              <i className="hp-left" />
              <i className="hp-marks" />
              <span ref={hp}>{HEALTH}</span>
            </div>
            {gain ? <strong key={gain.id} className="gain">{`+${gain.n}`}</strong> : null}
          </div>
        </div>
        <div className="arms">
          <div className="arms-name">
            <strong style={load || hand === 'wing' ? undefined : { color: RARITY[w.rarity].color }}>{load ? phrase(load).replace(/^(a|an|the) /, '').replace(/^./, (c) => c.toUpperCase()) : hand === 'wing' ? 'Bare wing' : w.name}</strong>
            <span>
              {rifle && kit.reloading && !load ? <span role="status">Reloading…</span> : <><kbd>{prompt('attack', pad)}</kbd> {load ? 'throw' : (VERB[hand] ?? VERB[w.primary] ?? 'use')}</>}
              {rifle && !kit.reloading && !load ? <> <kbd>{prompt('reload', pad)}</kbd> reload</> : null}
              {load || hand === 'wing' ? (
                <>
                  {' '}
                  <kbd>{prompt('interact', pad)}</kbd> {load ? 'put down' : 'grab something'}
                </>
              ) : null}
              {inIt ? (
                <>
                  {' '}
                  <kbd>{prompt('jump', pad)}</kbd> get out <kbd>{prompt('dash', pad)}</kbd> push off
                </>
              ) : null}
              {w.secondary && !load && !inIt ? (
                <>
                  {' '}
                  <kbd>{prompt('alt', pad)}</kbd> {OTHERWISE[w.secondary]}
                </>
              ) : null}
            </span>
          </div>
          {kit.item ? (
            <div ref={pocket} key={kit.item} className="disc disc-odd disc-in">
              <i className="sweep" />
              <Gear id={kit.item} size={54} />
              <kbd>{prompt('item', pad)}</kbd>
              {kit.itemCharges > 1 ? <em>{kit.itemCharges}</em> : null}
            </div>
          ) : null}
          <div ref={dash} className="disc disc-dash">
            <Dash />
            <kbd>{prompt('dash', pad)}</kbd>
          </div>
          {/* A new one for every weapon, so that it lands every time. */}
          <div ref={hands} key={hand} className="disc disc-hand disc-in" style={hand === 'wing' ? undefined : { '--c': RARITY[w.rarity].color }}>
            <i className="sweep" />
            {!endless && <Pips n={hand === 'wing' ? 0 : kit.charges} of={w.charges ?? kit.charges} />}
            {hand === 'wing' ? <Fist /> : <Gear id={hand} size={94} charges={kit.charges} />}
            {endless ? <em aria-label="Unlimited uses">∞</em> : rifle || (hand !== 'wing' && kit.charges > 0 && (w.charges ?? 0) > 1) ? <em>{kit.charges}</em> : null}
          </div>
        </div>
      </div>
    </>
  );
}

/** What is in it, in the words for that kind of thing. */
const uses = (id: WeaponId, n: number): string => {
  const w = weapon(id);
  if (w.slot === 'item') return n === 1 ? 'last use' : `${n} uses`;
  if (id === 'aurum') return `${n}/${AURUM.magazine} · unlimited reserve`;
  return 'Unlimited uses';
};
/**
 * What E is about to do, over whatever the server is about to be asked. Named by the same rule that decides it, so there is no
 * such thing as pressing E next to a Sunlance and getting a chair.
 */
function Reach({ pad }: { pad: boolean }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const bar = useRef<HTMLElement | null>(null);
  useFrame(() => {
    const o = game.offer();
    if (o?.left != null) bar.current?.style.setProperty('--left', Math.max(0, Math.min(1, o.left / TAKE.lasts)).toFixed(3));
    if (o?.thing === offer?.thing && o?.uses === offer?.uses && o?.instead === offer?.instead) return;
    setOffer(o);
  });
  if (!offer) return null;
  const w = weapon(offer.id);
  return (
    <p className="reach" data-testid="reach" data-weapon={offer.id} data-uses={w.slot === 'weapon' && offer.id !== 'aurum' ? 'unlimited' : offer.uses} style={{ '--c': RARITY[w.rarity].color }}>
      <kbd>{prompt('interact', pad)}</kbd>
      <span>
        {offer.instead ? <>swap {weapon(offer.instead).name} for</> : 'take'} <strong>{offer.giant ? `Giant ${w.name}` : w.name}</strong>
      </span>
      <em>{uses(offer.id, offer.uses)}</em>
      {offer.left === null ? null : <i ref={bar} />}
    </p>
  );
}

/** World to screen, for anything drawn round the middle of it. */
const heading = (dx: number, dy: number) => Math.atan2((dx + dy) / 2, dx - dy);

/** Red where you were hit from, a red edge when there is not much of you left, and the way to the nearest pizza. */
function Alarm() {
  const [hits, setHits] = useState<Array<{ id: number; a: number; big: boolean }>>([]);
  const edge = useRef<HTMLDivElement | null>(null);
  const way = useRef<HTMLDivElement | null>(null);
  const far = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    let n = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    struck = (e) => {
      const { owls } = game.view();
      const [o, by] = [owls.find((q) => q.slot === e.p), owls.find((q) => q.slot === e.by && e.by !== e.p)];
      // From whoever did it. If that is nobody, from the other way to the one you are going.
      const a = o && by ? heading(by.x - o.x, by.y - o.y) : heading(-Math.cos(e.a / 100), -Math.sin(e.a / 100));
      const id = ++n;
      setHits((h) => [...h.slice(-3), { id, a, big: e.d >= 40 }]);
      const t = setTimeout(() => (timers.delete(t), setHits((h) => h.filter((x) => x.id !== id))), 900);
      timers.add(t);
    };
    return () => {
      timers.forEach(clearTimeout);
      struck = () => {};
    };
  }, []);
  useFrame(() => {
    const o = me();
    const ill = o && o.hp !== null && o.dead <= 0 ? 1 - o.hp / HEALTH : 0;
    edge.current?.style.setProperty('--ill', Math.max(0, (ill - 0.62) / 0.38).toFixed(2));
    const el = way.current;
    if (!el || !o) return;
    const near = ill < 0.4 ? undefined : (game.view().food ?? []).filter((s) => s.wait <= 0).map((s) => ({ s, d: Math.hypot(s.x - o.x, s.y - o.y) + Math.abs(s.z - o.z) })).sort((a, b) => a.d - b.d)[0];
    el.classList.toggle('on', !!near && near.d > 1);
    if (!near) return;
    el.style.setProperty('--a', `${heading(near.s.x - o.x, near.s.y - o.y).toFixed(2)}rad`);
    const text = `${SNACKS[near.s.kind]!.name}${near.s.z - o.z > 1 ? ', upstairs' : near.s.z - o.z < -1 ? ', downstairs' : ''}`;
    if (far.current && far.current.textContent !== text) far.current.textContent = text;
  });
  return (
    <div className="alarm" aria-hidden="true">
      <div ref={edge} className="ill" />
      {hits.map((h) => (
        <i key={h.id} className={`from${h.big ? ' from-big' : ''}`} style={{ '--a': `${h.a.toFixed(2)}rad` }} />
      ))}
      <div ref={way} className="way">
        <i />
        <span ref={far} />
      </div>
    </div>
  );
}

/** You are out. The feed says how, and this only says for how long. */
function Out({ room, card }: { room: RoomView; card: OutCard }) {
  const { e, scene } = card;
  const ring = useRef<HTMLDivElement | null>(null);
  const n = useRef<HTMLElement | null>(null);
  const all = outFor(room.settings.mode);
  useFrame(() => {
    const s = (game.combat.find((r) => r[0] === game.slot)?.[9] ?? all * 1000) / 1000;
    ring.current?.style.setProperty('--left', (s / all).toFixed(3));
    const text = String(Math.max(1, Math.ceil(s)));
    if (n.current && n.current.textContent !== text) n.current.textContent = text;
  });
  return (
    <section className={`out out-is-${scene}`}>
      <div className="out-flash" />
      <p className="sr-only" role="status">{e.by >= 0 && e.by !== e.p ? `Knocked out by ${nameOf(room, e.by)}` : 'Knocked out'}</p>
      {scene === 'film' ? (
        <p className="out-cam" aria-hidden="true">
          <i />
          Kill cam
        </p>
      ) : null}
      <div ref={ring} className="out-ring">
        <strong ref={n}>{all}</strong>
      </div>
      {/* Three seconds is not long enough for a film, but it is long enough to be told. */}
      {all < 5 ? <p className="out-who">{e.by >= 0 && e.by !== e.p ? <><small>Out to</small> <strong style={{ '--c': colorOf(room, e.by) }}>{nameOf(room, e.by)}</strong></> : <small>Nobody else to blame</small>}</p> : null}
    </section>
  );
}

function Clock({ room }: { room: RoomView }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const shown = useRef('');
  useFrame(() => {
    const el = ref.current;
    if (!el || room.endsAt === null || room.startsAt === null) return;
    const now = game.clock.now();
    const left = Math.max(0, room.endsAt - Math.max(now, room.startsAt));
    const s = Math.ceil(left / 1000);
    const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (text === shown.current) return;
    shown.current = text;
    el.textContent = text;
    const late = room.phase === 'playing' && s <= LAST_CALL_SECONDS;
    el.classList.toggle('late', late);
    if (late && s <= 5 && s > 0) sfx.tick();
  });
  return <div ref={ref} className="clock" role="timer" />;
}

/** Re-reads fast-moving numbers a few times a second, only when they change. */
function useLive<T>(read: () => T, ms = 120): T {
  const [v, set] = useState<T>(read);
  useEffect(() => {
    const t = setInterval(() => {
      set((old) => {
        const next = read();
        return JSON.stringify(old) === JSON.stringify(next) ? old : next;
      });
    }, ms);
    return () => clearInterval(t);
  }, []);
  return v;
}

type Row = { p: RoomView['players'][number]; score: number };
const useRows = (room: RoomView): Row[] => {
  const scores = useLive(() => Object.fromEntries(game.latest.map((r) => [r[0], r[9]])) as Record<number, number>);
  return room.players.map((p) => ({ p, score: scores[p.slot] ?? 0 })).sort((a, b) => b.score - a.score || a.p.slot - b.p.slot);
};
const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
/** Ties share a place, and nobody is first with nothing. */
const placeOf = (rows: Row[], mine: number) => rows.filter((r) => r.score > mine).length;

/** What you are holding and where that leaves you. */
function Purse({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const rows = useRows(room);
  const score = rows.find((r) => r.p.id === you)?.score ?? 0;
  const place = placeOf(rows, score);
  const last = useRef(score);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = box.current;
    if (el && score !== last.current) {
      el.classList.remove('up', 'down');
      void el.offsetWidth;
      el.classList.add(score > last.current ? 'up' : 'down');
    }
    last.current = score;
  }, [score]);
  return (
    <div ref={box} className={`purse${place === 0 && score > 0 ? ' leading' : ''}`}>
      <Coin size={40} />
      <strong className="purse-n">{score}</strong>
      <span className="purse-place">{score > 0 || rows.some((r) => r.score > 0) ? PLACE[place] : 'Go'}</span>
    </div>
  );
}

/** Everybody, best first. On a shared screen with names; on your own, a row of faces that overtake each other. */
function Scores({ room, tv }: { room: RoomView; tv: boolean }) {
  const you = useApp((s) => s.you);
  const rows = useRows(room);
  const order = new Map(rows.map((r, i) => [r.p.id, i]));
  return (
    <ol className="scores" aria-label="Hoot Loot held" style={{ '--n': rows.length }}>
      {[...rows].sort((a, b) => a.p.slot - b.p.slot).map(({ p, score }) => (
        <li key={p.id} className={`${p.id === you ? 'mine' : ''}${order.get(p.id) === 0 && score > 0 ? ' top' : ''}`} style={{ '--c': colorHex(p.look.color), '--i': order.get(p.id) ?? 0 }}>
          <Owl look={p.look} size={tv ? 44 : 34} face />
          <span className="who">{p.name}</span>
          <strong>{score}</strong>
        </li>
      ))}
    </ol>
  );
}

/** One line under the clock: the ring if there is one, otherwise the gap. */
function Aim({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const rows = useRows(room);
  const ring = useLive(() => (game.prize ? [game.prize[3], game.prize[6], game.prize[4]] as const : null), 90);
  const van = useLive(() => game.van?.[0] ?? -1, 90);
  const big = useLive(() => {
    const v = showView(game.show, 0);
    return v && showAim(v);
  }, 90);
  useFrame(() => {
    const r = game.prize;
    const o = me();
    if (!r || !o || o.dead > 0 || Math.hypot(o.x - r[1] / 100, o.y - r[2] / 100) > 1.7) return;
    if (r[6] === PRIZE_STATE.contested) playRing(r[5] / 100, 'fight');
    else if (r[6] === PRIZE_STATE.held && r[4] === game.slot) playRing(r[5] / 100, 'fill');
  });
  const mine = rows.find((r) => r.p.id === you)?.score ?? 0;
  const [first, second] = rows;
  let text = 'Hold the most Hoot Loot';
  let tone = '';
  if (big) [text, tone] = [big, ' aim-alarm'];
  else if (ring) {
    const what = ring[0] >= FEATHER ? 'feather' : 'diamond';
    tone = ring[0] >= FEATHER ? ' aim-gold' : ' aim-gem';
    if (ring[1] === PRIZE_STATE.landing) text = `A ${what} is landing`;
    else if (ring[1] === PRIZE_STATE.contested) [text, tone] = ['Contested. Clear the ring', ' aim-fight'];
    else if (ring[1] === PRIZE_STATE.held) text = ring[2] === game.slot ? 'Hold it' : `${nameOf(room, ring[2])} is taking the ${what}`;
    else text = `Stand in the ring for the ${what}`;
  } else if (van === VAN_PHASE.coming || van === VAN_PHASE.stopped || van === VAN_PHASE.cracked) {
    [text, tone] = [van === VAN_PHASE.coming ? 'The cash van is coming' : van === VAN_PHASE.stopped ? 'Hit the cash van' : 'It is open. Grab it', ' aim-van'];
  } else if (first && first.score > 0 && rows.length > 1) {
    if (first.p.id === you) text = first.score === second!.score ? `Tied with ${second!.p.name}` : `You lead by ${first.score - second!.score}`;
    else text = first.score === mine ? `Tied with ${first.p.name}` : `${first.score - mine} behind ${first.p.name}`;
  }
  return <p className={`aim${tone}`}>{text}</p>;
}

/** Held open with Tab. */
function Board({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const live = useLive(() => ({ s: game.latest.map((r) => [r[0], r[9]] as const), k: game.tallies }));
  const mayhem = room.settings.mode !== 'classic';
  const rows = room.players
    .map((p) => ({ p, score: live.s.find((r) => r[0] === p.slot)?.[1] ?? 0, k: live.k.find((r) => r[0] === p.slot) }))
    .sort((a, b) => b.score - a.score);
  return (
    <section className="board" aria-label="Scoreboard">
      <table>
        <thead>
          <tr>
            <th>Owl</th>
            <th>Loot</th>
            {mayhem ? <th>Knockouts</th> : null}
            {mayhem ? <th>Deaths</th> : null}
            <th>Nights won</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, score, k }) => (
            <tr key={p.id} className={p.id === you ? 'mine' : ''}>
              <td>
                <span className="dot" style={{ '--c': colorHex(p.look.color) }} />
                {p.name}
                {p.online ? '' : ' (away)'}
              </td>
              <td>{score}</td>
              {mayhem ? <td>{k?.[1] ?? 0}</td> : null}
              {mayhem ? <td>{k?.[2] ?? 0}</td> : null}
              <td>{p.wins}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Countdown({ room, tv, mayhem }: { room: RoomView; tv: boolean; mayhem: boolean }) {
  const [n, set] = useState(3);
  const seen = useRef(0);
  useApp((s) => s.settings.keys);
  const behind = useApp((s) => s.settings.camera === 'behind' && !s.flat);
  const pad = useApp((s) => s.pad);
  useFrame(() => {
    const left = Math.min(3, Math.max(1, Math.ceil(((room.startsAt ?? 0) - game.clock.now()) / 1000)));
    if (left !== seen.current) {
      seen.current = left;
      set(left);
      sfx.tick();
    }
  });
  const key = (a: Action) => <kbd>{prompt(a, pad)}</kbd>;
  const [hint] = useState(() => (mayhem ? tip(room.map) : ''));
  return (
    <div className="countdown">
      <strong key={n} aria-live="assertive">
        {n}
      </strong>
      <p>{room.settings.mode === 'ffa' ? `Everybody for themselves. First to ${room.settings.limit}.` : `Hold the most Hoot Loot when time runs out.${mayhem ? ' The rings pay best.' : ''}`}</p>
      {hint ? (
        <p className="here">
          <span>{MAPS[room.map].name}</span>
          {hint}
        </p>
      ) : null}
      {tv ? null : (
        <>
          <p className="touch-only">{behind ? 'Drag on one side to run. On the other, drag to look round and tap to attack.' : `Drag on one side to run. Tap the other side to ${mayhem ? 'attack, jump or dash' : 'dash'}.`}</p>
          <p className="keys-only">
            {key('up')} {key('left')} {key('down')} {key('right')} run{mayhem ? <>, {key('jump')} jump, again to flap, hold it to glide</> : null}, {key('dash')} dash{room.settings.mode === 'ffa' ? ', once more in the air' : null}
            {mayhem ? (
              <>
                , mouse {behind ? 'looks round' : 'aims'}, {key('attack')} attack, {key('alt')} throw, {key('interact')} {room.settings.mode === 'ffa' ? 'take or swap a weapon, or grab anything loose' : 'grab anything loose'}, {key('item')} use item{room.settings.mode === 'ffa' ? <>, {key('reload')} reload rifle</> : null}
              </>
            ) : null}
          </p>
          <p className="touch-only tall-only">Turn your phone sideways to see more of the street.</p>
        </>
      )}
    </div>
  );
}

/** Left half steers from wherever the thumb lands; the right half acts. */
export function Touch({ mayhem }: { mayhem: boolean }) {
  const lefty = useApp((s) => s.settings.leftHanded);
  const zone = useRef<HTMLDivElement | null>(null);
  const base = useRef<HTMLDivElement | null>(null);
  const knob = useRef<HTMLDivElement | null>(null);
  const dash = useRef<HTMLDivElement | null>(null);
  const jump = useRef<HTMLDivElement | null>(null);
  const spare = useRef<HTMLDivElement | null>(null);
  const hitter = useRef<HTMLDivElement | null>(null);
  const pocket = useRef<HTMLDivElement | null>(null);
  /** What the spare button does depends on what is in your wings. A thumb has no room for all of the keyboard. */
  const [can, setCan] = useState<{ act: 'interact' | 'alt'; word: string; item: WeaponId | null }>({ act: 'interact', word: 'Grab', item: null });
  const now = useRef(can);
  now.current = can;

  useEffect(() => {
    const el = zone.current!;
    const pressed = new Map<number, Action>();
    let id: number | null = null;
    let hitId: number | null = null;
    let jumpId: number | null = null;
    /** A thumb that is turning your head, where it was, and whether it has moved enough not to be a tap. */
    let look: { id: number; x: number; y: number; far: number; at: number; hit: boolean } | null = null;
    let ox = 0;
    let oy = 0;
    const steer = (x: number, y: number) => {
      let dx = x - ox;
      let dy = y - oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK_RADIUS) {
        // The base trails the thumb, so reversing direction is always quick.
        ox += dx * (1 - STICK_RADIUS / d);
        oy += dy * (1 - STICK_RADIUS / d);
        dx *= STICK_RADIUS / d;
        dy *= STICK_RADIUS / d;
      }
      const m = Math.min(1, d / STICK_RADIUS);
      // Small dead zone, then full speed by two thirds of the way out.
      const k = m < 0.14 ? 0 : Math.min(1, m / 0.66) / (m * STICK_RADIUS);
      stick.x = dx * k;
      stick.y = dy * k;
      base.current!.style.transform = `translate(${ox}px, ${oy}px)`;
      knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const down = (e: PointerEvent) => {
      // A mouse has its own bindings; this layer is for fingers.
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      unlock();
      const r = el.getBoundingClientRect();
      const steering = (e.clientX - r.left < r.width * 0.55) !== lefty;
      if (steering && id === null) {
        id = e.pointerId;
        try {
          el.setPointerCapture(id);
        } catch {
          /* the pointer may already be gone */
        }
        ox = e.clientX;
        oy = e.clientY;
        stick.active = true;
        base.current!.classList.add('on');
        steer(e.clientX, e.clientY);
      } else if (!steering) {
        const on = (button: HTMLElement | null) => {
          const b = button?.getBoundingClientRect();
          return !!b && Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.62;
        };
        const extra = !mayhem ? null : on(spare.current) ? now.current.act : now.current.item && on(pocket.current) ? 'item' : null;
        if (extra) {
          pressed.set(e.pointerId, extra);
          hold(extra, true);
        } else if (!mayhem || on(dash.current)) queueDash();
        else if (on(jump.current)) {
          jumpId = e.pointerId;
          setTouchJump(true);
        }
        else {
          // From behind you, this side is also for looking round. On the button it hits and looks; anywhere else a tap hits and a drag looks.
          const hit = !gaze.on || on(hitter.current);
          if (gaze.on && !look) look = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now(), hit };
          if (hit) {
            hitId = e.pointerId;
            setTouchAttack(true);
          }
        }
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === id) steer(e.clientX, e.clientY);
      if (look && e.pointerId === look.id) {
        const [dx, dy] = [e.clientX - look.x, e.clientY - look.y];
        look.far += Math.hypot(dx, dy);
        [look.x, look.y] = [e.clientX, e.clientY];
        const { look: speed, lookFlip } = app.get().settings;
        if (look.far > 6) turnBy(dx, dy, 'thumb', speed, lookFlip);
      }
    };
    const up = (e: PointerEvent) => {
      const extra = pressed.get(e.pointerId);
      if (extra) {
        pressed.delete(e.pointerId);
        hold(extra, false);
      }
      if (e.pointerId === jumpId) {
        jumpId = null;
        setTouchJump(false);
      }
      if (look && e.pointerId === look.id) {
        if (!look.hit && look.far < 12 && performance.now() - look.at < 260) hold('attack', true), hold('attack', false);
        look = null;
      }
      if (e.pointerId === hitId) {
        hitId = null;
        setTouchAttack(false);
      }
      if (e.pointerId !== id) return;
      id = null;
      stick.x = stick.y = 0;
      stick.active = false;
      const b = base.current;
      if (b) {
        b.classList.remove('on');
        b.style.transform = '';
      }
      if (knob.current) knob.current.style.transform = '';
    };
    const block = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    // iPhone Safari ignores touch-action for some gestures, so stop them here too.
    el.addEventListener('touchstart', block, { passive: false });
    el.addEventListener('gesturestart', block);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('touchstart', block);
      el.removeEventListener('gesturestart', block);
      clearInput();
    };
  }, [lefty, mayhem]);

  useFrame(() => {
    const o = me();
    const cool = o ? Math.max(0, Math.min(1, o.cool)) : 0;
    dash.current?.style.setProperty('--cool', cool.toFixed(2));
    dash.current?.classList.toggle('wait', cool > 0.02);
    if (!o || !mayhem) return;
    const w = o.weapon ? weapon(o.weapon) : null;
    // There is one button for both, so a weapon in reach has it for as long as it is in reach.
    const near = game.offer();
    const next = near ? (['interact', near.instead ? 'Swap' : 'Take'] as const) : o.carry !== undefined && o.carry >= 0 ? (['interact', 'Drop'] as const) : w?.secondary ? (['alt', { waddle: 'Set', pump: 'Pump', throw: 'Throw', shelter: 'Hide', self: 'Up', cling: 'Hold on', shove: 'Send', sit: 'Sit', address: 'Stick', sic: 'Send', scope: 'Aim', suck: 'Pull' }[w.secondary]] as const) : (['interact', 'Grab'] as const);
    if (next[1] !== can.word || o.item !== can.item) setCan({ act: next[0], word: next[1], item: o.item });
  });

  return (
    <div ref={zone} className={`touch${lefty ? ' lefty' : ''}${mayhem ? ' touch-mayhem' : ''}`} data-testid="touch">
      <div ref={base} className="stick">
        <div ref={knob} className="knob" />
      </div>
      {mayhem ? (
        <div ref={hitter} className="dash hit">
          <span>Hit</span>
        </div>
      ) : null}
      {mayhem ? (
        <div ref={jump} className="dash jump" data-testid="jump">
          <span>Jump</span>
        </div>
      ) : null}
      {mayhem ? (
        <div ref={spare} className="dash spare">
          <span>{can.word}</span>
        </div>
      ) : null}
      {mayhem && can.item ? (
        <div ref={pocket} className="dash pocket">
          <Gear id={can.item} size={54} />
        </div>
      ) : null}
      <div ref={dash} className="dash" data-testid="dash">
        <span>Dash</span>
      </div>
    </div>
  );
}
