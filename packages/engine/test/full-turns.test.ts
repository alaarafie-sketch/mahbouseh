import { expect, test } from 'vitest';
import { type Game, legalMoves, legalTurns, playMove } from '../src/index.js';
import { rulesWith } from './helpers.js';
import { playRandomGame } from './random-play.js';

/** Finds every final board by playing one legal move at a time. */
function walk(game: Game, found: Set<string>, seen: Set<string>): void {
  const key = JSON.stringify([game.board, game.turn!.diceLeft]);
  if (seen.has(key)) return;
  seen.add(key);
  const moves = legalMoves(game);
  if (moves.length === 0) found.add(JSON.stringify(game.board));
  for (const move of moves) walk(playMove(game, move), found, seen);
}

for (const motherPinnedWhileAtRisk of ['play-on', 'win-immediately'] as const) {
  test(`whole turns match playing move by move ("${motherPinnedWhileAtRisk}")`, { timeout: 120_000 }, () => {
    let compared = 0;
    for (let seed = 1; seed <= 25; seed++) {
      playRandomGame(200_000 + seed, rulesWith({ motherPinnedWhileAtRisk }), (game) => {
        const turns = legalTurns(game.board, game.player, game.turn!.dice, game.rules);
        const expected = new Set<string>();
        if (legalMoves(game).length > 0) walk(game, expected, new Set());
        expect(turns.map((turn) => JSON.stringify(turn.board)).sort()).toEqual([...expected].sort());
        // The listed moves must really be playable, in order, and reach that board and ending.
        const sample = turns[compared % Math.max(1, turns.length)];
        if (sample) {
          const played = sample.moves.reduce(playMove, game);
          expect(played.board).toEqual(sample.board);
          expect(played.outcome?.kind).toBe(sample.ending?.kind);
        }
        compared++;
      });
    }
    expect(compared).toBeGreaterThan(1000);
  });
}
