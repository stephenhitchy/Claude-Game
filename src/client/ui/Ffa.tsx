import { useEffect, useRef, useState } from 'react';
import { colorHex } from '../../shared/looks.ts';
import type { RoomView } from '../../shared/protocol.ts';
import { sfx } from '../audio.ts';
import { game } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { useFrame } from './frame.ts';
import { Owl } from './parts.tsx';

/**
 * What a free-for-all has to say for itself. Where you are, how long there is, and who to worry about: three things in
 * one bar, and nothing else in the way. Everything else is under Tab. None of it is anywhere near the loot, so the
 * other modes do not know it is here.
 */
type Player = RoomView['players'][number];
const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
interface Standing {
  p: Player;
  score: number;
  place: number;
}

/** Reads something several times a second, and only says so when it changes. */
function useLive<T>(read: () => T, ms = 120): T {
  const [v, set] = useState<T>(read);
  useEffect(() => {
    const t = setInterval(() => set((old) => {
      const next = read();
      return JSON.stringify(old) === JSON.stringify(next) ? old : next;
    }), ms);
    return () => clearInterval(t);
  }, []);
  return v;
}
function useStandings(room: RoomView): Standing[] {
  const scores = useLive(() => Object.fromEntries(game.latest.map((r) => [r[0], r[9]])) as Record<number, number>);
  const list = room.players.map((p) => ({ p, score: scores[p.slot] ?? 0 })).sort((a, b) => b.score - a.score || a.p.slot - b.p.slot);
  return list.map((r) => ({ ...r, place: list.filter((o) => o.score > r.score).length }));
}

/** You, the clock, and whoever is in front: or whoever is behind you, if that is you. */
export function MatchBar({ room, tv, tell }: { room: RoomView; tv: boolean; tell: (text: string, tone?: 'plain' | 'gem' | 'siren') => void }) {
  const you = useApp((s) => s.you);
  const rows = useStandings(room);
  const match = useLive(() => game.match, 200);
  const limit = match?.[0] ?? room.settings.limit;
  const sudden = match?.[1] === 1;
  const mine = rows.find((r) => r.p.id === you);
  const rival = rows.find((r) => r.p.id !== you) ?? null;
  const box = useRef<HTMLDivElement | null>(null);
  const was = useRef({ score: mine?.score ?? 0, leader: '', near: false, sudden: false });
  const leader = rows[0] && rows[0].score > 0 && rows[1]?.score !== rows[0].score ? rows[0] : null;
  useEffect(() => {
    const w = was.current;
    const el = box.current;
    const now = mine?.score ?? 0;
    if (el && now !== w.score) {
      el.classList.remove('up', 'down');
      void el.offsetWidth;
      el.classList.add(now > w.score ? 'up' : 'down');
    }
    w.score = now;
    if (room.phase !== 'playing') return;
    // One thing at a time, the most urgent first.
    if (sudden && !w.sudden) tell('Sudden death. Next one ahead wins', 'siren');
    else if (leader && !w.near && leader.score === limit - 1 && limit > 1) tell(leader.p.id === you ? 'One more and it is yours' : `${leader.p.name} needs one more`, 'siren');
    else if (leader && leader.p.id !== w.leader && w.leader && (leader.p.id === you || w.leader === you)) tell(leader.p.id === you ? 'You are in front' : `${leader.p.name} is in front`, leader.p.id === you ? 'gem' : 'plain');
    w.sudden = sudden;
    w.near = !!leader && leader.score >= limit - 1;
    if (leader) w.leader = leader.p.id;
  }, [mine?.score, leader?.p.id, leader?.score, sudden, room.phase]);
  return (
    <div className={`match${sudden ? ' match-sudden' : ''}`}>
      {mine && !tv ? (
        <div ref={box} className={`match-you${mine.place === 0 && mine.score > 0 ? ' leading' : ''}`} aria-label={`${mine.score} eliminations, ${PLACE[mine.place]}`}>
          <strong>{mine.score}</strong>
          <span>{rows.some((r) => r.score > 0) ? PLACE[mine.place] : 'Go'}</span>
        </div>
      ) : null}
      <div className="match-mid">
        <Countdown room={room} sudden={sudden} />
        <small>{sudden ? 'Next one ahead wins' : `First to ${limit}`}</small>
      </div>
      {rival && !tv ? (
        <div className="match-them" style={{ '--c': colorHex(rival.p.look.color) }} aria-label={`${rival.p.name} has ${rival.score}`}>
          <Owl look={rival.p.look} size={34} face />
          <strong>{rival.score}</strong>
          <span>{rival.p.name}</span>
        </div>
      ) : null}
    </div>
  );
}
function Countdown({ room, sudden }: { room: RoomView; sudden: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const shown = useRef('');
  useFrame(() => {
    const el = ref.current;
    if (!el || room.endsAt === null || room.startsAt === null) return;
    const now = game.clock.now();
    const s = Math.ceil(Math.max(0, room.endsAt - Math.max(now, room.startsAt)) / 1000);
    const text = sudden ? 'Sudden death' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (text === shown.current) return;
    shown.current = text;
    el.textContent = text;
    const late = room.phase === 'playing' && (sudden || s <= 15);
    el.classList.toggle('late', late);
    if (late && !sudden && s <= 5 && s > 0) sfx.tick();
  });
  return <strong ref={ref} role="timer" />;
}

/** Held open with Tab. Everything anybody is keeping count of. */
export function FullBoard({ room }: { room: RoomView }) {
  const you = useApp((s) => s.you);
  const rows = useStandings(room);
  const stats = useLive(() => game.stats, 250);
  const limit = useLive(() => game.match?.[0] ?? room.settings.limit, 400);
  return (
    <section className="board board-ffa" aria-label="Scoreboard">
      <table>
        <thead>
          <tr>
            <th>{`First to ${limit}`}</th>
            <th>Points</th>
            <th>Out</th>
            <th>Assists</th>
            <th>Damage</th>
            <th>By the building</th>
            <th>On target</th>
            <th>Best run</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, score, place }) => {
            const s = stats.find((r) => r[0] === p.slot);
            return (
              <tr key={p.id} className={p.id === you ? 'mine' : ''}>
                <td>
                  <i>{place + 1}</i>
                  <span className="dot" style={{ '--c': colorHex(p.look.color) }} />
                  {p.name}
                  {p.online ? '' : ' (away)'}
                </td>
                <td><strong>{score}</strong></td>
                <td>{s?.[2] ?? 0}</td>
                <td>{s?.[3] ?? 0}</td>
                <td>{s?.[4] ?? 0}</td>
                <td>{s?.[5] ?? 0}</td>
                <td>{s && s[6] >= 0 ? `${s[6]}%` : 'none yet'}</td>
                <td>{s?.[8] ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
