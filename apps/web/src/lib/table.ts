import { isPair } from './pairs.js';
import type { Move, Match, Player, Die } from '@mahbouseh/engine';

/**
 * What the game screen needs from a match, wherever it is played: on this device, against the
 * computer, or online.
 */
export interface Table {
  readonly match: Match;
  /** The player using this device, or null when two people share it. */
  readonly seat: Player | null;
  /** False while nothing can be done, for example with no connection. */
  readonly ready: boolean;
  /** The first roll of the match. Online, each player rolls their own die. */
  readonly rollForStart: () => void;
  readonly roll: () => void;
  readonly play: (moves: readonly Pick<Move, 'from' | 'die'>[]) => void;
  readonly undo: () => void;
  readonly endTurn: () => void;
  /** Ends a turn that has nothing to play. */
  readonly pass: () => void;
  readonly resign: () => void;
  /** The next game, or a rematch when the match is over. */
  readonly goOn: () => void;
  /** Back to the first screen for a different match. */
  readonly leave: () => void;
  readonly online: OnlineDetails | null;
}

export interface OnlineDetails {
  readonly connected: boolean;
  readonly opponentConnected: boolean;
  readonly opening: Readonly<Record<Player, Die | null>>;
  /** Who has asked to go on after the game. */
  readonly goingOn: Readonly<Record<Player, boolean>>;
  /** Counts the reminders from the opponent. */
  readonly nudges: number;
  /** Reminds the opponent that it is their turn. */
  readonly nudge: () => void;
  /** Who wants teasing, or null when the server does not know about it yet. */
  readonly teasing: Readonly<Record<Player, boolean>> | null;
  /** The last line from the opponent. A new object each time. */
  readonly teased: { readonly line: string } | null;
  readonly tease: (line: string) => void;
  readonly setTeasing: (on: boolean) => void;
}

/**
 * The move that was just added to a turn, to show it travelling. Several steps of one checker
 * count as one journey, and so does a pair of checkers. null when nothing was added, for example after an undo.
 */
export function latestTravel(
  before: Match,
  after: Match,
): { readonly player: Player; readonly id: number; readonly path: { from: number; to: number | 'off'; stones: 1 | 2 } } | null {
  const moves = after.game?.turn?.moves ?? [];
  const sameTurn = before.gameNumber === after.gameNumber && before.game?.player === after.game?.player;
  const seen = sameTurn ? (before.game?.turn?.moves.length ?? 0) : 0;
  const last = moves.at(-1);
  if (!last || moves.length <= seen) return null;
  let first = moves.length - 1;
  while (first > seen && moves[first - 1]!.to === moves[first]!.from) first--;
  return { player: after.game!.player, id: moves.length, path: { from: moves[first]!.from, to: last.to, stones: isPair(moves.slice(seen)) ? 2 : 1 } };
}
