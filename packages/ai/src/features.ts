import {
  type Board,
  type Player,
  HOME_SIZE,
  POINT_COUNT,
  canBearOff,
  isMotherPinned,
  opponentOf,
} from '@mahbouseh/engine';

/**
 * Turns a position into numbers the network can weigh. Everything is seen from the player who
 * has just moved, with the opponent about to roll. Both players use the same layout, measured
 * in their own distance from bearing off, so nothing depends on colour.
 */
const PER_POINT = 4;
const PER_SIDE = POINT_COUNT * PER_POINT + 14;
export const FEATURE_COUNT = PER_SIDE * 2;

/** For each of the 21 rolls, the distances it can cover (as bits) and how often it comes up. */
const ROLL_REACH: { mask: number; chance: number }[] = [];
for (let a = 1; a <= 6; a++) {
  for (let b = a; b <= 6; b++) {
    const reach = a === b ? [a, 2 * a, 3 * a, 4 * a] : [a, b, a + b];
    ROLL_REACH.push({
      mask: reach.reduce((mask, distance) => mask | (1 << distance), 0),
      chance: (a === b ? 1 : 2) / 36,
    });
  }
}

/** The chance that a checker is within reach of one roll, ignoring points blocked on the way. */
function chanceInReach(attackers: number): number {
  let chance = 0;
  for (const roll of ROLL_REACH) if (attackers & roll.mask) chance += roll.chance;
  return chance;
}

export function encode(board: Board, justMoved: Player, out: Float64Array): Float64Array {
  out.fill(0);
  encodeSide(board, justMoved, out, 0);
  encodeSide(board, opponentOf(justMoved), out, PER_SIDE);
  return out;
}

function encodeSide(board: Board, player: Player, out: Float64Array, start: number): void {
  let race = 0;
  let pinnedCount = 0;
  let pinnedWeight = 0;
  let exposedTotal = 0;
  let exposedWorst = 0;
  let motherExposed = 0;
  let run = 0;
  let longestRun = 0;
  let atStart = 0;
  let atHome = 0;
  /** The opponent's furthest-back free checker, in this player's distances. */
  let opponentRear = 0;

  for (let distance = 1; distance <= POINT_COUNT; distance++) {
    const { owner, count, pinned } = pointFor(board, player, distance);
    const slot = start + (distance - 1) * PER_POINT;
    if (owner === player) {
      out[slot] = 1;
      if (count > 1) out[slot + 1] = 1;
      if (count > 2) out[slot + 2] = (count - 2) / 4;
      race += count * distance;
      if (distance === POINT_COUNT) atStart = count;
      if (distance <= HOME_SIZE) atHome += count;
      if (count > 1 || pinned) longestRun = Math.max(longestRun, ++run);
      else run = 0;
      if (count === 1 && !pinned) {
        const chance = chanceInReach(attackersOf(board, player, distance));
        const cost = (chance * distance) / POINT_COUNT;
        exposedTotal += cost;
        exposedWorst = Math.max(exposedWorst, cost);
        if (distance === POINT_COUNT) motherExposed = chance;
      }
    } else {
      run = 0;
      if (owner !== null) {
        if (opponentRear === 0) opponentRear = distance;
        if (pinned) {
          out[slot + 3] = 1;
          race += distance;
          pinnedCount++;
          pinnedWeight += distance / POINT_COUNT;
          if (distance === POINT_COUNT) atStart = 1;
          if (distance <= HOME_SIZE) atHome++;
        }
      }
    }
  }

  // Points this player blocks in the six in front of the opponent's rearmost free checker.
  let blockade = 0;
  if (opponentRear > 0) {
    for (let step = 1; step <= 6 && opponentRear + step <= POINT_COUNT; step++) {
      const { owner, count, pinned } = pointFor(board, player, opponentRear + step);
      if (owner === player && (count > 1 || pinned)) blockade++;
    }
  }

  const slot = start + POINT_COUNT * PER_POINT;
  const values = [
    race / 180,
    board.off[player] / 15,
    atStart / 8,
    atStart === 1 ? 1 : 0,
    atStart === 0 ? 1 : 0,
    isMotherPinned(board, player) ? 1 : 0,
    pinnedCount / 4,
    pinnedWeight / 2,
    exposedTotal,
    exposedWorst,
    motherExposed,
    longestRun / 6,
    blockade / 6,
    canBearOff(board, player) ? 1 : atHome / 30,
  ];
  for (const [i, value] of values.entries()) out[slot + i] = value;
}

const pointFor = (board: Board, player: Player, distance: number) =>
  board.points[player === 'white' ? distance - 1 : POINT_COUNT - distance]!;

/** Distances from which the opponent's free checkers bear on this point, as bits. */
function attackersOf(board: Board, player: Player, distance: number): number {
  const opponent = opponentOf(player);
  let attackers = 0;
  for (let gap = 1; gap < distance; gap++) {
    // The opponent moves the other way, so their attackers are nearer this player's home.
    if (pointFor(board, player, distance - gap).owner === opponent) attackers |= 1 << gap;
  }
  return attackers;
}

