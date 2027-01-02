/** Match flow, scoring, resigning and the answers given to questions about the spec. */
import { describe, expect, test } from 'vitest';
import {
  DEFAULT_HOUSE_RULES,
  type Match,
  type MatchAction,
  type Player,
  RuleError,
  applyAction,
  applyToBoard,
  createBoard,
  createGame,
  createMatch,
  endTurn,
  isHouseRules,
  matchesWon,
  mustPass,
  playMove,
  resignGame,
  rollDice,
  undoMove,
} from '../src/index.js';
import { legal, matchAt, play, position, rulesWith } from './helpers.js';

const run = (match: Match, ...actions: MatchAction[]): Match => actions.reduce(applyAction, match);
const errorCode = (action: () => unknown): string | null => {
  try {
    action();
  } catch (error) {
    if (error instanceof RuleError) return error.code;
    throw error;
  }
  return null;
};

describe('starting', () => {
  test('defaults match the spec', () => {
    expect(DEFAULT_HOUSE_RULES).toEqual({
      matchTarget: 5,
      motherWinValue: 'match',
      motherPinnedWhileAtRisk: 'play-on',
    });
  });

  test('unknown house rules are refused', () => {
    expect(isHouseRules({ ...DEFAULT_HOUSE_RULES })).toBe(true);
    expect(isHouseRules({ ...DEFAULT_HOUSE_RULES, matchTarget: 4 })).toBe(false);
    expect(isHouseRules({ ...DEFAULT_HOUSE_RULES, extra: 1 })).toBe(false);
    expect(isHouseRules({ matchTarget: 5 })).toBe(false);
    expect(isHouseRules(null)).toBe(false);
  });

  test('a tied opening roll is rolled again, then the higher die starts', () => {
    const tied = run(createMatch(rulesWith()), { type: 'opening-roll', white: 3, black: 3 });
    expect(tied.game).toBeNull();
    expect(tied.openingRoll).toEqual({ white: 3, black: 3 });
    const started = run(tied, { type: 'opening-roll', white: 2, black: 5 });
    expect(started.game).toMatchObject({ starter: 'black', player: 'black', turn: null });
    expect(errorCode(() => run(started, { type: 'opening-roll', white: 6, black: 1 }))).toBe('wrong-phase');
  });

  test('the winner starts the next game', () => {
    const won = run(
      createMatch(rulesWith()),
      { type: 'opening-roll', white: 6, black: 1 },
      { type: 'resign', player: 'white' },
      { type: 'next-game' },
    );
    expect(won.game?.starter).toBe('black');
    expect(won.gameNumber).toBe(2);
  });

  test('after a draw nobody scores and the same player starts again', () => {
    // White starts, Black then pins White's mother, and White pins Black's.
    const setup = {
      white: { 24: 1, 5: 13, 3: 1 },
      black: { 24: 1, 20: 13, 1: 1 },
      onTop: { 24: 'black' as const },
    };
    const drawn = run(
      matchAt(setup, 'white', { white: 1, black: 2 }),
      { type: 'roll', player: 'white', dice: [2, 1] },
      { type: 'move', player: 'white', from: 3, die: 2 },
    );
    expect(drawn.game?.outcome).toEqual({ kind: 'draw', resigned: false });
    expect(drawn.score).toEqual({ white: 1, black: 2 });
    expect(run(drawn, { type: 'next-game' }).game?.starter).toBe('white');
  });
});

describe('scoring', () => {
  const bearOffLast = (black: Record<number, number>) =>
    run(
      matchAt({ white: { 1: 1 }, black }, 'white', { white: 0, black: 0 }),
      { type: 'roll', player: 'white', dice: [2, 1] },
      { type: 'move', player: 'white', from: 1, die: 2 },
    );

  test('normal win is 1 point, mars is 2', () => {
    const normal = bearOffLast({ 24: 14 });
    expect(normal.game?.outcome).toMatchObject({ winner: 'white', winType: 'normal' });
    expect(normal.score.white).toBe(1);
    const mars = bearOffLast({ 24: 15 });
    expect(mars.game?.outcome).toMatchObject({ winner: 'white', winType: 'mars' });
    expect(mars.score.white).toBe(2);
  });

  test('resigning is a mars with nothing borne off, otherwise a normal loss', () => {
    const none = { white: { 5: 15 }, black: { 20: 15 } };
    expect(resignGame(position(none, 'white', [1, 2]), 'white').outcome).toEqual({
      kind: 'win',
      winner: 'black',
      winType: 'mars',
      resigned: true,
    });
    const some = { white: { 5: 14 }, black: { 20: 15 } };
    expect(resignGame(position(some, 'white', [1, 2]), 'white').outcome).toMatchObject({
      winner: 'black',
      winType: 'normal',
    });
  });

  test('resigning with a pinned mother costs the mother price, even out of turn', () => {
    const setup = {
      white: { 24: 1, 5: 14 },
      black: { 24: 1, 20: 13, 1: 1 },
      onTop: { 24: 'black' as const },
    };
    const match = matchAt(setup, 'black', { white: 3, black: 0 }, rulesWith({ motherWinValue: 'match' }));
    const over = run(match, { type: 'resign', player: 'white' });
    expect(over.game?.outcome).toMatchObject({ winner: 'black', winType: 'mother', resigned: true });
    expect(over.score).toEqual({ white: 3, black: 0 });
    expect(matchesWon(over)).toEqual({ white: 0, black: 1 });
  });
});

