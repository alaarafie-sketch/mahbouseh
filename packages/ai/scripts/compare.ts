/** Plays levels against each other: npm run compare -w @mahbouseh/ai -- <level> <level> <seconds> [rule] [seed] */
import { type Game, DEFAULT_HOUSE_RULES, createGame, endTurn, playMove, rollDice } from '@mahbouseh/engine';
import { type Level, chooseTurn, networkFor, situationOf } from '../src/index.js';
import { roll, seededRandom } from './self-play.js';

const [first = 'medium', second = 'easy', seconds = '30', rule = 'play-on', seed = '1'] = process.argv.slice(2);
const rules = { ...DEFAULT_HOUSE_RULES, motherPinnedWhileAtRisk: rule as 'play-on' | 'win-immediately' };
const random = seededRandom(Number(seed) + 555);
const tally: Record<string, number> = {};
let games = 0;
let wins = 0;
let draws = 0;
let points = 0;
let slowest = 0;
const stop = Date.now() + Number(seconds) * 1000;
while (Date.now() < stop) {
  // Swap colours and starter every game, so neither level has an advantage.
  const levels = { white: games % 2 ? second : first, black: games % 2 ? first : second } as Record<'white' | 'black', Level>;
  let game: Game = createGame(rules, games % 4 < 2 ? 'white' : 'black');
  while (!game.outcome) {
    game = rollDice(game, roll(random));
    const started = performance.now();
    const moves = chooseTurn(situationOf(game, { white: 0, black: 0 }), levels[game.player], { network: networkFor(rules, levels[game.player]), random, now: () => performance.now() });
    slowest = Math.max(slowest, performance.now() - started);
    for (const move of moves) game = playMove(game, move);
    if (!game.outcome) game = endTurn(game);
  }
  games++;
  const { outcome } = game;
  const kind = outcome.kind === 'win' ? outcome.winType : 'draw';
  tally[kind] = (tally[kind] ?? 0) + 1;
  if (outcome.kind === 'draw') draws++;
  else {
    const worth = outcome.winType === 'normal' ? 1 : 2;
    const won = levels[outcome.winner] === first && (first !== second || outcome.winner === 'white');
    wins += won ? 1 : 0;
    points += won ? worth : -worth;
  }
}
const decided = games - draws;
const share = wins / decided;
console.log(`${first} v ${second} (${rule}): ${games} games, ${first} wins ${(share * 100).toFixed(1)}% ± ${((196 * Math.sqrt((share * (1 - share)) / decided))).toFixed(1)}, ${(points / games).toFixed(2)} points a game, draws ${draws}, slowest move ${slowest.toFixed(0)} ms`, tally);
