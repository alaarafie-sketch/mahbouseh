/** Prints one full random game as text: npm run demo [seed] */
import {
  type Board, type Player, DEFAULT_HOUSE_RULES, createGame, endTurn, isMotherPinned, legalMoves,
  playMove, pointAt, raceDistance, rollDice,
} from '../src/index.js';
import { randomDie, seededRandom } from '../test/helpers.js';

const seed = Number(process.argv[2]) || Math.floor(Math.random() * 1e6);
const random = seededRandom(seed);

function cell(board: Board, point: number): string {
  const { owner, count, pinned } = pointAt(board, point);
  if (!owner) return '  .  ';
  const letter = owner === 'white' ? 'W' : 'B';
  const under = pinned ? (owner === 'white' ? '/b' : '/w') : '';
  return `${letter}${count}${under}`.padStart(4).padEnd(5);
}
function draw(board: Board): void {
  const row = (points: number[], show: (n: number) => string) => console.log(points.map(show).join(''));
  const top = Array.from({ length: 12 }, (_, i) => 13 + i);
  const bottom = Array.from({ length: 12 }, (_, i) => 12 - i);
  const label = (n: number) => String(n).padStart(3).padEnd(5);
  row(top, label);
  row(top, (n) => cell(board, n));
  console.log();
  row(bottom, (n) => cell(board, n));
  row(bottom, label);
  const side = (p: Player) => `${p}: race ${raceDistance(board, p)}, off ${board.off[p]}${isMotherPinned(board, p) ? ', MOTHER PINNED' : ''}`;
  console.log(`${side('white')}   |   ${side('black')}\n`);
}

console.log(`Random game, seed ${seed}. W/B = who is on top, "/w" or "/b" = a pinned checker underneath.\n`);
let game = createGame(DEFAULT_HOUSE_RULES, 'white');
draw(game.board);
for (let turn = 1; !game.outcome; turn++) {
  const player = game.player;
  game = rollDice(game, [randomDie(random), randomDie(random)]);
  for (let options = legalMoves(game); options.length > 0; options = legalMoves(game)) {
    game = playMove(game, options[Math.floor(random() * options.length)]!);
  }
  const { dice, moves } = game.turn!;
  const text = moves.map((m) => `${m.from}/${m.to}`).join(' ') || 'no legal move, turn passes';
  console.log(`${turn}. ${player} rolls ${dice.join('-')}: ${text}`);
  draw(game.board);
  if (!game.outcome) game = endTurn(game);
}
console.log('Result:', game.outcome);
