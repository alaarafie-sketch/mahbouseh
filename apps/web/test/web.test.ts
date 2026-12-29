import { DEFAULT_HOUSE_RULES, type BoardSetup, type Dice, type Player, createBoard, createGame, rollDice } from '@mahbouseh/engine';
import { describe, expect, test } from 'vitest';
import { ROLL_NAMES, rollName } from '../src/i18n/roll-names.js';
import { formatNumber } from '../src/i18n/strings.js';
import { destinationsFrom } from '../src/lib/destinations.js';
import { boardLayout } from '../src/lib/layout.js';
import { rollDie } from '../src/platform/dice.js';

const at = (setup: BoardSetup, player: Player, dice: Dice) =>
  rollDice(createGame(DEFAULT_HOUSE_RULES, player, createBoard(setup)), dice);
const summary = (...args: Parameters<typeof destinationsFrom>) =>
  Object.fromEntries(destinationsFrom(...args).map((d) => [d.to, d.moves.map((m) => m.die).join('+')]));

describe('destinations of one checker', () => {
  test('includes the point reached with both dice', () => {
    const game = at({ white: { 24: 2 }, black: { 1: 2 } }, 'white', [6, 3]);
    expect(summary(game, 24)).toEqual({ 18: '6', 21: '3', 15: '3+6' });
  });

  test('goes through the open point when the other is blocked', () => {
    const game = at({ white: { 24: 2 }, black: { 21: 2 } }, 'white', [6, 3]);
    expect(summary(game, 24)).toEqual({ 18: '6', 15: '6+3' });
  });

  test('bears off with the smallest die that will do', () => {
    const game = at({ white: { 2: 2 }, black: { 24: 1 } }, 'white', [5, 3]);
    expect(summary(game, 2)).toEqual({ off: '3' });
  });

  test('a double can take one checker four steps', () => {
    const game = at({ white: { 24: 1 }, black: { 1: 2 } }, 'white', [2, 2]);
    expect(summary(game, 24)).toEqual({ 22: '2', 20: '2+2', 18: '2+2+2', 16: '2+2+2+2' });
  });
});

describe('board layout', () => {
  for (const [width, height] of [[378, 560], [308, 400], [560, 370], [1000, 800]] as const) {
    for (const viewer of ['white', 'black'] as const) {
      test(`${width}x${height} seen by ${viewer}: home bottom right, every checker on its own point`, () => {
        const layout = boardLayout(width, height, viewer);
        const home = viewer === 'white' ? 1 : 24;
        const start = viewer === 'white' ? 24 : 1;
        expect(layout.isTop(home)).toBe(false);
        expect(layout.isTop(start)).toBe(true);
        expect(layout.pointX(home)).toBeGreaterThan(layout.width * 0.9);
        expect(layout.pointX(start)).toBe(layout.pointX(home));
        for (let point = 1; point <= 24; point++) {
          for (const pinned of [false, true]) {
            for (let index = 0; index < 14; index++) {
              const { x, y } = layout.checker(point, index, 14, pinned);
              expect(layout.pointFrom(x, y)).toBe(point);
            }
          }
        }
      });
    }
  }
});

test('every roll has a traditional name, whichever die comes first', () => {
  expect(Object.keys(ROLL_NAMES)).toHaveLength(21);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) expect(rollName([a, b])).not.toBe('');
  expect(rollName([5, 6])).toBe('شيش بيش');
});

test('Arabic numbers use the digits used in Syria', () => {
  expect(formatNumber(360, 'ar')).toBe('٣٦٠');
  expect(formatNumber(360, 'en')).toBe('360');
});

test('the dice are fair', () => {
  const counts = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60_000; i++) counts[rollDie() - 1]!++;
  for (const count of counts) expect(Math.abs(count - 10_000)).toBeLessThan(600);
});
