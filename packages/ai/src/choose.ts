import {
  type Board,
  type Dice,
  type Die,
  type FullTurn,
  type Game,
  type HouseRules,
  type Move,
  type Player,
  type Score,
  legalTurns,
  opponentOf,
} from '@mahbouseh/engine';
import { FEATURE_COUNT, encode } from './features.js';
import { resultValues } from './match-value.js';
import { type Network, RESULTS } from './network.js';

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: readonly Level[] = ['easy', 'medium', 'hard'];

/** Everything the choice may depend on. Only the dice already rolled are here: never later ones. */
export interface Situation {
  readonly board: Board;
  readonly player: Player;
  readonly dice: Dice;
  readonly rules: HouseRules;
  readonly score: Score;
}

export interface Tools {
  readonly network: Network;
  /** From 0 up to 1. Only Easy uses it. */
  readonly random: () => number;
  /** A clock in milliseconds, so Hard can stop in time. */
  readonly now: () => number;
  readonly timeLimit?: number;
}

/**
 * How often Easy strays from the best move, as a share of what the game is worth at this score.
 * Larger is weaker.
 */
const EASY_SPREAD = 0.055;
/** Hard looks further only into the most promising moves: this many, within this share of the best. */
const HARD_CANDIDATES = 8;
const HARD_MARGIN = 0.4;
const HARD_TIME = 1200;

const ALL_ROLLS: { dice: Dice; chance: number }[] = [];
for (let a = 1; a <= 6; a++) {
  for (let b = a; b <= 6; b++) {
    ALL_ROLLS.push({ dice: [a as Die, b as Die], chance: (a === b ? 1 : 2) / 36 });
  }
}

export function situationOf(game: Game, score: Score): Situation {
  if (!game.turn || game.outcome) throw new Error('The dice have not been rolled');
  return {
    board: game.turn.boardBefore,
    player: game.player,
    dice: game.turn.dice,
    rules: game.rules,
    score,
  };
}

/** The moves the computer plays for this roll. Empty when it has to pass. */
export function chooseTurn(situation: Situation, level: Level, tools: Tools): readonly Move[] {
  const { board, player, dice, rules, score } = situation;
  const turns = legalTurns(board, player, dice, rules);
  if (turns.length <= 1) return turns[0]?.moves ?? [];

  const judge = new Judge(tools.network, rules, score);
  const ranked = turns
    .map((turn) => ({ turn, value: judge.afterTurn(turn, player) }))
    .sort((a, b) => b.value - a.value);
  const best = ranked[0]!;
  if (level === 'medium' || best.turn.ending?.kind === 'win') return best.turn.moves;

  if (level === 'easy') {
    // The worse a move is, the less likely it is to be played, but mistakes do happen.
    const chances = ranked.map(({ value }) => Math.exp((value - best.value) / (EASY_SPREAD * judge.stake(player))));
    let pick = tools.random() * chances.reduce((sum, chance) => sum + chance, 0);
    return (ranked.find((_, i) => (pick -= chances[i]!) < 0) ?? best).turn.moves;
  }

  const started = tools.now();
  let choice = best.turn;
  let highest = -Infinity;
  for (const { turn, value } of ranked.slice(0, HARD_CANDIDATES)) {
    if (value < best.value - HARD_MARGIN * judge.stake(player)) break;
    if (highest > -Infinity && tools.now() - started > (tools.timeLimit ?? HARD_TIME)) break;
    const deeper = turn.ending ? value : judge.afterReplies(turn.board, player);
    if (deeper > highest) {
      highest = deeper;
      choice = turn;
    }
  }
  return choice.moves;
}

/** Puts a value on positions: the chance of winning the match, for the player who just moved. */
class Judge {
  private readonly features = new Float64Array(FEATURE_COUNT);
  private readonly values: Record<Player, Float64Array>;

  constructor(
    private readonly network: Network,
    private readonly rules: HouseRules,
    score: Score,
  ) {
    this.values = {
      white: resultValues(rules, score, 'white'),
      black: resultValues(rules, score, 'black'),
    };
  }

  /** The difference between winning and losing this game normally, as chance of winning the match. */
  stake(player: Player): number {
    const values = this.values[player];
    return values[RESULTS.indexOf('win-normal')]! - values[RESULTS.indexOf('lose-normal')]!;
  }

  afterTurn({ board, ending }: Pick<FullTurn, 'board' | 'ending'>, player: Player): number {
    const values = this.values[player];
    // A player's own move can only end the game as a win or a draw.
    if (ending) {
      return values[RESULTS.indexOf(ending.kind === 'draw' ? 'draw' : `win-${ending.winType}`)]!;
    }
    const forecast = this.network.run(encode(board, player, this.features));
    let value = 0;
    for (let i = 0; i < forecast.length; i++) value += forecast[i]! * values[i]!;
    return value;
  }

  /** Averages over every roll the opponent might get, assuming they then play their best move. */
  afterReplies(board: Board, player: Player): number {
    const opponent = opponentOf(player);
    let total = 0;
    for (const { dice, chance } of ALL_ROLLS) {
      const replies = legalTurns(board, opponent, dice, this.rules);
      let best = replies.length === 0 ? this.afterTurn({ board, ending: null }, opponent) : -Infinity;
      for (const reply of replies) best = Math.max(best, this.afterTurn(reply, opponent));
      total += chance * (1 - best);
    }
    return total;
  }
}
