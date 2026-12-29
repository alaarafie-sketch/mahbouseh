import { RuleError } from './errors.js';

export type Player = 'white' | 'black';

export const POINT_COUNT = 24;
export const CHECKERS_PER_PLAYER = 15;
export const HOME_SIZE = 6;

/**
 * One point. `owner` controls it with `count` checkers.
 * `pinned` means one checker of the other player is trapped underneath.
 */
export type Point =
  | { readonly owner: null; readonly count: 0; readonly pinned: false }
  | { readonly owner: Player; readonly count: number; readonly pinned: boolean };

export interface Board {
  /** Index 0 is point 1, index 23 is point 24. Use pointAt() to read by number. */
  readonly points: readonly Point[];
  readonly off: Readonly<Record<Player, number>>;
}

export const EMPTY_POINT: Point = { owner: null, count: 0, pinned: false };

export const opponentOf = (player: Player): Player => (player === 'white' ? 'black' : 'white');

/** The point where all of a player's checkers begin: 24 for White, 1 for Black. */
export const startPointOf = (player: Player): number => (player === 'white' ? POINT_COUNT : 1);

/** Pips needed to bear off a checker from this point. */
export const distanceToOff = (player: Player, point: number): number =>
  player === 'white' ? point : POINT_COUNT + 1 - point;

export const isHome = (player: Player, point: number): boolean =>
  distanceToOff(player, point) <= HOME_SIZE;

export function pointAt(board: Board, point: number): Point {
  const found = board.points[point - 1];
  if (!found) throw new RangeError(`Point ${point} is not on the board`);
  return found;
}

/** A player's checkers on a point, including one that is pinned there. */
export function checkersOn(board: Board, player: Player, point: number): number {
  const { owner, count, pinned } = pointAt(board, point);
  if (owner === player) return count;
  return owner !== null && pinned ? 1 : 0;
}

/** Is this player's own checker trapped on this point? */
export function isPinnedOn(board: Board, player: Player, point: number): boolean {
  const { owner, pinned } = pointAt(board, point);
  return pinned && owner === opponentOf(player);
}

/**
 * Is this player's mother (الأم) pinned? Only a lone checker can be pinned, and none ever
 * returns to the start, so a checker pinned there is always the last one left.
 */
export const isMotherPinned = (board: Board, player: Player): boolean =>
  isPinnedOn(board, player, startPointOf(player));

export function raceDistance(board: Board, player: Player): number {
  let total = 0;
  for (let point = 1; point <= POINT_COUNT; point++) {
    total += checkersOn(board, player, point) * distanceToOff(player, point);
  }
  return total;
}

/** A player may bear off once every remaining checker, pinned ones included, is at home. */
export function canBearOff(board: Board, player: Player): boolean {
  for (let point = 1; point <= POINT_COUNT; point++) {
    if (!isHome(player, point) && checkersOn(board, player, point) > 0) return false;
  }
  return true;
}

export function initialBoard(): Board {
  return createBoard({
    white: { [startPointOf('white')]: CHECKERS_PER_PLAYER },
    black: { [startPointOf('black')]: CHECKERS_PER_PLAYER },
  });
}

export interface BoardSetup {
  /** Checkers by point number. Checkers not listed count as borne off. */
  readonly white: Readonly<Record<number, number>>;
  readonly black: Readonly<Record<number, number>>;
  /** Who is on top, for each point holding both colours. */
  readonly onTop?: Readonly<Record<number, Player>>;
}

/** Builds and validates any position. Useful for tests, puzzles and the how-to-play page. */
export function createBoard(setup: BoardSetup): Board {
  for (const key of [...Object.keys(setup.white), ...Object.keys(setup.black)]) {
    const point = Number(key);
    if (!Number.isInteger(point) || point < 1 || point > POINT_COUNT) {
      throw new RuleError('invalid-board', `Point ${key} is not on the board`);
    }
  }
  const points: Point[] = [];
  const placed: Record<Player, number> = { white: 0, black: 0 };
  for (let n = 1; n <= POINT_COUNT; n++) {
    const counts: Record<Player, number> = { white: setup.white[n] ?? 0, black: setup.black[n] ?? 0 };
    placed.white += counts.white;
    placed.black += counts.black;
    if (counts.white > 0 && counts.black > 0) {
      const owner = setup.onTop?.[n];
      if (!owner) throw new RuleError('invalid-board', `Point ${n} holds both colours: say who is on top`);
      if (counts[opponentOf(owner)] !== 1) {
        throw new RuleError('invalid-board', `Point ${n} has more than one pinned checker`);
      }
      points.push({ owner, count: counts[owner], pinned: true });
    } else if (counts.white > 0 || counts.black > 0) {
      const owner: Player = counts.white > 0 ? 'white' : 'black';
      points.push({ owner, count: counts[owner], pinned: false });
    } else {
      points.push(EMPTY_POINT);
    }
  }
  const board: Board = {
    points,
    off: { white: CHECKERS_PER_PLAYER - placed.white, black: CHECKERS_PER_PLAYER - placed.black },
  };
  const problem = findBoardProblem(board);
  if (problem) throw new RuleError('invalid-board', problem);
  return board;
}

/** Describes what is wrong with a board, or returns null when it is sound. */
export function findBoardProblem(board: Board): string | null {
  if (board.points.length !== POINT_COUNT) return `Board has ${board.points.length} points`;
  for (const [index, { owner, count, pinned }] of board.points.entries()) {
    if (!Number.isInteger(count) || count < 0) return `Point ${index + 1} has an invalid count`;
    if ((owner === null) !== (count === 0)) return `Point ${index + 1} has an owner mismatch`;
    if (pinned && owner === null) return `Point ${index + 1} has a pinned checker with nothing on top`;
  }
  for (const player of ['white', 'black'] as const) {
    const off = board.off[player];
    if (!Number.isInteger(off) || off < 0) return `${player} has an invalid borne-off count`;
    let total = off;
    for (let point = 1; point <= POINT_COUNT; point++) total += checkersOn(board, player, point);
    if (total !== CHECKERS_PER_PLAYER) return `${player} has ${total} checkers`;
  }
  return null;
}
