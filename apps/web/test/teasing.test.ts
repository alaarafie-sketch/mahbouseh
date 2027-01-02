import { type Die, type Match, type MatchAction, type Player, DEFAULT_HOUSE_RULES, applyAction, createBoard, createGame, createMatch } from '@mahbouseh/engine';
import { readClientMessage } from '@mahbouseh/room';
import { describe, expect, test } from 'vitest';
import { SITUATIONS, TEASES, findLine, lineId, wordsOf } from '../src/i18n/teases.js';
import { computerRemark, linesFor, pickLine, situationsFor } from '../src/lib/teasing.js';

const started = applyAction(createMatch(DEFAULT_HOUSE_RULES), { type: 'opening-roll', white: 5, black: 2 });
const roll = (player: Player, ...dice: [Die, Die]): MatchAction => ({ type: 'roll', player, dice });
const move = (from: number, die: Die): MatchAction => ({ type: 'move', player: 'white', from, die });
const end = (player: Player): MatchAction => ({ type: 'end-turn', player });
const play = (match: Match, ...actions: MatchAction[]) => actions.reduce(applyAction, match);
const position = (white: Record<number, number>, black: Record<number, number>, player: Player = 'white'): Match => ({
  ...started,
  game: createGame(DEFAULT_HOUSE_RULES, player, createBoard({ white, black })),
});
/** Level in the race, apart from what a test changes. */
const level = () => position({ 24: 9, 13: 4, 8: 2 }, { 1: 9, 12: 4, 20: 1, 17: 1 });

describe('what there is to tease about', () => {
  test('pinning, from both sides', () => {
    const after = play(level(), roll('white', 4, 2), move(24, 4));
    expect(situationsFor(after, 'white')).toEqual(['pinned', 'friendly']);
    expect(situationsFor(after, 'black')).toEqual(['escaped', 'friendly']);
    // Still true once the turn is over and the other player is thinking.
    const over = play(after, move(13, 2), end('white'));
    expect(situationsFor(over, 'white')).toContain('pinned');
    expect(situationsFor(play(over, roll('black', 6, 5)), 'white')).toContain('pinned');
  });

  test('the mother comes before an ordinary pin', () => {
    // With White's own mother still at home the game goes on, otherwise it is won at once.
    const on = play(position({ 24: 1, 5: 3, 8: 2 }, { 1: 1, 12: 4 }), roll('white', 4, 3), move(5, 4));
    expect(on.game!.outcome).toBeNull();
    expect(situationsFor(on, 'white')[0]).toBe('mother');
    const won = play(position({ 5: 3, 8: 2 }, { 1: 1, 12: 4 }), roll('white', 4, 3), move(5, 4));
    expect(won.game!.outcome).not.toBeNull();
    expect(situationsFor(won, 'white')).toEqual(['mother', 'won', 'friendly']);
    expect(situationsFor(won, 'black')).toEqual(['lost', 'friendly']);
  });

  test('dice: a good double, a weak roll, and nothing to play', () => {
    const double = play(level(), roll('white', 1, 1));
    expect(situationsFor(double, 'white')).toContain('double');
    expect(situationsFor(double, 'black')).not.toContain('weak-roll');
    expect(situationsFor(play(level(), roll('white', 2, 1)), 'black')).toContain('weak-roll');
    expect(situationsFor(play(level(), roll('white', 6, 1)), 'black')).not.toContain('weak-roll');
    const stuck = play(position({ 24: 2 }, { 18: 2, 20: 2 }), roll('white', 6, 4));
    expect(situationsFor(stuck, 'black')).toContain('stuck');
  });

  test('being slow only counts for the player whose turn it is', () => {
    expect(situationsFor(level(), 'black', true)).toContain('slow');
    expect(situationsFor(level(), 'white', true)).not.toContain('slow');
  });

  test('winning, losing and being ahead', () => {
    const over = play(level(), { type: 'resign', player: 'white' });
    expect(situationsFor(over, 'black')).toEqual(['won', 'friendly']);
    expect(situationsFor(over, 'white')).toEqual(['lost', 'friendly']);
    expect(situationsFor(position({ 3: 5 }, { 1: 15 }), 'white')).toContain('ahead');
  });

  test('the lines offered are few, known, and end with the friendly ones', () => {
    const lines = linesFor(play(level(), roll('white', 4, 2), move(24, 4)), 'white', false);
    expect(lines).toEqual(['pinned-0', 'pinned-1', 'double-0', 'double-1', 'double-2', 'double-3', 'friendly-0', 'friendly-1', 'friendly-2']);
    expect(lines.every((id) => findLine(id))).toBe(true);
  });
});

