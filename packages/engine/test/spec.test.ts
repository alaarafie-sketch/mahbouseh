/** The 13 tests listed in SPEC.md section 7, in the same order. */
import { describe, expect, test } from 'vitest';
import {
  type BoardSetup,
  applyAction,
  checkersOn,
  endTurn,
  initialBoard,
  isPinnedOn,
  legalMoves,
  pointAt,
  raceDistance,
  rollDice,
} from '../src/index.js';
import { legal, matchAt, play, position, rulesWith } from './helpers.js';

describe('SPEC section 7', () => {
  test('1. starting position: 15 checkers each, race distance 360 each', () => {
    const board = initialBoard();
    expect(checkersOn(board, 'white', 24)).toBe(15);
    expect(checkersOn(board, 'black', 1)).toBe(15);
    expect(board.off).toEqual({ white: 0, black: 0 });
    expect(raceDistance(board, 'white')).toBe(360);
    expect(raceDistance(board, 'black')).toBe(360);
  });

  test('2. landing on a single opposing checker pins it, and it cannot move', () => {
    const setup = { white: { 13: 2 }, black: { 10: 1, 2: 1 } };
    const white = play(position(setup, 'white', [3, 1]), [13, 3]);
    expect(pointAt(white.board, 10)).toEqual({ owner: 'white', count: 1, pinned: true });
    expect(isPinnedOn(white.board, 'black', 10)).toBe(true);

    const black = rollDice(endTurn(play(white, [13, 1])), [5, 4]);
    expect(legalMoves(black).length).toBeGreaterThan(0);
    expect(legalMoves(black).some((move) => move.from === 10)).toBe(false);
  });

  test('3. a pinned checker with one opponent on top is blocked to the pinned player', () => {
    const setup: BoardSetup = {
      white: { 14: 2, 10: 1 },
      black: { 10: 1, 1: 2 },
      onTop: { 10: 'black' },
    };
    // The 4 would land on point 10. Only the 1 can be played, then 13/9 passes over it.
    expect(legal(position(setup, 'white', [4, 1]))).toEqual(['14/13']);
    // The same point stays open to the player on top.
    expect(legal(position({ ...setup, black: { 10: 1, 4: 2 } }, 'black', [6, 6]))).toContain('4/10');
  });

  test('4. the pinned checker is freed when the last checker on top leaves', () => {
    const setup: BoardSetup = {
      white: { 10: 1, 24: 1 },
      black: { 10: 2, 1: 1 },
      onTop: { 10: 'black' },
    };
    const one = play(position(setup, 'black', [2, 1]), [10, 2]);
    expect(pointAt(one.board, 10)).toEqual({ owner: 'black', count: 1, pinned: true });
    const both = play(one, [10, 1]);
    expect(pointAt(both.board, 10)).toEqual({ owner: 'white', count: 1, pinned: false });
    const white = rollDice(endTurn(both), [2, 1]);
    expect(legalMoves(white).some((move) => move.from === 10)).toBe(true);
  });

  test('5. doubles give four moves when available, and fewer when blocked', () => {
    const open = position({ white: { 20: 1 }, black: { 1: 2 } }, 'white', [2, 2]);
    expect(open.turn?.maxDice).toBe(4);
    const done = play(open, [20, 2], [18, 2], [16, 2], [14, 2]);
    expect(checkersOn(done.board, 'white', 12)).toBe(1);
    expect(legal(done)).toEqual([]);

    const blocked = position({ white: { 20: 1 }, black: { 1: 2, 14: 2 } }, 'white', [2, 2]);
    expect(blocked.turn?.maxDice).toBe(2);
    const stopped = play(blocked, [20, 2], [18, 2]);
    expect(legal(stopped)).toEqual([]);
    expect(endTurn(stopped).player).toBe('black');
  });

  test('6. if either die can be played but not both, only the higher is allowed', () => {
    // From 20: 6 reaches 14, 3 reaches 17, but both together reach 11, which is blocked.
    const setup = { white: { 20: 1 }, black: { 11: 2 } };
    expect(legal(position(setup, 'white', [6, 3]))).toEqual(['20/14']);
    expect(legal(position(setup, 'white', [3, 6]))).toEqual(['20/14']);
    // If the higher is blocked too, the lower one must be played.
    const lowOnly = { white: { 20: 1 }, black: { 11: 2, 14: 2 } };
    expect(legal(position(lowOnly, 'white', [6, 3]))).toEqual(['20/17']);
  });

  test('7. moves that would prevent using both dice are rejected', () => {
    // Only 10/4 followed by 4/1 uses both dice. Starting 20/14 would leave the 3 unplayable.
    const game = position(
      { white: { 20: 1, 10: 1 }, black: { 17: 2, 11: 2, 7: 2 } },
      'white',
      [3, 6],
    );
    expect(legal(game)).toEqual(['10/4']);
    expect(() => play(game, [20, 6])).toThrow('Cannot move from 20 with a 6');
    expect(legal(play(game, [10, 6]))).toEqual(['4/1']);
  });

  test('8. bearing off is refused while any checker is outside home', () => {
    const outside = position({ white: { 7: 1, 4: 2 }, black: { 24: 2 } }, 'white', [4, 4]);
    expect(legal(outside)).toEqual(['7/3']);
    expect(legal(play(outside, [7, 4]))).toEqual(['4/off']);
    // A pinned checker outside home counts too.
    const pinnedOutside = position(
      { white: { 12: 1, 4: 2 }, black: { 12: 1 }, onTop: { 12: 'black' } },
      'white',
      [4, 5],
    );
    expect(legal(pinnedOutside)).toEqual([]);
    // Black's home is at the other end.
    const black = position({ white: { 1: 2 }, black: { 21: 1, 23: 1 } }, 'black', [4, 2]);
    expect(legal(black)).toContain('21/off');
  });

  test('9. a pinned checker further back prevents using a higher roll on a nearer point', () => {
    const setup: BoardSetup = {
      white: { 6: 1, 3: 2 },
      black: { 6: 1 },
      onTop: { 6: 'black' },
    };
    expect(legal(position(setup, 'white', [6, 5]))).toEqual([]);
    expect(legal(position(setup, 'white', [3, 5]))).toEqual(['3/off']);
    // Without the pinned checker the same roll is allowed.
    expect(legal(position({ white: { 3: 2 }, black: { 20: 1 } }, 'white', [6, 5]))).toEqual([
      '3/off',
      '3/off',
    ]);
  });

  test("10. pinning the mother wins at once when the pinner's start is empty", () => {
    const black = position({ white: { 24: 1, 5: 14 }, black: { 20: 15 } }, 'black', [4, 1]);
    const won = play(black, [20, 4]);
    expect(won.outcome).toEqual({ kind: 'win', winner: 'black', winType: 'mother', resigned: false });
    expect(legalMoves(won)).toEqual([]);

    const white = position({ white: { 3: 15 }, black: { 1: 1, 20: 14 } }, 'white', [2, 2]);
    expect(play(white, [3, 2]).outcome).toMatchObject({ winner: 'white', winType: 'mother' });

    // Two checkers left on the start are not a mother: the point is simply blocked.
    const two = position({ white: { 24: 2, 5: 13 }, black: { 20: 15 } }, 'black', [4, 4]);
    expect(two.turn?.maxDice).toBe(0);
  });

  describe("11. with the pinner's start still occupied, play continues", () => {
    const setup = { white: { 24: 1, 5: 13, 3: 1 }, black: { 20: 14, 1: 1 } };
    const pinned = play(position(setup, 'black', [4, 3]), [20, 4]);

    test('the mother is pinned and the game is not over', () => {
      expect(isPinnedOn(pinned.board, 'white', 24)).toBe(true);
      expect(pinned.outcome).toBeNull();
    });

    test('later win: the pinner gets their last checker off the start', () => {
      const white = rollDice(endTurn(play(pinned, [20, 3])), [1, 1]);
      const black = endTurn(play(white, [5, 1], [5, 1], [5, 1], [5, 1]));
      const won = play(rollDice(black, [6, 2]), [1, 6]);
      expect(won.outcome).toEqual({ kind: 'win', winner: 'black', winType: 'mother', resigned: false });
    });

    test('later win: this can also happen within the same turn', () => {
      const sameTurn = play(position(setup, 'black', [4, 6]), [20, 4], [1, 6]);
      expect(sameTurn.outcome).toMatchObject({ winner: 'black', winType: 'mother' });
    });

    test("draw: the pinner's own mother is pinned first", () => {
      const white = rollDice(endTurn(play(pinned, [20, 3])), [2, 1]);
      expect(play(white, [3, 2]).outcome).toEqual({ kind: 'draw', resigned: false });
    });

    test('house rule "win immediately": the first pin wins, with no waiting', () => {
      const rules = rulesWith({ motherPinnedWhileAtRisk: 'win-immediately' });
      const won = play(position(setup, 'black', [4, 3], rules), [20, 4]);
      expect(won.outcome).toMatchObject({ winner: 'black', winType: 'mother' });
    });
  });

  describe('12. mother scoring under both house rules', () => {
    const setup = { white: { 24: 1, 5: 14 }, black: { 20: 15 } };
    const pinTheMother = (motherWinValue: 'mars' | 'match') => {
      const start = matchAt(setup, 'black', { white: 4, black: 0 }, rulesWith({ motherWinValue }));
      const rolled = applyAction(start, { type: 'roll', player: 'black', dice: [4, 1] });
      return applyAction(rolled, { type: 'move', player: 'black', from: 20, die: 4 });
    };

    test('worth a mars: 2 points, so 0-4 becomes 2-4 and the match goes on', () => {
      const match = pinTheMother('mars');
      expect(match.score).toEqual({ white: 4, black: 2 });
      expect(match.winner).toBeNull();
    });

    // The owner changed this from the spec: the match being played goes on.
    test('worth a whole match: adds one, and the match being played stays at 0-4', () => {
      const match = pinTheMother('match');
      expect(match.matchesWon).toEqual({ white: 0, black: 1 });
      expect(match.winner).toBeNull();
      expect(applyAction(match, { type: 'next-game' }).score).toEqual({ white: 4, black: 0 });
    });
  });

  // 13. Thousands of random full games: see random-*.test.ts
});
