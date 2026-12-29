import { useEffect, useMemo, useState } from 'react';
import { type Board, type Match, type Player, type Turn, applyToBoard, opponentOf } from '@mahbouseh/engine';
import type { Preferences } from './saved.js';
import type { Travel } from '../components/Board.js';
import { announce, happeningOf } from './events.js';

/** Time to look at the board as it was, after each move, and at the end. */
const BEFORE = 700;
const EACH = 900;
/** A turn with nothing to play only shows its dice. */
const NOTHING = 2200;
/** Sets these journeys apart from those of the real game. */
const REPLAY_IDS = 1_000_000;

export interface Replay {
  /** Is there a turn to show? */
  readonly available: boolean;
  readonly start: () => void;
  readonly stop: () => void;
  /** What to show now, or null when not replaying. */
  readonly frame: {
    readonly board: Board;
    readonly player: Player;
    /** The turn as far as it has been shown. */
    readonly turn: Turn;
    readonly travel: Travel | null;
    readonly burst: number | null;
  } | null;
}

/** The board before a turn, and after each of its moves. */
export function boardsOf(turn: Turn, player: Player): Board[] {
  const boards = [turn.boardBefore];
  for (const move of turn.moves) boards.push(applyToBoard(boards.at(-1)!, player, move));
  return boards;
}

/** Plays the last finished turn again. Only the picture changes: the match itself is not touched. */
export function useReplay(match: Match, landing: number, preferences: Preferences): Replay {
  const { game } = match;
  const lastTurn = game && !game.outcome ? game.lastTurn : undefined;
  const player = game ? opponentOf(game.player) : 'white';
  const [state, setState] = useState<{ match: Match; run: number; step: number } | null>(null);
  // Anything new in the match ends the replay.
  const step = state?.match === match ? state.step : null;
  const run = state?.run ?? 0;
  const boards = useMemo(() => (lastTurn ? boardsOf(lastTurn, player) : []), [lastTurn, player]);

  useEffect(() => {
    if (step === null || !lastTurn) return;
    const move = lastTurn.moves[step - 1];
    if (move) announce(happeningOf(move, boards[step - 1]!, boards[step]!), preferences, landing);
    const delay = lastTurn.moves.length === 0 ? NOTHING : step === 0 ? BEFORE : EACH;
    const timer = setTimeout(
      () => setState((now) => now && (step < lastTurn.moves.length ? { ...now, step: step + 1 } : null)),
      delay,
    );
    return () => clearTimeout(timer);
    // Each step plays once, whatever else changes meanwhile.
  }, [step, run]);

  const move = step ? lastTurn?.moves[step - 1] : undefined;
  return {
    available: lastTurn !== undefined,
    start: () => setState({ match, run: run + 1, step: 0 }),
    stop: () => setState(null),
    frame:
      step === null || !lastTurn
        ? null
        : {
            board: boards[step]!,
            player,
            turn: { ...lastTurn, moves: lastTurn.moves.slice(0, step) },
            travel: move ? { id: REPLAY_IDS + run * 10 + step, from: move.from, to: move.to } : null,
            burst: move ? happeningOf(move, boards[step - 1]!, boards[step]!).pinnedAt : null,
          },
  };
}
