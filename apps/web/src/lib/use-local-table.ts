import { useEffect, useMemo, useRef } from 'react';
import { type Level, situationOf } from '@mahbouseh/ai';
import { type Match, type MatchAction, type Move, type Player, applyAction, createMatch, mustPass } from '@mahbouseh/engine';
import { askComputer } from '../platform/computer.js';
import { rollDie, rollPair } from '../platform/dice.js';
import { PAIR_GAP, movesAtOnce } from './pairs.js';
import type { Table } from './table.js';

/** A match kept on this device, for two people or against the computer. */
export function useLocalTable(
  match: Match,
  /** The person's colour against the computer, or null when two people play. */
  seat: Player | null,
  onChange: (match: Match) => void,
  onLeave: () => void,
): Table {
  return useMemo(() => {
    const act = (...actions: MatchAction[]) => onChange(actions.reduce(applyAction, match));
    const player = match.game?.player ?? 'white';
    return {
      match,
      seat,
      ready: true,
      rollForStart: () => act({ type: 'opening-roll', white: rollDie(), black: rollDie() }),
      roll: () => act({ type: 'roll', player, dice: rollPair() }),
      play: (moves) => act(...moves.map(({ from, die }) => ({ type: 'move' as const, player, from, die }))),
      undo: () => act({ type: 'undo', player }),
      endTurn: () => act({ type: 'end-turn', player }),
      pass: () => act({ type: 'end-turn', player }),
      resign: () => act({ type: 'resign', player: seat ?? player }),
      goOn: () => (match.winner ? onChange(createMatch(match.rules)) : act({ type: 'next-game' })),
      leave: onLeave,
      online: null,
    };
  }, [match, seat, onChange, onLeave]);
}

/** Pauses in the computer's turn, so its play can be followed. */
const ROLL_DELAY = 700;
const MOVE_DELAY = 750;

/** Plays the computer's turns: roll, think, move one checker or a pair at a time, and finish. */
export function useComputer(table: Table, level: Level | null, paused: boolean): void {
  const plan = useRef<readonly Move[] | null>(null);
  /** How many checkers went last. A pair needs longer to land. */
  const moved = useRef(1);
  useEffect(() => {
    const { match, seat } = table;
    const { game } = match;
    if (!level || paused || !game || game.outcome || game.player === seat || mustPass(game)) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (delay: number, step: () => void) => (timer = setTimeout(step, delay));

    const playFrom = (moves: readonly Move[], at: number) => {
      moved.current = movesAtOnce(moves.slice(at), game.board, game.player);
      table.play(moves.slice(at, at + moved.current));
    };
    const played = game.turn?.moves.length ?? 0;
    if (!game.turn) {
      plan.current = null;
      later(ROLL_DELAY, table.roll);
    } else if (plan.current) {
      const moves = plan.current;
      later(MOVE_DELAY + (moved.current === 2 ? PAIR_GAP * 1000 : 0), () => (played < moves.length ? playFrom(moves, played) : table.endTurn()));
    } else if (played > 0) {
      // The page was closed halfway through its turn. Take it back and think again.
      table.undo();
    } else {
      const asked = Date.now();
      void askComputer(situationOf(game, match.score), level).then((moves) => {
        if (cancelled) return;
        later(Math.max(0, MOVE_DELAY - (Date.now() - asked)), () => {
          plan.current = moves;
          playFrom(moves, 0);
        });
      });
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [table, level, paused]);
}