describe('one match after another', () => {
  const resigned = (match: Match, player: Player) => run(match, { type: 'resign', player });
  const setup = { white: { 5: 14 }, black: { 20: 14 } };

  test('reaching the target wins a match, and the next one starts from zero with the winner', () => {
    const over = resigned({ ...matchAt(setup, 'black', { white: 4, black: 3 }), matchesWon: { white: 1, black: 2 } }, 'black');
    expect(over).toMatchObject({ score: { white: 5, black: 3 }, matchesWon: { white: 2, black: 2 }, winner: 'white' });
    const next = run(over, { type: 'next-game' });
    expect(next).toMatchObject({ score: { white: 0, black: 0 }, matchesWon: { white: 2, black: 2 }, winner: null, gameNumber: 2 });
    expect(next.game).toMatchObject({ starter: 'white', outcome: null, turn: null });
  });

  test('a mother worth a match adds one and leaves the points, at any target', () => {
    for (const matchTarget of [1, 5] as const) {
      const pinned = { white: { 24: 1, 5: 14 }, black: { 24: 1, 20: 14 }, onTop: { 24: 'black' as const } };
      const before = { ...matchAt(pinned, 'black', { white: 0, black: 0 }, rulesWith({ matchTarget })), matchesWon: { white: 0, black: 1 } };
      const over = resigned(before, 'white');
      expect(over).toMatchObject({ score: { white: 0, black: 0 }, matchesWon: { white: 0, black: 2 }, winner: null });
      expect(run(over, { type: 'next-game' })).toMatchObject({ matchesWon: { white: 0, black: 2 }, game: { starter: 'black' } });
    }
  });

  test('a match saved before they were counted goes on', () => {
    const { matchesWon: _, ...old } = matchAt(setup, 'black', { white: 4, black: 3 });
    expect(matchesWon(old)).toEqual({ white: 0, black: 0 });
    const over = { ...old, score: { white: 5, black: 3 }, winner: 'white' as const, game: resignGame(old.game!, 'black') };
    expect(run(over, { type: 'next-game' })).toMatchObject({ score: { white: 0, black: 0 }, matchesWon: { white: 1, black: 0 } });
  });
});

describe('a move that ends the game is always legal', () => {
  test('winning with the lower die, although the other play uses the higher', () => {
    // 22/24 with the 2 pins the mother. The 5 can be played by the checker on 12.
    const game = position(
      { white: { 24: 1, 19: 2, 5: 2 }, black: { 22: 1, 12: 1 } },
      'black',
      [2, 5],
    );
    expect(legal(game)).toContain('22/24');
    expect(play(game, [22, 2]).outcome).toMatchObject({ winType: 'mother' });
  });

  test('winning with the lower die when only one die can be played', () => {
    // Black's other checker is pinned on 23. The 6 bears off from 22, leaving no 2 to play.
    // The 2 is 22/24, which pins the mother. Normally only the 6 would be allowed.
    const game = position(
      { white: { 24: 1, 23: 1 }, black: { 22: 1, 23: 1 }, onTop: { 23: 'white' } },
      'black',
      [6, 2],
    );
    expect(game.turn?.maxDice).toBe(1);
    expect(legal(game)).toEqual(['22/24', '22/off']);
    expect(play(game, [22, 2]).outcome).toMatchObject({ winType: 'mother' });
  });

  test('winning on a double may leave dice unplayed, but the turn cannot stop before that', () => {
    // 3-3: four dice can be played here, but 18/21/24 wins after two.
    const game = position({ white: { 24: 1, 17: 2 }, black: { 18: 1, 5: 1 } }, 'black', [3, 3]);
    expect(game.turn?.maxDice).toBe(4);
    const started = play(game, [18, 3]);
    expect(legal(started)).toEqual(['21/24', '5/8']);
    expect(errorCode(() => endTurn(started))).toBe('moves-remaining');
    expect(play(started, [21, 3]).outcome).toMatchObject({ winner: 'black' });
  });

  test("leaving the start alone and exposed still wins once the opponent's mother is pinned", () => {
    const game = position(
      {
        white: { 24: 1, 9: 1, 10: 1 },
        black: { 24: 1, 1: 1 },
        onTop: { 24: 'black' },
      },
      'black',
      [6, 5],
    );
    expect(play(game, [1, 6]).outcome).toMatchObject({ winner: 'black', winType: 'mother' });
  });
});

