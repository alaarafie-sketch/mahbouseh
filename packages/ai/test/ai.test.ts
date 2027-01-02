import {
  type BoardSetup, type Dice, type Game, type HouseRules, type Player,
  DEFAULT_HOUSE_RULES, createBoard, createGame, endTurn, playMove, rollDice,
} from '@mahbouseh/engine';
import { describe, expect, test } from 'vitest';
import { FEATURE_COUNT, encode } from '../src/features.js';
import { type Level, chooseTurn, networkFor, situationOf } from '../src/index.js';
import { resultValues } from '../src/match-value.js';
import { RESULTS } from '../src/network.js';
import { roll, seededRandom } from '../scripts/self-play.js';

const EVEN = { white: 0, black: 0 };
const never = (): number => {
  throw new Error('This level must not use chance');
};
const rulesWith = (changes: Partial<HouseRules>): HouseRules => ({ ...DEFAULT_HOUSE_RULES, ...changes });
const at = (setup: BoardSetup, player: Player, dice: Dice, rules = DEFAULT_HOUSE_RULES) =>
  rollDice(createGame(rules, player, createBoard(setup)), dice);
const choose = (game: Game, level: Level, random: () => number = never, now: () => number = () => 0) =>
  chooseTurn(situationOf(game, EVEN), level, { network: networkFor(game.rules, level), random, now });

function playGame(seed: number, levels: Record<Player, Level>, rules: HouseRules): Game {
  const random = seededRandom(seed);
  let game = createGame(rules, seed % 2 ? 'white' : 'black');
  while (!game.outcome) {
    game = rollDice(game, roll(random));
    // playMove() refuses anything illegal, and endTurn() refuses an unfinished turn.
    for (const move of choose(game, levels[game.player], random)) game = playMove(game, move);
    if (!game.outcome) game = endTurn(game);
  }
  return game;
}

describe('the computer plays by the rules', () => {
  for (const rule of ['play-on', 'win-immediately'] as const) {
    test(`complete, legal games at every level ("${rule}")`, { timeout: 120_000 }, () => {
      const rules = rulesWith({ motherPinnedWhileAtRisk: rule });
      for (let seed = 1; seed <= 20; seed++) playGame(seed, { white: 'easy', black: 'medium' }, rules);
      playGame(99, { white: 'hard', black: 'easy' }, rules);
    });
  }

  test('it passes when nothing can be played', () => {
    expect(choose(at({ white: { 24: 1 }, black: { 18: 2, 23: 2 } }, 'white', [6, 1]), 'hard')).toEqual([]);
  });

  test('it is given the dice on the table and nothing about later ones', () => {
    const situation = situationOf(at({ white: { 24: 15 }, black: { 1: 15 } }, 'white', [6, 5]), EVEN);
    expect(Object.keys(situation).sort()).toEqual(['board', 'dice', 'player', 'rules', 'score']);
  });
});

describe('the computer plays sensibly', () => {
  for (const level of ['medium', 'hard'] as const) {
    test(`${level} takes a win on the spot`, () => {
      const mother = at({ white: { 24: 1, 5: 14 }, black: { 20: 9, 15: 6 } }, 'black', [4, 1]);
      expect(choose(mother, level).reduce(playMove, mother).outcome).toMatchObject({ winner: 'black', winType: 'mother' });
      const race = at({ white: { 1: 1, 2: 1 }, black: { 20: 15 } }, 'white', [6, 2]);
      expect(choose(race, level).reduce(playMove, race).outcome).toMatchObject({ winner: 'white', winType: 'mars' });
    });

    test(`${level} gives the same answer every time`, () => {
      const game = at({ white: { 24: 6, 13: 4, 8: 5 }, black: { 1: 6, 12: 4, 17: 5 } }, 'white', [6, 3]);
      expect(choose(game, level)).toEqual(choose(game, level));
    });
  }

  test('medium beats easy clearly', { timeout: 120_000 }, () => {
    let wins = 0;
    let decided = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const medium: Player = seed % 4 < 2 ? 'white' : 'black';
      const levels = { white: 'easy', black: 'easy', [medium]: 'medium' } as Record<Player, Level>;
      const { outcome } = playGame(seed, levels, DEFAULT_HOUSE_RULES);
      if (outcome?.kind !== 'win') continue;
      decided++;
      if (outcome.winner === medium) wins++;
    }
    expect(wins / decided).toBeGreaterThan(0.58);
  });

  test('hard stops looking further when its time is up', () => {
    let clock = 0;
    let checks = 0;
    const now = () => {
      checks++;
      return (clock += 1000);
    };
    const game = at({ white: { 24: 6, 13: 4, 8: 5 }, black: { 1: 6, 12: 4, 17: 5 } }, 'white', [2, 1]);
    expect(choose(game, 'hard', never, now).length).toBe(2);
    expect(checks).toBeLessThanOrEqual(3);
  });
});

describe('judging a position', () => {
  test('colour makes no difference', () => {
    const white = createBoard({ white: { 24: 3, 10: 2, 5: 9 }, black: { 1: 4, 10: 1, 20: 8 }, onTop: { 10: 'white' } });
    const black = createBoard({ black: { 1: 3, 15: 2, 20: 9 }, white: { 24: 4, 15: 1, 5: 8 }, onTop: { 15: 'black' } });
    const read = (board: typeof white, player: Player) => encode(board, player, new Float64Array(FEATURE_COUNT));
    expect(read(white, 'white')).toEqual(read(black, 'black'));
    expect(read(white, 'black')).toEqual(read(black, 'white'));
  });

  test('the match score and house rules change what a result is worth', () => {
    const worth = (rules: HouseRules, score: { white: number; black: number }) => {
      const values = resultValues(rules, score, 'white');
      return (result: (typeof RESULTS)[number]) => values[RESULTS.indexOf(result)]!;
    };
    const even = worth(DEFAULT_HOUSE_RULES, EVEN);
    expect(even('win-mars')).toBeGreaterThan(even('win-normal'));
    expect(even('draw')).toBeCloseTo(0.5);
    expect(even('win-mars') + even('lose-mars')).toBeCloseTo(1);
    // One point from winning, a mars is worth no more than a normal win.
    const ahead = worth(DEFAULT_HOUSE_RULES, { white: 4, black: 0 });
    expect(ahead('win-mars')).toBe(ahead('win-normal'));
    // From 0-4 down, a mother worth a match on the side is better than any other win.
    const behind = { white: 0, black: 4 };
    const match = worth(rulesWith({ motherWinValue: 'match' }), behind);
    expect(match('win-mother')).toBeCloseTo(match('draw') + 0.5);
    expect(match('win-mother')).toBeGreaterThan(match('win-mars') + 0.2);
    expect(match('lose-mother')).toBeLessThan(match('lose-mars'));
    expect(even('win-mother') + even('lose-mother')).toBeCloseTo(1);
    const mars = worth(rulesWith({ motherWinValue: 'mars' }), behind);
    expect(mars('win-mother')).toBe(mars('win-mars'));
  });
});
