import { type Die, type Match, type MatchAction, type Player, DEFAULT_HOUSE_RULES, applyAction, createBoard, createGame, createMatch } from '@mahbouseh/engine';
import { readClientMessage } from '@mahbouseh/room';
import { describe, expect, test } from 'vitest';
import { SITUATIONS, type Situation, TEASES, findLine, lineId, wordsOf } from '../src/i18n/teases.js';
import { computerRemark, linesFor, pickLine } from '../src/lib/teasing.js';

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

const blacks = (from: number, die: Die): MatchAction => ({ type: 'move', player: 'black', from, die });
/** The groups offered, in order. */
const offered = (match: Match, me: Player, late = false) => [...new Set(linesFor(match, me, late).map((line) => line.replace(/-\d+$/, '') as Situation))];
const words = (match: Match, me: Player) => linesFor(match, me, false).map((line) => findLine(line)!.ar);

describe('what a player can say', () => {
  const rolled = play(level(), roll('white', 4, 2));
  const moved = play(rolled, move(24, 4));
  const done = play(moved, move(13, 2), end('white'));

  test('about their own move: from the move until Done', () => {
    expect(offered(rolled, 'white')).toEqual(['friendly']);
    expect(offered(moved, 'white')).toEqual(['my-move', 'friendly']);
    expect(offered(done, 'white')).toEqual(['friendly']);
  });

  test("about the other one's move: from their move until this player moves", () => {
    expect(offered(rolled, 'black')).toEqual(['friendly']);
    for (const match of [moved, done, play(done, roll('black', 2, 1))]) expect(offered(match, 'black')).toEqual(['their-move', 'friendly']);
    expect(offered(play(done, roll('black', 2, 1), blacks(12, 2)), 'black')).toEqual(['my-move', 'friendly']);
  });

  test('two lines are only for someone who cannot move', () => {
    const closed = 'وين رايح؟ كله مسكّر';
    const stuck = play(position({ 24: 2 }, { 18: 2, 20: 2 }), roll('white', 6, 4));
    expect(words(stuck, 'black')).toContain(closed);
    expect(words(play(stuck, end('white')), 'black')).toContain(closed);
    expect(words(done, 'black')).not.toContain(closed);
  });

  test('pinning the mother: until Done, or on the result when it wins at once', () => {
    const on = play(position({ 24: 1, 5: 3, 8: 2 }, { 1: 1, 12: 4 }), roll('white', 4, 3), move(5, 4));
    expect(on.game!.outcome).toBeNull();
    expect(offered(on, 'white')).toEqual(['mother', 'my-move', 'friendly']);
    expect(offered(play(on, move(8, 3), end('white')), 'white')).toEqual(['friendly']);
    const won = play(position({ 5: 3, 8: 2 }, { 1: 1, 12: 4 }), roll('white', 4, 3), move(5, 4));
    expect(offered(won, 'white')).toEqual(['mother', 'won', 'friendly']);
  });

  test('when the other one is late, and never about being late oneself', () => {
    expect(offered(done, 'white', true)).toEqual(['late', 'friendly']);
    expect(offered(done, 'black', true)).toEqual(['their-move', 'friendly']);
  });

  test('at the end', () => {
    const over = play(level(), { type: 'resign', player: 'white' });
    expect(offered(over, 'black')).toEqual(['won', 'friendly']);
    expect(offered(over, 'white')).toEqual(['their-move', 'friendly']);
    expect(words(over, 'white')).not.toContain('بسيطة!');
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
    expect(findLine('won-99')).toBeNull();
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
    const said = (from: Match, to: Match, who: Player, random: () => number) =>
      computerRemark(from, to, who, random)?.lines.map((line) => findLine(line)!.about ?? line.replace(/-\d+$/, ''))[0] ?? null;
    expect(said(rolled, pinned, 'black', always)).toBeNull();
    expect(said(play(pinned, move(13, 2)), over, 'white', always)).toBe('pin');
    expect(said(play(pinned, move(13, 2)), over, 'black', always)).toBe('good');
    expect(said(play(pinned, move(13, 2)), over, 'black', never)).toBeNull();
    const weak = play(level(), roll('white', 2, 1), move(13, 2), move(8, 1));
    expect(said(weak, play(weak, end('white')), 'black', always)).toBe('bad');
    const resigned = play(level(), { type: 'resign', player: 'white' });
    expect(said(level(), resigned, 'black', never)).toBe('won');
    expect(said(level(), resigned, 'white', never)).toBe('good');
  });
  test('never says the same line twice running', () => {
    expect(pickLine(['won-0', 'won-1'], 'won-0', always)).toBe('won-1');
  });
});
