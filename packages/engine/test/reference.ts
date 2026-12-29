/**
 * A second, deliberately simple reading of the rules, used only to check the engine.
 * It shares no code with it: it lists every complete turn by brute force and filters them.
 * Positions are seen from the mover's side as a distance to bearing off (24 = own start).
 */
import type { Game } from '../src/index.js';

interface Side {
  /** Own checkers free to move, own checkers trapped, and opposing checkers, by distance. */
  mine: number[];
  mineTrapped: boolean[];
  theirs: number[];
  theirsTrapped: boolean[];
}
type Step = { distance: number; die: number };

function sideOf(game: Game): Side {
  const side: Side = {
    mine: Array(25).fill(0),
    mineTrapped: Array(25).fill(false),
    theirs: Array(25).fill(0),
    theirsTrapped: Array(25).fill(false),
  };
  game.board.points.forEach((point, index) => {
    const distance = game.player === 'white' ? index + 1 : 24 - index;
    if (point.owner === game.player) {
      side.mine[distance] = point.count;
      side.theirsTrapped[distance] = point.pinned;
    } else if (point.owner) {
      side.theirs[distance] = point.count;
      side.mineTrapped[distance] = point.pinned;
    }
  });
  return side;
}

function tryStep(side: Side, { distance, die }: Step): Side | null {
  if (!side.mine[distance]) return null;
  const next: Side = {
    mine: side.mine.slice(),
    mineTrapped: side.mineTrapped.slice(),
    theirs: side.theirs.slice(),
    theirsTrapped: side.theirsTrapped.slice(),
  };
  const target = distance - die;
  if (target <= 0) {
    for (let d = 1; d <= 24; d++) {
      const occupied = side.mine[d]! > 0 || side.mineTrapped[d];
      if (occupied && d > 6) return null;
      if (occupied && target < 0 && d > distance) return null;
    }
  } else {
    if (side.theirs[target]! >= 2) return null;
    if (side.theirs[target] === 1) {
      if (side.mineTrapped[target]) return null;
      next.theirs[target] = 0;
      next.theirsTrapped[target] = true;
    }
    next.mine[target]!++;
  }
  next.mine[distance]!--;
  if (next.mine[distance] === 0 && next.theirsTrapped[distance]) {
    next.theirsTrapped[distance] = false;
    next.theirs[distance] = 1;
  }
  return next;
}

function gameOver(side: Side, immediate: boolean): boolean {
  if (side.mine.every((n) => n === 0) && side.mineTrapped.every((t) => !t)) return true;
  // The opponent's start is my distance 1, and mine is 24.
  if (!side.theirsTrapped[1]) return false;
  return immediate || side.mineTrapped[24]! || side.mine[24] === 0;
}

/** The legal first moves of a turn as "distance:die", sorted. */
export function referenceMoves(game: Game): string[] {
  const [a, b] = game.turn!.dice;
  const orders = a === b ? [[a, a, a, a]] : [[a, b], [b, a]];
  const immediate = game.rules.motherPinnedWhileAtRisk === 'win-immediately';
  const turns: { steps: Step[]; wins: boolean }[] = [];

  const explore = (side: Side, dice: number[], steps: Step[]) => {
    let stuck = true;
    if (dice.length > 0) {
      for (let distance = 1; distance <= 24; distance++) {
        const step = { distance, die: dice[0]! };
        const next = tryStep(side, step);
        if (!next) continue;
        stuck = false;
        if (gameOver(next, immediate)) turns.push({ steps: [...steps, step], wins: true });
        else explore(next, dice.slice(1), [...steps, step]);
      }
    }
    if (stuck && steps.length > 0) turns.push({ steps, wins: false });
  };
  for (const order of orders) explore(sideOf(game), order, []);

  const longest = Math.max(0, ...turns.map((turn) => turn.steps.length));
  let allowed = turns.filter((turn) => turn.wins || turn.steps.length === longest);
  if (longest === 1 && a !== b) {
    const highest = Math.max(...turns.map((turn) => turn.steps[0]!.die));
    allowed = allowed.filter((turn) => turn.wins || turn.steps[0]!.die === highest);
  }
  return [...new Set(allowed.map(({ steps }) => `${steps[0]!.distance}:${steps[0]!.die}`))].sort();
}
