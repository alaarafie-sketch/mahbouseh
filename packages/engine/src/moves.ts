import {
  type Board,
  CHECKERS_PER_PLAYER,
  EMPTY_POINT,
  POINT_COUNT,
  type Player,
  type Point,
  canBearOff,
  checkersOn,
  isMotherPinned,
  opponentOf,
  pointAt,
  startPointOf,
} from './board.js';
import type { HouseRules } from './rules.js';

export type Die = 1 | 2 | 3 | 4 | 5 | 6;
export type Dice = readonly [Die, Die];

/** One checker moved with one die. `from` and `die` are enough to identify it. */
export interface Move {
  readonly from: number;
  readonly to: number | 'off';
  readonly die: Die;
}

export type WinType = 'normal' | 'mars' | 'mother';
export type Ending =
  | { readonly kind: 'win'; readonly winner: Player; readonly winType: WinType }
  | { readonly kind: 'draw' };

export const isDie = (value: unknown): value is Die =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 6;

/** The dice a roll gives to play: a double is played four times. */
export const expandDice = ([a, b]: Dice): readonly Die[] => (a === b ? [a, a, a, a] : [a, b]);

export function canLandOn(board: Board, player: Player, point: number): boolean {
  const { owner, count, pinned } = pointAt(board, point);
  return owner === null || owner === player || (count === 1 && !pinned);
}

/** Every move one die allows, before considering the duty to use as many dice as possible. */
export function movesForDie(board: Board, player: Player, die: Die): Move[] {
  const moves: Move[] = [];
  const bearingOff = canBearOff(board, player);
  let checkerFurtherBack = false;
  // Walk from the furthest point back to the nearest, so "further back" is known as we go.
  for (let distance = POINT_COUNT; distance >= 1; distance--) {
    const from = player === 'white' ? distance : POINT_COUNT + 1 - distance;
    if (pointAt(board, from).owner === player) {
      if (distance > die) {
        const to = player === 'white' ? from - die : from + die;
        if (canLandOn(board, player, to)) moves.push({ from, to, die });
      } else if (bearingOff && (distance === die || !checkerFurtherBack)) {
        moves.push({ from, to: 'off', die });
      }
    }
    // checkersOn counts a pinned checker too, so it also blocks the use of a higher roll.
    if (checkersOn(board, player, from) > 0) checkerFurtherBack = true;
  }
  return moves;
}

/** Applies a move already known to be legal. Returns a new board. */
export function applyToBoard(board: Board, player: Player, move: Move): Board {
  const points = board.points.slice();
  points[move.from - 1] = withoutTopChecker(pointAt(board, move.from), player);
  if (move.to === 'off') {
    return { points, off: { ...board.off, [player]: board.off[player] + 1 } };
  }
  const target = pointAt(board, move.to);
  points[move.to - 1] =
    target.owner === player
      ? { ...target, count: target.count + 1 }
      : { owner: player, count: 1, pinned: target.owner !== null };
  return { points, off: board.off };
}

function withoutTopChecker(point: Point, player: Player): Point {
  if (point.owner !== player) throw new Error(`${player} has no movable checker there`);
  if (point.count > 1) return { ...point, count: point.count - 1 };
  // The last checker on top has left, so a pinned checker goes free.
  return point.pinned ? { owner: opponentOf(player), count: 1, pinned: false } : EMPTY_POINT;
}

/** Has the game ended, given that `mover` has just moved? */
export function findEnding(board: Board, mover: Player, rules: HouseRules): Ending | null {
  const opponent = opponentOf(mover);
  if (board.off[mover] === CHECKERS_PER_PLAYER) {
    return { kind: 'win', winner: mover, winType: board.off[opponent] === 0 ? 'mars' : 'normal' };
  }
  if (isMotherPinned(board, opponent)) {
    const motherWin: Ending = { kind: 'win', winner: mover, winType: 'mother' };
    if (rules.motherPinnedWhileAtRisk === 'win-immediately') return motherWin;
    if (isMotherPinned(board, mover)) return { kind: 'draw' };
    if (checkersOn(board, mover, startPointOf(mover)) === 0) return motherWin;
  }
  return null;
}

/** What can still be achieved from a position with some dice left. */
interface Outlook {
  /** The most dice that can still be played. */
  readonly maxDice: number;
  /** Can the game be ended this turn? */
  readonly canEnd: boolean;
}

function look(
  board: Board,
  player: Player,
  dice: readonly Die[],
  rules: HouseRules,
  seen: Map<string, Outlook>,
): Outlook {
  if (dice.length === 0) return { maxDice: 0, canEnd: false };
  // Remembering positions only pays off when there is more to search below them.
  const key = dice.length > 1 ? `${dice.join('')}|${boardKey(board)}` : null;
  const known = key === null ? undefined : seen.get(key);
  if (known) return known;

  let maxDice = 0;
  let canEnd = false;
  for (const die of new Set(dice)) {
    const rest = withoutDie(dice, die);
    for (const move of movesForDie(board, player, die)) {
      const next = applyToBoard(board, player, move);
      if (findEnding(next, player, rules)) {
        canEnd = true;
        maxDice = Math.max(maxDice, 1);
      } else {
        const outlook = look(next, player, rest, rules, seen);
        canEnd ||= outlook.canEnd;
        maxDice = Math.max(maxDice, 1 + outlook.maxDice);
      }
    }
  }
  const result = { maxDice, canEnd };
  if (key !== null) seen.set(key, result);
  return result;
}

