import type { RoomView } from '../../shared/protocol.ts';
import { net } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { Button, joinNames, Owl } from './parts.tsx';

export function Results({ room, tv }: { room: RoomView; tv: boolean }) {
  const you = useApp((s) => s.you);
  const r = room.results;
  if (!r) return null;
  const winners = r.rows.filter((x) => r.winners.includes(x.id));
  const solo = r.rows.length === 1;
  const slices = (n: number) => (n === 1 ? '1 slice' : `${n} slices`);
  const headline = !winners.length
    ? 'Nobody got any pizza'
    : solo
      ? `You held ${slices(winners[0]!.score)}`
      : winners.length > 1
        ? `${joinNames(winners.map((w) => w.name))} tie`
        : `${winners[0]!.name} wins`;
  const host = room.players.find((p) => p.id === room.hostId);
  const total = r.rows.reduce((n, x) => n + x.score, 0);

  return (
    <main className={`results${tv ? ' results-tv' : ''}`}>
      <section className="receipt" data-panel="">
        <header>
          <p>The Roost, round {room.round}</p>
          <h2>{headline}</h2>
        </header>
        <ol>
          {r.rows.map((x) => (
            <li key={x.id} className={x.id === you ? 'mine' : ''}>
              <span className="place">{x.place}</span>
              <Owl look={x.look} size={36} happy={r.winners.includes(x.id)} />
              <span className="who">{x.name}</span>
              <span className="lead" />
              <strong>{x.score}</strong>
            </li>
          ))}
        </ol>
        {r.awards.length ? (
          <ul className="awards">
            {r.awards.map((a) => (
              <li key={a.title}>
                <strong>{a.title}</strong>
                <span>{`${a.name}. ${a.line}`}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="total">
          <span>Total pizza</span>
          <strong>{slices(total)}</strong>
        </p>
        {tv ? null : room.hostId === you ? (
          <div className="again">
            <Button kind="main" onClick={() => net.startRound()}>
              Play again
            </Button>
            <Button onClick={() => net.toLobby()}>Back to lobby</Button>
          </div>
        ) : (
          <p className="again">{`${host?.name ?? 'The host'} picks what happens next.`}</p>
        )}
      </section>
    </main>
  );
}
