import { useEffect, useState } from 'react';
import type { HouseRules } from '@mahbouseh/engine';
import { CODE_LENGTH, readCode, readName } from '@mahbouseh/room';
import { useI18n } from '../i18n/context.js';
import type { ColorChoice as Color } from '../lib/saved.js';
import { forgetSeat, loadSeats, lookOf, rememberSeat } from '../lib/seats.js';
import { pickColor } from '../platform/dice.js';
import { createRoom, lookUpRoom, newToken } from '../platform/server.js';
import { ColorChoice } from './ColorChoice.js';
import { NameField } from './Frame.js';
import { Medallion } from './Inlay.js';

interface Props {
  rules: HouseRules;
  nickname: string;
  onNickname: (value: string) => void;
  color: Color;
  onColor: (color: Color) => void;
  onOpenRoom: (code: string) => void;
}

/** The part of the first screen for playing online: make a room, or enter one with a code. */
export function OnlineSetup({ rules, nickname, onNickname, color, onColor, onOpenRoom }: Props) {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'creating' | 'failed'>('idle');
  const [seats, setSeats] = useState(loadSeats);
  // Take matches off the list once their room has been deleted.
  useEffect(() => {
    let current = true;
    for (const { code } of loadSeats()) {
      void lookUpRoom(code).then((found) => {
        if (found !== 'missing') return;
        forgetSeat(code);
        if (current) setSeats(loadSeats());
      });
    }
    return () => {
      current = false;
    };
  }, []);
  const name = readName(nickname);
  const code = readCode(typed);

  const create = async () => {
    if (!name) return;
    setState('creating');
    const token = newToken();
    const created = await createRoom({ name, token, rules, color: pickColor(color) });
    if (!created) return setState('failed');
    rememberSeat({ code: created, token });
    onOpenRoom(created);
  };

  return (
    <>
      {seats.length > 0 && (
        <section className="field" aria-label={t.openMatches}>
          <span>{t.openMatches}</span>
          {seats.map((seat) => (
            <button key={seat.code} type="button" className="open-match" data-look={lookOf(seat)} onClick={() => onOpenRoom(seat.code)}>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <Medallion x={20} y={20} r={20} look={lookOf(seat)} />
              </svg>
              <span>{t.matchWith(seat.opponent, seat.code)}</span>
            </button>
          ))}
        </section>
      )}
      <NameField value={nickname} onChange={onNickname} />
      <ColorChoice value={color} onChange={onColor} />
      <button type="button" className="primary wide" disabled={!name || state === 'creating'} onClick={() => void create()}>
        {t.createRoom}
      </button>
      {state === 'failed' && (
        <p className="problem" role="alert">
          {t.roomProblem.unreachable.join('. ')}
        </p>
      )}
      <form
        className="code-entry"
        onSubmit={(event) => {
          event.preventDefault();
          if (code) onOpenRoom(code);
        }}
      >
        <label className="field">
          <span>{t.haveCode}</span>
          <input
            type="text"
            name="code"
            aria-label={t.roomCode}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={CODE_LENGTH + 2}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <button type="submit" disabled={!code}>
          {t.join}
        </button>
      </form>
    </>
  );
}