/** A compact key: one character per point. Borne-off counts follow from the rest. */
function boardKey(board: Board): string {
  let key = '';
  for (const { owner, count, pinned } of board.points) {
    key += String.fromCharCode(count * 4 + (owner === 'white' ? 2 : 0) + (pinned ? 1 : 0));
  }
  return key;
}

export function withoutDie(dice: readonly Die[], die: Die): readonly Die[] {
  const index = dice.indexOf(die);
  if (index < 0) throw new Error(`Die ${die} is not available`);
  return dice.filter((_, i) => i !== index);
}

/** How many dice the player is obliged to use this turn, worked out once when they roll. */
export const maxPlayableDice = (
  board: Board,
  player: Player,
  dice: readonly Die[],
  rules: HouseRules,
): number => look(board, player, dice, rules, new Map()).maxDice;

/**
 * The legal next moves. A move is legal when either:
 *  - it ends the game, or can still lead to ending it this turn, or
 *  - it still allows `diceToUse` dice to be played, using the higher die if only one can be.
 *
 * `diceToUse` is the number still owed out of maxPlayableDice() for the whole turn, so a
 * player cannot begin a short winning sequence and then stop halfway.
 */
export function legalNextMoves(
  board: Board,
  player: Player,
  dice: readonly Die[],
  diceToUse: number,
  rules: HouseRules,
): Move[] {
  const seen = new Map<string, Outlook>();
  const finishing: Move[] = [];
  const ordinary: Move[] = [];
  for (const die of [...new Set(dice)].sort((a, b) => b - a)) {
    const rest = withoutDie(dice, die);
    for (const move of movesForDie(board, player, die)) {
      const next = applyToBoard(board, player, move);
      if (findEnding(next, player, rules)) {
        finishing.push(move);
        continue;
      }
      const outlook = look(next, player, rest, rules, seen);
      if (outlook.canEnd) finishing.push(move);
      else if (1 + outlook.maxDice >= diceToUse) ordinary.push(move);
    }
  }
  // Two different dice left but only one can be used: it must be the higher playable one.
  const onlyOne = diceToUse === 1 && dice.length === 2 && dice[0] !== dice[1];
  const all = [...finishing, ...ordinary];
  if (!onlyOne || all.length === 0) return all;
  const highest = Math.max(...all.map((move) => move.die));
  return [...finishing, ...ordinary.filter((move) => move.die === highest)];
}


/** A complete turn: the moves in order, the board they lead to, and the ending if there is one. */
export interface FullTurn {
  readonly moves: readonly Move[];
  readonly board: Board;
  readonly ending: Ending | null;
}

/**
 * Every legal way to play a whole roll, listed once per resulting board. It follows the same
 * rules as legalNextMoves(), but is much faster when the whole turn is wanted at once, as it
 * is for the computer opponent. Empty when there is nothing to play.
 */
export function legalTurns(board: Board, player: Player, dice: Dice, rules: HouseRules): FullTurn[] {
  const [a, b] = dice;
  const orders = a === b ? [[a, a, a, a]] : a > b ? [[a, b], [b, a]] : [[b, a], [a, b]];
  const endings = new Map<string, FullTurn>();
  /** Unfinished positions by number of dice used, in the order found: higher die first. */
  const byDepth: Map<string, FullTurn>[] = [];
  let longestEnding = 0;

  for (const order of orders) {
    let layer: FullTurn[] = [{ moves: [], board, ending: null }];
    for (const [depth, die] of order.entries()) {
      const found = (byDepth[depth] ??= new Map());
      const next: FullTurn[] = [];
      const seen = new Set<string>();
      for (const from of layer) {
        for (const move of movesForDie(from.board, player, die)) {
          const reached = applyToBoard(from.board, player, move);
          const key = boardKey(reached);
          if (seen.has(key)) continue;
          seen.add(key);
          const ending = findEnding(reached, player, rules);
          const turn: FullTurn = { moves: [...from.moves, move], board: reached, ending };
          if (ending) {
            longestEnding = Math.max(longestEnding, depth + 1);
            if (!endings.has(key)) endings.set(key, turn);
          } else {
            next.push(turn);
            if (!found.has(key)) found.set(key, turn);
          }
        }
      }
      if (next.length === 0) break;
      layer = next;
    }
  }

  let longest = byDepth.length;
  while (longest > 0 && byDepth[longest - 1]!.size === 0) longest--;
  let unfinished = longest > 0 && longest >= longestEnding ? [...byDepth[longest - 1]!.values()] : [];
  if (longest === 1 && a !== b) {
    // Only one die can be used, so it must be the higher playable one.
    const all = [...unfinished, ...endings.values()];
    const highest = Math.max(...all.map((turn) => turn.moves[0]!.die));
    unfinished = unfinished.filter((turn) => turn.moves[0]!.die === highest);
  }
  return [...endings.values(), ...unfinished];
}
