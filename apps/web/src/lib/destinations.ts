import { type Game, type Move, legalMoves, playMove } from '@mahbouseh/engine';

export interface Destination {
  readonly to: number | 'off';
  /** The moves that take the checker there: one, or several when it uses more than one die. */
  readonly moves: readonly Move[];
}

/**
 * Everywhere one checker can go this turn, including by using several dice in a row.
 * Fewest dice come first, then the smaller die, so bearing off never wastes a high roll.
 */
export function destinationsFrom(game: Game, from: number): Destination[] {
  const found = new Map<number | 'off', Destination>();
  let paths: { game: Game; at: number; moves: Move[] }[] = [{ game, at: from, moves: [] }];
  while (paths.length > 0) {
    const longer: typeof paths = [];
    for (const path of paths) {
      const steps = legalMoves(path.game)
        .filter((move) => move.from === path.at)
        .sort((a, b) => a.die - b.die);
      for (const move of steps) {
        const moves = [...path.moves, move];
        if (!found.has(move.to)) found.set(move.to, { to: move.to, moves });
        const next = playMove(path.game, move);
        if (move.to !== 'off' && !next.outcome) longer.push({ game: next, at: move.to, moves });
      }
    }
    paths = longer;
  }
  return [...found.values()];
}
