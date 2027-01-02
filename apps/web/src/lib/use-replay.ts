import { useEffect, useMemo, useState } from 'react';
import { type Board, type Match, type Player, type Turn, applyToBoard, opponentOf } from '@mahbouseh/engine';
import type { Preferences } from './saved.js';
import type { Travel } from '../components/Board.js';
import { PAIR_GAP, movesAtOnce } from './pairs.js';
import { announce, happeningOfMoves } from './events.js';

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

/** How many moves have been made at each step of the replay. A pair takes one step. */
export function stepsOf(turn: Turn, player: Player, boards: readonly Board[]): number[] {
  const steps = [0];
  for (let made = 0; made < turn.moves.length; ) {
    made += movesAtOnce(turn.moves.slice(made), boards[made]!, player);
    steps.push(made);
  }
  return steps;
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

  const steps = useMemo(() => (lastTurn ? stepsOf(lastTurn, player, boards) : []), [lastTurn, player, boards]);
  const made = step === null ? 0 : (steps[step] ?? 0);
  const madeBefore = step ? steps[step - 1]! : 0;
  const moves = lastTurn?.moves.slice(madeBefore, made) ?? [];
  const happening = moves.length > 0 ? happeningOfMoves(moves, boards[madeBefore]!, boards[made]!) : null;

  useEffect(() => {
    if (step === null || !lastTurn) return;
    if (happening) announce(happening, preferences, landing);
    const delay = lastTurn.moves.length === 0 ? NOTHING : step === 0 ? BEFORE : EACH + (moves.length === 2 ? PAIR_GAP * 1000 : 0);
    const timer = setTimeout(
      () => setState((now) => now && (step < steps.length - 1 ? { ...now, step: step + 1 } : null)),
      delay,
    );
    return () => clearTimeout(timer);
    // Each step plays once, whatever else changes meanwhile.
  }, [step, run]);

  const move = moves[0];
  return {
    available: lastTurn !== undefined,
    start: () => setState({ match, run: run + 1, step: 0 }),
    stop: () => setState(null),
    frame:
      step === null || !lastTurn
        ? null
        : {
            board: boards[made]!,
            player,
            turn: { ...lastTurn, moves: lastTurn.moves.slice(0, made) },
            travel: move ? { id: REPLAY_IDS + run * 10 + step, from: move.from, to: move.to, stones: moves.length === 2 ? 2 : 1 } : null,
            burst: happening?.pinnedAt ?? null,
          },
  };
}