describe('turns', () => {
  const start = run(createMatch(rulesWith()), { type: 'opening-roll', white: 6, black: 1 });

  test('undo restores the board and the die, but never the roll', () => {
    const rolled = run(start, { type: 'roll', player: 'white', dice: [6, 4] });
    const moved = run(rolled, { type: 'move', player: 'white', from: 24, die: 6 });
    expect(run(moved, { type: 'undo', player: 'white' })).toEqual(rolled);
    expect(errorCode(() => run(rolled, { type: 'undo', player: 'white' }))).toBe('nothing-to-undo');
    expect(errorCode(() => run(rolled, { type: 'roll', player: 'white', dice: [1, 1] }))).toBe('wrong-phase');
  });

  test('undo on a double brings a freed checker back under the pin', () => {
    const game = position(
      { white: { 10: 1, 24: 1 }, black: { 10: 1, 1: 1 }, onTop: { 10: 'black' } },
      'black',
      [2, 2],
    );
    const undone = undoMove(play(game, [10, 2]));
    expect(undone).toEqual(game);
  });

  test('only the player on turn can act, and only with legal moves', () => {
    expect(errorCode(() => run(start, { type: 'roll', player: 'black', dice: [1, 2] }))).toBe('not-your-turn');
    expect(errorCode(() => run(start, { type: 'move', player: 'white', from: 24, die: 6 }))).toBe('wrong-phase');
    const rolled = run(start, { type: 'roll', player: 'white', dice: [6, 4] });
    expect(errorCode(() => run(rolled, { type: 'move', player: 'white', from: 24, die: 5 }))).toBe('illegal-move');
    expect(errorCode(() => run(rolled, { type: 'move', player: 'white', from: Number.NaN, die: 6 }))).toBe('illegal-move');
    expect(errorCode(() => run(rolled, { type: 'end-turn', player: 'white' }))).toBe('moves-remaining');
    expect(errorCode(() => run(start, { type: 'roll', player: 'white', dice: [0, 7] as never }))).toBe('invalid-dice');
  });

  test('with nothing to play, the turn passes', () => {
    const game = position({ white: { 24: 1 }, black: { 18: 2, 23: 2 } }, 'white', [6, 1]);
    expect(mustPass(game)).toBe(true);
    expect(endTurn(game).player).toBe('black');
  });

  test('impossible boards are refused', () => {
    expect(errorCode(() => createBoard({ white: { 5: 16 }, black: {} }))).toBe('invalid-board');
    expect(errorCode(() => createBoard({ white: { 0: 1 }, black: {} }))).toBe('invalid-board');
    expect(errorCode(() => createBoard({ white: { 5: 1 }, black: { 5: 1 } }))).toBe('invalid-board');
    expect(
      errorCode(() => createBoard({ white: { 5: 2 }, black: { 5: 2 }, onTop: { 5: 'white' } })),
    ).toBe('invalid-board');
  });
});

test('the turn just finished is kept with the game, so it can be shown again', () => {
  let game = rollDice(createGame(DEFAULT_HOUSE_RULES, 'white'), [6, 4]);
  expect(game.lastTurn).toBeUndefined();
  game = playMove(playMove(game, { from: 24, die: 6 }), { from: 24, die: 4 });
  const { turn } = game;
  game = endTurn(game);
  expect(game.lastTurn).toEqual(turn);
  expect(game.lastTurn!.moves.reduce((board, move) => applyToBoard(board, 'white', move), game.lastTurn!.boardBefore)).toEqual(game.board);
});
