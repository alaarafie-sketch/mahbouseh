import { useState } from 'react';
import type { HouseRules } from '@mahbouseh/engine';
import { CODE_LENGTH, readCode, readName } from '@mahbouseh/room';
import { useI18n } from '../i18n/context.js';
import { loadSeats, rememberSeat } from '../lib/seats.js';
import { createRoom, newToken } from '../platform/server.js';
import { NameField } from './Frame.js';

interface Props {
  rules: HouseRules;
  nickname: string;
  onNickname: (value: string) => void;
  onOpenRoom: (code: string) => void;
}

/** The part of the first screen for playing online: make a room, or enter one with a code. */
export function OnlineSetup({ rules, nickname, onNickname, onOpenRoom }: Props) {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'creating' | 'failed'>('idle');
  const [lastRoom] = useState(() => loadSeats()[0]?.code);
  const name = readName(nickname);
  const code = readCode(typed);

  const create = async () => {
    if (!name) return;
    setState('creating');
    const token = newToken();
    const created = await createRoom({ name, token, rules });
    if (!created) return setState('failed');
    rememberSeat({ code: created, token });
    onOpenRoom(created);
  };

  return (
    <>
      {lastRoom && (
        <button type="button" className="secondary wide" onClick={() => onOpenRoom(lastRoom)}>
          {t.returnToRoom(lastRoom)}
        </button>
      )}
      <NameField value={nickname} onChange={onNickname} />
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
