import { expect, test } from 'vitest';
import { playManyGames } from './random-play.js';

test('13. 2500 random full games finish legally, 15 checkers each ("win-immediately")', { timeout: 300_000 }, () => {
  const results = playManyGames(2500, 'win-immediately');
  expect(results.normal).toBeGreaterThan(0);
  expect(results.mars).toBeGreaterThan(0);
  expect(results.mother).toBeGreaterThan(0);
  expect(results.draw).toBe(0);
});
