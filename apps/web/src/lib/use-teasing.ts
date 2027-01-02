import { useEffect, useRef, useState } from 'react';
import { type Match, type Player, opponentOf } from '@mahbouseh/engine';
import { TEASE_REST } from '@mahbouseh/room';
import { findLine } from '../i18n/teases.js';
import { announce } from './events.js';
import { useSettings } from './settings.js';
import type { Table } from './table.js';
import { computerRemark, linesFor, pickLine } from './teasing.js';

/** The computer lets its checkers land before it speaks, and does not speak again at once. */
const COMPUTER_PAUSE = 900;
const COMPUTER_REST = 12_000;
/** The computer grows impatient after this long. */
const COMPUTER_PATIENCE = 25_000;

interface Said {
  readonly id: number;
  readonly line: string;
}

export interface Teasing {
  /** What each player is saying at the moment. */
  readonly said: Readonly<Record<Player, Said | null>>;
  /** Can this player tease now? null when the other one does not want to be teased. */
  readonly canSend: boolean | null;
  /** The lines that fit the moment. */
  readonly lines: readonly string[];
  readonly send: (line: string) => void;
}

/** Teasing between this player and the computer or an online friend. null when it is off, or there is nobody to tease. */
export function useTeasing({ match, seat, online }: Table, paused: boolean, waitedLong: boolean): Teasing | null {
  const { preferences } = useSettings();
  const wanted = preferences.teasing;
  const [said, setSaid] = useState<Teasing['said']>({ white: null, black: null });
  const lastId = useRef(0);

  const say = (player: Player, line: string) => {
    if (!findLine(line)) return;
    const id = ++lastId.current;
    setSaid((now) => ({ ...now, [player]: { id, line } }));
    if (player !== seat) announce({ sound: 'tease', pinnedAt: null }, preferences, 0);
  };
  // Each line goes away by itself, but waits for a phone that is not being looked at.
  useFade(said.white, () => setSaid((now) => ({ ...now, white: null })));
  useFade(said.black, () => setSaid((now) => ({ ...now, black: null })));

  // Online, the room knows who wants teasing, so nobody talks to a wall.
  const connected = online?.connected ?? false;
  const known = seat && online?.teasing ? online.teasing[seat] : wanted;
  useEffect(() => {
    if (connected && known !== wanted) online?.setTeasing(wanted);
  }, [connected, known, wanted]);

  const teased = online?.teased ?? null;
  const heard = useRef(teased);
  useEffect(() => {
    if (teased && teased !== heard.current && wanted && seat) say(opponentOf(seat), teased.line);
    heard.current = teased;
  }, [teased]);

  // The computer's side of it.
  const computer = seat && !online ? opponentOf(seat) : null;
  const before = useRef(match);
  const lastSaid = useRef<{ line: string | null; at: number }>({ line: null, at: 0 });
  const coming = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(coming.current), [computer, wanted]);
  useEffect(() => {
    const was: Match = before.current;
    before.current = match;
    if (!computer || !wanted || paused) return;
    const speak = (situation: NonNullable<ReturnType<typeof computerRemark>>) => {
      const line = pickLine(situation, lastSaid.current.line, Math.random);
      lastSaid.current = { line, at: Date.now() };
      say(computer, line);
    };
    const remark = was === match ? null : computerRemark(was, match, computer, Math.random);
    const rested = Date.now() - lastSaid.current.at > COMPUTER_REST;
    // A remark is still made when the person plays on at once.
    if (remark && (rested || remark === 'mother' || match.game?.outcome)) {
      clearTimeout(coming.current);
      coming.current = setTimeout(() => speak(remark), COMPUTER_PAUSE);
    }
    if (!match.game || match.game.outcome || match.game.player !== seat) return;
    const impatient = setTimeout(() => speak('slow'), COMPUTER_PATIENCE);
    return () => clearTimeout(impatient);
  }, [match, computer, wanted, paused]);

  if (!seat || !wanted || (online && !online.teasing)) return null;
  const welcome = !online?.teasing || online.teasing[opponentOf(seat)];
  return {
    said,
    canSend: welcome ? !said[seat] && (!online || (online.connected && online.opponentConnected)) : null,
    lines: linesFor(match, seat, waitedLong),
    send: (line) => {
      say(seat, line);
      online?.tease(line);
    },
  };
}

function useFade(said: Said | null, clear: () => void): void {
  useEffect(() => {
    if (!said) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (document.visibilityState === 'visible') timer ??= setTimeout(clear, TEASE_REST);
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, [said?.id]);
}
