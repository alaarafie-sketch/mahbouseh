import { type Board, type Move, type Player, opponentOf, pointAt } from '@mahbouseh/engine';

/** Seconds between the two checkers of a pair, as in the recordings. */
export const PAIR_GAP = 0.4;

type Step = Pick<Move, 'from' | 'to'>;

/** Two checkers going the same way, as on a double. */
export const isPair = (moves: readonly Step[]): boolean =>
  moves.length === 2 && moves[0]!.from === moves[1]!.from && moves[0]!.to === moves[1]!.to;

/**
 * How many of the coming moves to show at once: two when a pair can travel together, otherwise one.
 * A checker that pins, or leaves the board, always has its own moment.
 */
export function movesAtOnce(coming: readonly Step[], board: Board, player: Player): 1 | 2 {
  const next = coming.slice(0, 2);
  const to = next[0]?.to;
  if (!isPair(next) || to === undefined || to === 'off') return 1;
  return pointAt(board, to).owner === opponentOf(player) ? 1 : 2;
}
