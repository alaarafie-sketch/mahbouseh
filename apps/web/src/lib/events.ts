import type { Board, Match, Move, Player } from '@mahbouseh/engine';
import { isPair } from './pairs.js';
import { type Sound, playSound } from '../platform/sound.js';
import { vibrate } from '../platform/vibration.js';

export interface Happening {
  readonly sound: Sound;
  /** The point where a checker has just been pinned. */
  readonly pinnedAt: number | null;
}

/**
 * What a player should hear and feel when the match changes from one state to the next.
 * null when nothing did, for example when the server confirms a move already shown.
 * `seat` is the player using this device, or null when two people share it.
 */
export function happeningBetween(before: Match, after: Match, seat: Player | null): Happening | null {
  const was = before.game;
  const is = after.game;
  const quiet = (sound: Sound): Happening => ({ sound, pinnedAt: null });
  if (!is) return null;
  if (!was || before.gameNumber !== after.gameNumber) return is.turn || was ? null : quiet('dice');
  if (is.outcome) {
    if (was.outcome) return null;
    const lost = is.outcome.kind === 'draw' || (seat !== null && is.outcome.winner !== seat);
    const last = is.outcome.resigned ? undefined : is.turn?.moves.at(-1);
    return { sound: lost ? 'lose' : 'win', pinnedAt: last ? happeningOf(last, was.board, is.board).pinnedAt : null };
  }
  if (is.player !== was.player) {
    // Only worth a sound when the turn comes to this device from someone else.
    return seat !== null && is.player === seat ? quiet('turn') : null;
  }
  if (is.turn && !was.turn) return quiet('dice');
  const played = is.turn?.moves.length ?? 0;
  const playedBefore = was.turn?.moves.length ?? 0;
  if (played === playedBefore) return null;
  return played > playedBefore ? happeningOfMoves(is.turn!.moves.slice(playedBefore), was.board, is.board) : quiet('move');
}

/** What one move sounds like. */
export function happeningOf({ to }: Pick<Move, 'to'>, before: Board, after: Board): Happening {
  if (to === 'off') return { sound: 'off', pinnedAt: null };
  const pins = after.points[to - 1]!.pinned && !before.points[to - 1]!.pinned;
  return pins ? { sound: 'pin', pinnedAt: to } : { sound: 'move', pinnedAt: null };
}

/** What moves shown at once sound like. */
export function happeningOfMoves(moves: readonly Move[], before: Board, after: Board): Happening {
  const happening = happeningOf(moves.at(-1)!, before, after);
  return happening.sound === 'move' && isPair(moves) ? { ...happening, sound: 'pair' } : happening;
}

const BUZZ: Partial<Record<Sound, number | number[]>> = {
  dice: [12, 30, 12, 40, 12],
  die: [12, 30, 12],
  move: 10,
  pair: [10, 390, 10],
  off: 10,
  pin: [70, 40, 100, 40, 30],
  turn: [25, 60, 25],
  nudge: [80, 80, 80, 80, 80, 160, 200],
  tease: [20, 50, 20],
  win: [40, 60, 40, 60, 120],
  lose: 120,
};

export function announce({ sound }: Happening, wanted: { sound: boolean; vibration: boolean }, delay: number): void {
  if (wanted.sound) playSound(sound, delay);
  const buzz = BUZZ[sound];
  if (wanted.vibration && buzz !== undefined) vibrate(buzz);
}
