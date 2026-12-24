import { useState } from 'react';
import { CODE_LENGTH, normalizeCode } from '../../shared/constants.ts';
import { unlock } from '../audio.ts';
import { net } from '../net/connection.ts';
import { app, setProfile, useApp } from '../store.ts';
import { Button, OwlPicker } from './parts.tsx';

export function Title() {
  const profile = useApp((s) => s.profile);
  const busy = useApp((s) => s.busy);
  const notice = useApp((s) => s.notice);
  const invite = useApp((s) => s.invite);
  const peek = useApp((s) => s.invitePeek);
  const [code, setCode] = useState('');

  const join = (c: string) => {
    unlock();
    net.join(c);
  };
  const owls = peek ? (peek.players === 1 ? '1 owl inside' : `${peek.players} owls inside`) : 'Checking the door';

  return (
    <main className="title">
      <h1 className="sr">After Hours</h1>
      <section className="ticket" data-panel="">
        <p className="tagline">Good friends. Bad decisions. One winner.</p>
        <OwlPicker
          name={profile.name}
          look={profile.look}
          onName={(name) => setProfile({ ...profile, name })}
          onLook={(look) => setProfile({ ...profile, look })}
        />
        <div className="tear" />
        {notice ? (
          <p className="notice" role="alert">
            {notice}
          </p>
        ) : null}
        {invite ? (
          <>
            <p className="invite">
              <strong>{peek?.host ? `${peek.host}'s room` : `Room ${invite}`}</strong>
              <span>{owls}</span>
            </p>
            {peek?.full ? (
              <Button kind="main" onClick={() => location.assign(`/tv/${invite}`)}>
                Full. Watch instead
              </Button>
            ) : (
              <Button kind="main" disabled={busy} onClick={() => join(invite)}>
                {busy ? 'Joining' : 'Join room'}
              </Button>
            )}
            <button type="button" className="link" onClick={() => (history.replaceState(null, '', '/'), app.set({ invite: null, invitePeek: null }))}>
              Start or join a different room
            </button>
          </>
        ) : (
          <>
            <Button kind="main" disabled={busy} onClick={() => net.create()}>
              {busy ? 'Opening the doors' : 'Start a room'}
            </Button>
            <form
              className="join"
              onSubmit={(e) => {
                e.preventDefault();
                join(code);
              }}
            >
              <label className="field">
                <span className="sr">Room code</span>
                <input
                  type="text"
                  className="code-input"
                  value={code}
                  placeholder="Room code"
                  maxLength={CODE_LENGTH + 2}
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  onChange={(e) => setCode(normalizeCode(e.target.value))}
                />
              </label>
              <Button submit disabled={busy || code.length < CODE_LENGTH}>
                Join
              </Button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
