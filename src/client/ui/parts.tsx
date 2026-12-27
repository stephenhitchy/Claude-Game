import { useEffect, useRef, type ReactNode } from 'react';
import { NAME_MAX } from '../../shared/constants.ts';
import { BIRDS, colorHex, HATS, OWL_COLORS, type Look } from '../../shared/looks.ts';
import { sfx, unlock } from '../audio.ts';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { drawWeapon } from '../render/gear.ts';
import { drawOwl, type Mood } from '../render/owl.ts';
import type { Portraits } from '../render3d/portrait.ts';
import { app, isCalm, useApp } from '../store.ts';

export function Button(props: {
  children: ReactNode;
  onClick?: () => void;
  kind?: 'main' | 'plain' | 'night' | 'danger';
  submit?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  label?: string;
  className?: string;
}) {
  const { children, onClick, kind = 'plain', submit, disabled, pressed, label, className = '' } = props;
  return (
    <button
      type={submit ? 'submit' : 'button'}
      className={`btn btn-${kind} ${className}`}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      onClick={() => {
        unlock();
        sfx.tap();
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

/** Icons are drawn on a 24-unit grid with one stroke weight. */
const ICONS = {
  settings: 'M4 7h9M18.5 7H20M4 17h1.5M11 17h9M15.8 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M8.2 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5',
  prev: 'M14.5 5.5 8 12l6.5 6.5',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  door: 'M14 4H5v16h9M10 12h10M16.5 8.5 20 12l-3.5 3.5',
} as const;
export function Icon({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** The 3D portrait booth, opened the first time somebody needs a picture. */
let booth: Portraits | null = null;
let opening: Promise<void> | null = null;
function openBooth(): void {
  if (opening || app.get().flat) return;
  opening = import('../render3d/portrait.ts')
    .then((m) => m.openPortraits())
    .then(
      (b) => {
        booth = b;
        app.set({ portraits: 'ready' });
      },
      // No 3D here. The drawn owl stands in for everyone.
      () => app.set({ portraits: 'none' }),
    );
}

/** One owl on its own small canvas. Animated only when asked. */
export function Owl({ look, size, live, asleep, happy, face, mood }: { look: Look; size: number; live?: boolean; asleep?: boolean; happy?: boolean; face?: boolean; mood?: Mood }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const deep = useApp((s) => (s.flat ? 'none' : s.portraits));
  useEffect(openBooth, []);
  useEffect(() => {
    const cv = ref.current!;
    // Better an empty chair for a moment than a different bird.
    if (deep === 'wait') return;
    if (deep === 'ready' && booth) return booth.show(cv, look, { size, live: !!live && !isCalm(), asleep, happy, mood, face: face ?? size < 80 });
    const dpr = Math.min(devicePixelRatio || 1, 3);
    cv.width = cv.height = Math.round(size * dpr);
    const c = cv.getContext('2d')!;
    let raf = 0;
    const born = performance.now();
    const paint = (now: number) => {
      const t = (now - born) / 1000;
      const u = (size * dpr) / 2.02;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(u, 0, 0, u, cv.width / 2, cv.height * 0.95);
      drawOwl(c, {
        color: colorHex(look.color),
        hat: look.hat,
        turn: live ? Math.sin(t * 0.9) * 0.4 : 0.18,
        run: 0,
        // A small hop whenever the look changes.
        hop: live ? Math.max(0, Math.sin(Math.min(1, t / 0.32) * Math.PI)) * 0.14 : 0,
        t: live ? t + 1 : 1,
        asleep,
        happy,
      });
      if (live && !isCalm()) raf = requestAnimationFrame(paint);
    };
    paint(born + (live ? 0 : 1000));
    return () => cancelAnimationFrame(raf);
  }, [look.color, look.hat, look.bird, size, live, asleep, happy, face, mood, deep]);
  return <canvas ref={ref} className="owl" style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true" />;
}

export function OwlPicker(props: {
  name: string;
  look: Look;
  onName: (name: string) => void;
  onLook: (l: Look) => void;
}) {
  const { name, look, onName, onLook: onChange } = props;
  const hat = HATS.findIndex((h) => h.id === look.hat);
  const turn = (d: number) => onChange({ ...look, hat: HATS[(hat + d + HATS.length) % HATS.length]!.id });
  const bird = BIRDS.find((b) => b.id === look.bird)!;
  return (
    <div className="picker">
      <div className="birds" role="radiogroup" aria-label="Character">
        {BIRDS.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={b.id === look.bird} className="bird" onClick={() => (unlock(), sfx.tap(), onChange({ ...look, bird: b.id }))}>
            <Owl look={{ ...look, bird: b.id, hat: 'none' }} size={52} face />
            <strong>{b.name}</strong>
          </button>
        ))}
      </div>
      <p className="bird-bio">
        <strong>{bird.tag}.</strong> {bird.bio}
      </p>
      <div className="picker-owl">
        <Owl look={look} size={112} live />
        <div className="picker-hat">
          <button type="button" className="step" aria-label="Previous hat" onClick={() => (unlock(), sfx.tap(), turn(-1))}>
            <Icon name="prev" size={20} />
          </button>
          <span aria-live="polite">{HATS[hat]!.name}</span>
          <button type="button" className="step" aria-label="Next hat" onClick={() => (unlock(), sfx.tap(), turn(1))}>
            <Icon name="next" size={20} />
          </button>
        </div>
      </div>
      <label className="field">
        <span className="sr">Your name</span>
        <input
          type="text"
          name="nickname"
          value={name}
          placeholder="Your name"
          maxLength={NAME_MAX}
          autoComplete="nickname"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(e) => onName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
      <div className="swatches" role="radiogroup" aria-label="Your color">
        {OWL_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === look.color}
            aria-label={c.name}
            className="swatch"
            style={{ '--c': c.hex }}
            onClick={() => (unlock(), sfx.tap(), onChange({ ...look, color: c.id }))}
          >
            {c.id === look.color ? <Icon name="check" size={18} /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * `side` slides it in from the right instead, so the street stays in view, and
 * `clear` leaves that view undimmed. Dragging outside it calls `onDrag`.
 */
export function Dialog({ title, onClose, children, side, clear, wide, head, onDrag }: { title: string; onClose: () => void; children: ReactNode; side?: boolean; clear?: boolean; /** Most of the screen, and dark. `head` goes between the title and the cross. */ wide?: boolean; head?: ReactNode; onDrag?: (dx: number) => void }) {
  const ref = useRef<HTMLDialogElement | null>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const cancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    let from: { x: number; far: boolean } | null = null;
    const down = (e: PointerEvent) => {
      from = e.target === d ? { x: e.clientX, far: false } : null;
    };
    const move = (e: PointerEvent) => {
      if (!from || !onDrag || !e.buttons) return;
      from.far ||= Math.abs(e.clientX - from.x) > 5;
      if (!from.far) return;
      onDrag(e.clientX - from.x);
      from.x = e.clientX;
    };
    const outside = (e: Event) => {
      if (e.target === d && !from?.far) onClose();
    };
    d.addEventListener('pointerdown', down);
    d.addEventListener('pointermove', move);
    d.addEventListener('cancel', cancel);
    d.addEventListener('click', outside);
    return () => {
      d.removeEventListener('cancel', cancel);
      d.removeEventListener('pointerdown', down);
      d.removeEventListener('pointermove', move);
      d.removeEventListener('click', outside);
      d.close();
    };
  }, []);
  return (
    <dialog ref={ref} className={`dialog${side ? ' dialog-side' : ''}${clear ? ' dialog-clear' : ''}${wide ? ' dialog-wide' : ''}`} aria-label={title} data-panel={side ? '' : undefined}>
      <div className="dialog-body">
        <header>
          <h2>{title}</h2>
          {head}
          <button type="button" className="step" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

/** The coin everything is about, for menus and counters. */
export function Coin({ size = 34 }: { size?: number }) {
  return (
    <svg className="coin" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#e8a02c" stroke="#131c38" strokeWidth="3" />
      <circle cx="20" cy="20" r="13" fill="#ffd45c" />
      <g fill="none" stroke="#a4601a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="15" cy="18.5" r="3.7" />
        <circle cx="25" cy="18.5" r="3.7" />
        <path d="M10 13l5 1.6M30 13l-5 1.6M20 21.500v3.500M13.500 27c4 3 9 3 13 0" />
      </g>
    </svg>
  );
}
/** A bottle cap in somebody's colour. Whoever it belongs to sticks out of the top. */
const CRIMPS = (() => {
  const n = 18;
  const at = (i: number, r: number) => `${(50 + Math.sin((i / n) * Math.PI) * r).toFixed(1)} ${(50 - Math.cos((i / n) * Math.PI) * r).toFixed(1)}`;
  return `M${at(0, 43)}${Array.from({ length: n }, (_, i) => `Q${at(i * 2 + 1, 52)} ${at(i * 2 + 2, 43)}`).join('')}Z`;
})();
export function Cap({ color }: { color: string }) {
  return (
    <svg className="cap" viewBox="0 0 100 100" aria-hidden="true">
      <path d={CRIMPS} fill={color} stroke="#131c38" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="34" fill="#22336a" stroke="#131c38" strokeWidth="3" />
    </svg>
  );
}

/** Some things are not improved by being held at an angle. */
const UPRIGHT = new Set<WeaponId>(['duck', 'button', 'soda', 'disco', 'balloons', 'eyes', 'drink', 'trolley', 'chair', 'label', 'goose', 'comet', 'gunship', 'zerohour', 'veil', 'aegis', 'hive']);
/** A weapon on its own small canvas. */
export function Gear({ id, size, charges }: { id: WeaponId; size: number; charges?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    cv.width = cv.height = Math.round(size * dpr);
    const c = cv.getContext('2d')!;
    const u = (size * dpr) / 1.45;
    c.setTransform(u, 0, 0, u, cv.width / 2, cv.height / 2);
    c.rotate(UPRIGHT.has(id) ? 0 : -0.7);
    c.translate(id === 'button' ? -0.3 : UPRIGHT.has(id) ? -0.35 : -0.45, 0);
    drawWeapon(c, id, 0.4, charges);
  }, [id, size, charges]);
  return <canvas ref={ref} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true" />;
}

/** One choice from a few, as a row of buttons. */
export function Choice<T extends string | number>(props: {
  label: string;
  value: T;
  options: ReadonlyArray<{ id: T; name: string; hint?: string }>;
  onPick: (v: T) => void;
  disabled?: boolean;
}) {
  const { label, value, options, onPick, disabled } = props;
  return (
    <div className="choice">
      <span className="choice-label">{label}</span>
      <div className="choice-row" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={o.id === value} title={o.hint} disabled={disabled} onClick={() => (sfx.tap(), onPick(o.id))}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function joinNames(names: string[]): string {
  if (names.length < 3) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
