import {
  type BoardSetup,
  type Dice,
  type Die,
  type Game,
  type HouseRules,
  type Match,
  type Player,
  DEFAULT_HOUSE_RULES,
  createBoard,
  createGame,
  createMatch,
  legalMoves,
  playMove,
  rollDice,
} from '../src/index.js';

export const rulesWith = (changes: Partial<HouseRules> = {}): HouseRules => ({
  ...DEFAULT_HOUSE_RULES,
  ...changes,
});

/** A game at a set position with the dice already rolled. */
export const position = (
  setup: BoardSetup,
  player: Player,
  dice: Dice,
  rules: HouseRules = DEFAULT_HOUSE_RULES,
): Game => rollDice(createGame(rules, player, createBoard(setup)), dice);

/** Plays moves given as [from, die]. */
export const play = (game: Game, ...moves: [from: number, die: Die][]): Game =>
  moves.reduce((g, [from, die]) => playMove(g, { from, die }), game);

/** Legal moves as readable text, for example "13/10" or "4/off". */
export const legal = (game: Game): string[] =>
  legalMoves(game).map((m) => `${m.from}/${m.to}`).sort();

/** A match already under way, at a set position and score. */
export const matchAt = (
  setup: BoardSetup,
  starter: Player,
  score: { white: number; black: number },
  rules: HouseRules = DEFAULT_HOUSE_RULES,
): Match => ({
  ...createMatch(rules),
  score,
  gameNumber: 1,
  game: createGame(rules, starter, createBoard(setup)),
});

/** A small seeded generator (mulberry32), so a failing random game can be replayed. */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomDie = (random: () => number): Die => (1 + Math.floor(random() * 6)) as Die;
