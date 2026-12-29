import { type Dice, type Die, type HouseRules, type Player, type Score, initialBoard, legalTurns, opponentOf } from '@mahbouseh/engine';
import { FEATURE_COUNT, encode } from '../src/features.js';
import { resultValues } from '../src/match-value.js';
import { Network, RESULTS, RESULT_COUNT, flip } from '../src/network.js';

export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roll = (random: () => number): Dice =>
  [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)] as [Die, Die];

export function newNetwork(hidden: number, random: () => number): Network {
  const small = (length: number) => Array.from({ length }, () => (random() - 0.5) * 0.1);
  return new Network({ hidden, input: small(hidden * (FEATURE_COUNT + 1)), output: small(RESULT_COUNT * (hidden + 1)) });
}

/**
 * Plays one game against itself and learns from it. Each position is nudged towards a mix of
 * the forecast one turn later and what finally happened (temporal difference learning).
 */
export function learnFromOneGame(network: Network, rules: HouseRules, random: () => number, rate: number, trust: number): number {
  // Vary the match score, so it learns positions from cautious and from desperate play alike.
  const score: Score = { white: Math.floor(random() * rules.matchTarget), black: Math.floor(random() * rules.matchTarget) };
  const values = { white: resultValues(rules, score, 'white'), black: resultValues(rules, score, 'black') };
  let player: Player = random() < 0.5 ? 'white' : 'black';
  let board = initialBoard();
  const positions: Float64Array[] = [];
  let features = new Float64Array(FEATURE_COUNT);
  let result = -1;
  while (result < 0) {
    let bestValue = -Infinity;
    let bestFeatures: Float64Array | null = null;
    let bestBoard = board;
    for (const turn of legalTurns(board, player, roll(random), rules)) {
      let value = 0;
      if (turn.ending) {
        const index = RESULTS.indexOf(turn.ending.kind === 'draw' ? 'draw' : `win-${turn.ending.winType}`);
        value = values[player][index]!;
        if (value > bestValue) {
          bestValue = value;
          result = index;
        }
        continue;
      }
      const forecast = network.run(encode(turn.board, player, features));
      for (let i = 0; i < RESULT_COUNT; i++) value += forecast[i]! * values[player][i]!;
      if (value > bestValue) {
        bestValue = value;
        result = -1;
        bestBoard = turn.board;
        const spare: Float64Array = bestFeatures ?? new Float64Array(FEATURE_COUNT);
        bestFeatures = features;
        features = spare as Float64Array<ArrayBuffer>;
      }
    }
    if (result < 0) {
      positions.push(bestFeatures ?? encode(board, player, new Float64Array(FEATURE_COUNT)));
      board = bestBoard;
      player = opponentOf(player);
    }
  }
  // `target` always belongs to whoever moved after the position being trained.
  let target = Float64Array.from({ length: RESULT_COUNT }, (_, i) => (i === result ? 1 : 0));
  for (let i = positions.length - 1; i >= 0; i--) {
    const mine = flip(target);
    const forecast = network.run(positions[i]!).slice();
    network.learn(positions[i]!, mine, rate);
    target = mine.map((value, r) => trust * value + (1 - trust) * forecast[r]!) as Float64Array<ArrayBuffer>;
  }
  return result;
}
