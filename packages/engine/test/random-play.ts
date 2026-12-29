import {
  type Game,
  type HouseRules,
  createGame,
  distanceToOff,
  endTurn,
  findBoardProblem,
  legalMoves,
  playMove,
  raceDistance,
  rollDice,
} from '../src/index.js';
import { expect } from 'vitest';
import { randomDie, rulesWith, seededRandom } from './helpers.js';
import { referenceMoves } from './reference.js';

type AtRiskRule = HouseRules['motherPinnedWhileAtRisk'];

const TURN_LIMIT = 2000;

/** Plays one random game, checking the board after every single move. */
export function playRandomGame(seed: number, rules: HouseRules, onRoll?: (game: Game) => void) {
  const random = seededRandom(seed);
  let game = createGame(rules, random() < 0.5 ? 'white' : 'black');
  let turns = 0;
  let moves = 0;
  while (!game.outcome) {
    if (++turns > TURN_LIMIT) throw new Error(`Seed ${seed}: no result after ${TURN_LIMIT} turns`);
    game = rollDice(game, [randomDie(random), randomDie(random)]);
    onRoll?.(game);
    let options = legalMoves(game);
    while (options.length > 0) {
      const before = raceDistance(game.board, game.player);
      game = playMove(game, options[Math.floor(random() * options.length)]!);
      moves++;
      const problem = findBoardProblem(game.board);
      if (problem) throw new Error(`Seed ${seed}, turn ${turns}: ${problem}`);
      if (raceDistance(game.board, game.player) >= before) {
        throw new Error(`Seed ${seed}, turn ${turns}: a checker did not move forward`);
      }
      options = legalMoves(game);
    }
    if (!game.outcome) {
      if (game.turn!.moves.length !== game.turn!.maxDice) {
        throw new Error(`Seed ${seed}, turn ${turns}: dice were left unplayed`);
      }
      game = endTurn(game);
    }
  }
  return { outcome: game.outcome, turns, moves };
}

/** Plays many games and counts how they ended. Throws on any illegal state. */
export function playManyGames(count: number, motherPinnedWhileAtRisk: AtRiskRule) {
  const rules = rulesWith({ motherPinnedWhileAtRisk });
  const results = { normal: 0, mars: 0, mother: 0, draw: 0 };
  let moves = 0;
  let longest = 0;
  for (let seed = 1; seed <= count; seed++) {
    const game = playRandomGame(seed, rules);
    results[game.outcome.kind === 'win' ? game.outcome.winType : 'draw']++;
    moves += game.moves;
    longest = Math.max(longest, game.turns);
  }
  console.log(`${motherPinnedWhileAtRisk}: ${count} games, ${moves} moves, longest ${longest} turns,`, results);
  return results;
}

/** Compares the engine with the reference on every roll of many random games. */
export function compareWithReference(count: number, motherPinnedWhileAtRisk: AtRiskRule) {
  let compared = 0;
  for (let seed = 1; seed <= count; seed++) {
    playRandomGame(100_000 + seed, rulesWith({ motherPinnedWhileAtRisk }), (game) => {
      const engine = legalMoves(game)
        .map((move) => `${distanceToOff(game.player, move.from)}:${move.die}`)
        .sort();
      expect(engine).toEqual(referenceMoves(game));
      compared++;
    });
  }
  console.log(`${motherPinnedWhileAtRisk}: engine and reference agree on ${compared} rolls`);
}