describe('before Done', () => {
  const about = (match: Match, me: Player) => [...new Set(linesFor(match, me, false).map((line) => line.replace(/-\d+$/, '')))];
  const blacks = (from: number, die: Die): MatchAction => ({ type: 'move', player: 'black', from, die });
  test('a player can boast about any roll or move of their own, until the other one rolls', () => {
    const rolled = play(level(), roll('white', 6, 5));
    const moved = play(rolled, move(24, 6), move(13, 5));
    for (const match of [rolled, moved, play(moved, end('white'))]) expect(about(match, 'white')).toEqual(['double', 'friendly']);
    expect(about(moved, 'black')).toEqual(['friendly']);
    expect(about(play(moved, end('white'), roll('black', 6, 5)), 'white')).toEqual(['friendly']);
    expect(about(level(), 'white')).toEqual(['friendly']);
  });
  test('but not when there was nothing to play', () => {
    expect(about(play(position({ 24: 2 }, { 18: 2, 20: 2 }), roll('white', 6, 4)), 'white')).not.toContain('double');
  });
  test('their own move comes first, and what the other one did before it is still there', () => {
    const before = play(level(), roll('white', 2, 1), move(13, 2), move(8, 1), end('white'), roll('black', 2, 1), blacks(12, 2), blacks(14, 1), end('black'));
    expect(about(play(before, roll('white', 5, 5)), 'white').slice(0, 2)).toEqual(['double', 'weak-roll']);
  });
});

describe('the lines', () => {
  test('every line can be sent, found again, and read in both languages', () => {
    for (const situation of SITUATIONS) {
      expect(TEASES[situation].length).toBeGreaterThan(1);
      TEASES[situation].forEach((line, index) => {
        const id = lineId(situation, index);
        expect(findLine(id)).toBe(line);
        expect(readClientMessage(JSON.stringify({ type: 'tease', line: id }))).toEqual({ type: 'tease', line: id });
        expect(line.ar.trim() && line.en.trim()).toBeTruthy();
      });
    }
    expect(findLine('pinned-99')).toBeNull();
    expect(findLine('nonsense-0')).toBeNull();
  });

  test('a line can have a form for a woman, and falls back to the usual one', () => {
    const line = { ar: 'نمت؟', female: 'نمتي؟', en: 'Asleep?' };
    expect([wordsOf(line), wordsOf(line, 'female'), wordsOf({ ar: 'بسيطة!', en: '' }, 'female')]).toEqual(['نمت؟', 'نمتي؟', 'بسيطة!']);
  });
});

describe('the computer', () => {
  const always = () => 0;
  const never = () => 0.999;
  test('speaks when something happens, and not for every step', () => {
    const rolled = play(level(), roll('white', 4, 2));
    const pinned = play(rolled, move(24, 4));
    const over = play(pinned, move(13, 2), end('white'));
    expect(computerRemark(rolled, pinned, 'black', always)).toBeNull();
    expect(computerRemark(play(pinned, move(13, 2)), over, 'white', always)).toBe('pinned');
    expect(computerRemark(play(pinned, move(13, 2)), over, 'black', always)).toBe('escaped');
    expect(computerRemark(play(pinned, move(13, 2)), over, 'black', never)).toBeNull();
    expect(computerRemark(level(), play(level(), { type: 'resign', player: 'white' }), 'black', never)).toBe('won');
  });
  test('never says the same line twice running', () => {
    expect(pickLine('pinned', 'pinned-0', always)).toBe('pinned-1');
  });
});
