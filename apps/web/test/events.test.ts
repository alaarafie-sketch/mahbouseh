import { type Die, type Match, type MatchAction, DEFAULT_HOUSE_RULES, applyAction, createBoard, createGame, createMatch } from '@mahbouseh/engine';
import { describe, expect, test } from 'vitest';
import { HELP } from '../src/i18n/help.js';
import { STRINGS } from '../src/i18n/strings.js';
import { happeningBetween } from '../src/lib/events.js';
import { movesAtOnce } from '../src/lib/pairs.js';
import { latestTravel } from '../src/lib/table.js';
import { boardsOf, stepsOf } from '../src/lib/use-replay.js';

const step = (match: Match, action: MatchAction) => ({ before: match, after: applyAction(match, action) });
const started = step(createMatch(DEFAULT_HOUSE_RULES), { type: 'opening-roll', white: 5, black: 2 });
const position = (white: Record<number, number>, black: Record<number, number>, dice: [Die, Die]): Match =>
  applyAction({ ...started.after, game: createGame(DEFAULT_HOUSE_RULES, 'white', createBoard({ white, black })) }, { type: 'roll', player: 'white', dice });
const heard = ({ before, after }: { before: Match; after: Match }, seat: 'white' | 'black' | null = 'white') => happeningBetween(before, after, seat);

describe('what is heard when the match changes', () => {
  test('dice, moves, pins and bearing off', () => {
    expect(heard(started)?.sound).toBe('dice');
    expect(heard(step(started.after, { type: 'roll', player: 'white', dice: [6, 4] }))?.sound).toBe('dice');
    const match = position({ 24: 1, 13: 2 }, { 1: 5, 20: 1, 7: 2 }, [4, 1]);
    expect(heard(step(match, { type: 'move', player: 'white', from: 24, die: 1 }))).toEqual({ sound: 'move', pinnedAt: null });
    expect(heard(step(match, { type: 'move', player: 'white', from: 24, die: 4 }))).toEqual({ sound: 'pin', pinnedAt: 20 });
    const home = position({ 4: 2, 3: 1 }, { 24: 2 }, [4, 1]);
    expect(heard(step(home, { type: 'move', player: 'white', from: 4, die: 4 }))?.sound).toBe('off');
  });

  test('taking a move back is a move, and never a pin', () => {
    const match = position({ 24: 1, 13: 2 }, { 1: 5, 20: 1, 7: 2 }, [4, 1]);
    const pinned = applyAction(match, { type: 'move', player: 'white', from: 24, die: 4 });
    expect(heard(step(pinned, { type: 'undo', player: 'white' }))).toEqual({ sound: 'move', pinnedAt: null });
  });

  test('the same state again, as when the server confirms a move, is silent', () => {
    expect(heard({ before: started.after, after: structuredClone(started.after) })).toBeNull();
  });

  test('only the player whose turn arrives is called, and nobody when sharing a device', () => {
    const stuck = position({ 24: 1 }, { 18: 2, 20: 2 }, [6, 4]);
    const passed = step(stuck, { type: 'end-turn', player: 'white' });
    expect(heard(passed, 'black')?.sound).toBe('turn');
    expect(heard(passed, 'white')).toBeNull();
    expect(heard(passed, null)).toBeNull();
  });

  test('winning and losing sound different on each side', () => {
    const over = step(started.after, { type: 'resign', player: 'white' });
    expect(heard(over, 'black')?.sound).toBe('win');
    expect(heard(over, 'white')?.sound).toBe('lose');
  });
});

test('a replay goes from the board before the turn to the board after it, move by move', () => {
  let match = position({ 24: 1, 13: 2 }, { 1: 5, 20: 1, 7: 2 }, [4, 1]);
  const before = match.game!.board;
  match = applyAction(match, { type: 'move', player: 'white', from: 24, die: 4 });
  const between = match.game!.board;
  match = applyAction(match, { type: 'move', player: 'white', from: 13, die: 1 });
  match = applyAction(match, { type: 'end-turn', player: 'white' });
  expect(boardsOf(match.game!.lastTurn!, 'white')).toEqual([before, between, match.game!.board]);
});

describe('a pair on a double', () => {
  const play = (match: Match, from: number, times = 1): Match =>
    Array.from({ length: times }).reduce<Match>((now) => applyAction(now, { type: 'move', player: 'white', from, die: 3 }), match);

  test('two checkers going the same way travel and sound as one', () => {
    const match = position({ 13: 4, 8: 2 }, { 1: 5, 7: 2 }, [3, 3]);
    const after = play(match, 13, 2);
    expect(movesAtOnce(after.game!.turn!.moves, match.game!.board, 'white')).toBe(2);
    expect(heard({ before: match, after })).toEqual({ sound: 'pair', pinnedAt: null });
    expect(latestTravel(match, after)?.path).toEqual({ from: 13, to: 10, stones: 2 });
    // Made one at a time, each is a move of its own.
    const first = play(match, 13);
    expect(heard({ before: first, after: play(first, 13) })?.sound).toBe('move');
    expect(latestTravel(first, play(first, 13))?.path.stones).toBe(1);
  });

  test('a pin has its own moment, and one checker moving twice is not a pair', () => {
    const match = position({ 13: 4, 8: 2 }, { 1: 5, 10: 1 }, [3, 3]);
    const pinned = play(match, 13, 2);
    expect(movesAtOnce(pinned.game!.turn!.moves, match.game!.board, 'white')).toBe(1);
    const far = position({ 13: 4, 8: 2 }, { 1: 5 }, [3, 3]);
    const chain = play(play(far, 13), 10);
    expect(movesAtOnce(chain.game!.turn!.moves, far.game!.board, 'white')).toBe(1);
    expect(heard({ before: far, after: chain })?.sound).toBe('move');
  });

  test('a replay shows each pair in one step', () => {
    const match = position({ 13: 4, 8: 2 }, { 1: 5, 7: 2 }, [3, 3]);
    const turn = applyAction(play(play(match, 13, 3), 8), { type: 'end-turn', player: 'white' }).game!.lastTurn!;
    expect(stepsOf(turn, 'white', boardsOf(turn, 'white'))).toEqual([0, 2, 3, 4]);
  });
});

describe('wording', () => {
  /** Every sentence, with sentences that need values given some. */
  const texts = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (typeof value === 'function') return texts((value as (...args: unknown[]) => unknown)('white', 'white', 'white'));
    return typeof value === 'object' && value !== null ? Object.values(value).flatMap(texts) : [];
  };
  test('both languages say everything, and nothing is left empty', () => {
    for (const both of [STRINGS, HELP]) {
      expect(texts(both.ar)).toHaveLength(texts(both.en).length);
      for (const text of [...texts(both.ar), ...texts(both.en)]) expect(text.trim()).not.toBe('');
    }
  });
  test('Arabic text uses Arabic digits', () => {
    for (const text of [...texts(STRINGS.ar), ...texts(HELP.ar)]) expect(text).not.toMatch(/[0-9]/);
  });
});
