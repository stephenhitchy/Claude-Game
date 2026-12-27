import { useState } from 'react';
import type { RoomView } from '../../shared/protocol.ts';
import { chooseMap, MAPS } from '../../shared/sim/chaos/maps.ts';
import type { Certificate } from '../../shared/sim/round.ts';
import { sfx } from '../audio.ts';
import { net } from '../net/connection.ts';
import { useApp } from '../store.ts';
import { TITLES } from './Highlights.tsx';
import { Button, Dialog, Icon, joinNames, Owl } from './parts.tsx';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function Results({ room, tv }: { room: RoomView; tv: boolean }) {
  const you = useApp((s) => s.you);
  const [certs, setCerts] = useState(false);
  const r = room.results;
  if (!r) return null;
  const winners = r.rows.filter((x) => r.winners.includes(x.id));
  const solo = r.rows.length === 1;
  const { mode, map } = room.settings;
  const next = mode !== 'classic' && map === 'auto' ? MAPS[chooseMap(map, room.players.filter((p) => p.online).length, room.round)].name : null;
  const ffa = r.mode === 'ffa';
  const loot = (n: number) => (ffa ? plural(n, 'elimination') : `${n} Hoot Loot`);
  const headline = !winners.length
    ? ffa ? 'Nobody got anybody' : 'Nobody got any loot'
    : solo
      ? ffa ? loot(winners[0]!.score) : `You held ${loot(winners[0]!.score)}`
      : winners.length > 1
        ? `${joinNames(winners.map((w) => w.name))} tie`
        : `${winners[0]!.name} wins`;
  const host = room.players.find((p) => p.id === room.hostId);
  const total = r.rows.reduce((n, x) => n + x.score, 0);
  const damage = r.rows.reduce((n, x) => n + (x.property ?? 0), 0);
  const deaths = r.rows.reduce((n, x) => n + (x.deaths ?? 0), 0);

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
              <span className="who">
                {x.name}
                {ffa ? <small>{`${plural(x.deaths ?? 0, 'death')}, ${plural(x.assists ?? 0, 'assist')}, best run ${x.streak ?? 0}${(x.accuracy ?? -1) >= 0 ? `, ${x.accuracy}% on target` : ''}`}</small> : null}
                {r.mode === 'mayhem' ? <small>{`${plural(x.kills ?? 0, 'knockout')}, ${plural(x.deaths ?? 0, 'death')}, ${money(x.property ?? 0)} broken`}</small> : null}
                {x.bonus ? <small className="won">{r.highlights.filter((h) => h.slot === x.slot).map((h) => TITLES[h.id]).join(', ')}</small> : null}
              </span>
              <span className="lead" />
              {x.bonus ? <em className="bonus">{`+${x.bonus}`}</em> : null}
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
        <div className="total">
          <p>
            <span>{ffa ? 'By way of the building' : 'Total Hoot Loot'}</span>
            <strong>{ffa ? r.rows.reduce((n, x) => n + (x.world ?? 0), 0) : total}</strong>
          </p>
          {r.mode !== 'classic' ? (
            <>
              <p>
                <span>Deaths, all temporary</span>
                <strong>{deaths}</strong>
              </p>
              <p>
                <span>Property damage</span>
                <strong>{money(damage)}</strong>
              </p>
            </>
          ) : null}
        </div>
        {r.certificates.length && !tv ? (
          <button type="button" className="link" onClick={() => (sfx.tap(), setCerts(true))}>
            {plural(r.certificates.length, 'death certificate')} on file
          </button>
        ) : null}
        {tv ? null : room.hostId === you ? (
          <div className="again">
            <Button kind="main" onClick={() => net.startRound()}>
              Play again
              {next ? <small>{`on ${next}`}</small> : null}
            </Button>
            <Button onClick={() => net.toLobby()}>Back to lobby</Button>
          </div>
        ) : (
          <p className="again">{`${host?.name ?? 'The host'} picks what happens next.`}</p>
        )}
      </section>
      {tv && r.certificates[0] ? <CertificateCard room={room} c={r.certificates[0]} /> : null}
      {certs ? <Certificates room={room} onClose={() => setCerts(false)} /> : null}
    </main>
  );
}

function Certificates({ room, onClose }: { room: RoomView; onClose: () => void }) {
  const all = room.results?.certificates ?? [];
  const [i, set] = useState(0);
  const turn = (d: number) => {
    sfx.tap();
    set((n) => (n + d + all.length) % all.length);
  };
  const c = all[i];
  if (!c) return null;
  return (
    <Dialog title="Death certificates" onClose={onClose}>
      <CertificateCard key={i} room={room} c={c} />
      <div className="pager">
        <button type="button" className="step" aria-label="Previous certificate" onClick={() => turn(-1)}>
          <Icon name="prev" />
        </button>
        <span>{`${i + 1} of ${all.length}`}</span>
        <button type="button" className="step" aria-label="Next certificate" onClick={() => turn(1)}>
          <Icon name="next" />
        </button>
      </div>
    </Dialog>
  );
}

/** One death, filed properly. Real numbers from the round, printed as a receipt. */
function CertificateCard({ room, c }: { room: RoomView; c: Certificate }) {
  const rows = room.results?.rows ?? [];
  const who = (slot: number) => rows.find((r) => r.slot === slot)?.name ?? 'a former guest';
  const names = (text: string) => {
    const s = text.replace(/\{(\d)\}/g, (_m, n) => who(Number(n)));
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const victim = rows.find((r) => r.slot === c.slot);
  const blame = c.by === c.slot ? 'The deceased' : c.by >= 0 ? who(c.by) : 'Nobody will admit to it';
  return (
    <article className="cert">
      <header>
        {victim ? <Owl look={victim.look} size={62} asleep /> : null}
        <div>
          <span>Certificate of death</span>
          <h3>{who(c.slot)}</h3>
        </div>
      </header>
      <dl>
        <dt>Cause</dt>
        <dd>{names(c.cause)}</dd>
        <dt>Responsible</dt>
        <dd>
          {blame}
          {c.starter >= 0 && c.starter !== c.by ? `, though ${c.starter === c.slot ? 'the deceased' : who(c.starter)} started it` : ''}
        </dd>
        {c.distance > 0.5 || c.air > 0.2 ? <dt>Travelled</dt> : null}
        {c.distance > 0.5 || c.air > 0.2 ? <dd>{`${c.distance} tiles, ${c.air} s in the air`}</dd> : null}
        <dt>Damage</dt>
        <dd>{`${c.damage} to the owl${c.property ? `, ${money(c.property)} to the street` : ''}${c.hurt > 1 ? `, ${c.hurt} owls hurt` : ''}`}</dd>
        <dt>Preventable</dt>
        <dd>{c.preventable}</dd>
        <dt>Last decision</dt>
        <dd>{names(c.decision)}</dd>
        <dt>Dignity left</dt>
        <dd>
          <span className="meter" role="img" aria-label={`${c.dignity} percent`}>
            <span style={{ width: `${c.dignity}%` }} />
          </span>
          {`${c.dignity}%`}
        </dd>
      </dl>
      {c.factors.length ? (
        <div className="factors">
          <strong>{`How it happened, in ${plural(c.chain, 'step')}`}</strong>
          <ol>
            {c.factors.map((f, i) => (
              <li key={i}>{names(f)}</li>
            ))}
          </ol>
        </div>
      ) : null}
      <p className="remark">{c.remark}</p>
    </article>
  );
}
