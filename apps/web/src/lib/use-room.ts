import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { opponentOf } from '@mahbouseh/engine';
import type { Intent } from '@mahbouseh/room';
import { openRoomSocket } from '../platform/server.js';
import { RoomConnection, type RoomSnapshot } from './room-connection.js';
import type { SavedSeat } from './seats.js';
import type { Table } from './table.js';

const CONNECTING: RoomSnapshot = { connected: false, refused: null, view: null, waiting: false, nudges: 0, teased: null };

export interface RoomSession {
  readonly snapshot: RoomSnapshot;
  readonly send: (intent: Intent) => void;
  readonly nudge: () => void;
  readonly tease: (line: string) => void;
  readonly setTeasing: (on: boolean) => void;
  /** Connects again after the seat was taken over by another tab. */
  readonly reopen: () => void;
}

/** Keeps this device connected to a room for as long as the component is shown. */
export function useRoom({ code, token }: SavedSeat, name: string | undefined): RoomSession {
  const [snapshot, setSnapshot] = useState(CONNECTING);
  const connection = useRef<RoomConnection | null>(null);
  const firstName = useRef(name);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    setSnapshot(CONNECTING);
    const room = new RoomConnection({ open: () => openRoomSocket(code), token, name: firstName.current, onChange: setSnapshot });
    connection.current = room;
    // A locked phone or a lost signal: check the line the moment we are back.
    const check = () => {
      if (document.visibilityState === 'visible') room.check();
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    window.addEventListener('pageshow', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
      window.removeEventListener('pageshow', check);
      room.close();
    };
  }, [code, token, opened]);
  const send = useCallback((intent: Intent) => connection.current?.send(intent), []);
  const nudge = useCallback(() => connection.current?.nudge(), []);
  const tease = useCallback((line: string) => connection.current?.tease(line), []);
  const setTeasing = useCallback((on: boolean) => connection.current?.setTeasing(on), []);
  const reopen = useCallback(() => setOpened((count) => count + 1), []);
  return { snapshot, send, nudge, tease, setTeasing, reopen };
}

/** Turns a joined room into something the game screen can use. */
export function useOnlineTable({ snapshot, send, nudge, tease, setTeasing }: RoomSession, onLeave: () => void): Table | null {
  return useMemo(() => {
    const { view, connected, waiting } = snapshot;
    if (!view) return null;
    const { match, you } = view;
    return {
      match,
      seat: you,
      ready: connected && !waiting,
      rollForStart: () => send({ type: 'roll' }),
      roll: () => send({ type: 'roll' }),
      play: (moves) => send({ type: 'move', moves: moves.map(({ from, die }) => ({ from, die })) }),
      undo: () => send({ type: 'undo' }),
      endTurn: () => send({ type: 'end-turn' }),
      pass: () => send({ type: 'pass' }),
      resign: () => send({ type: 'resign', game: match.gameNumber }),
      goOn: () => send({ type: 'ready', game: match.gameNumber }),
      leave: onLeave,
      online: {
        connected,
        opponentConnected: view.online[opponentOf(you)],
        opening: view.opening,
        goingOn: view.ready,
        nudges: snapshot.nudges,
        nudge,
        teasing: view.teasing ?? null,
        teased: snapshot.teased,
        tease,
        setTeasing,
      },
    };
  }, [snapshot, send, nudge, tease, setTeasing, onLeave]);
}
