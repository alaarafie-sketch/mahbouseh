import type { Player } from './board.js';
import { RuleError } from './errors.js';
import {
  type Game,
  type Outcome,
  createGame,
  endTurn,
  playMove,
  resignGame,
  rollDice,
  undoMove,
} from './game.js';
import { type Dice, type Die, type WinType, isDie } from './moves.js';
import { type HouseRules, isHouseRules } from './rules.js';

export type Score = Readonly<Record<Player, number>>;

/** A race to the target score (برتية). Plain data, safe to store or send as JSON. */
export interface Match {
  readonly rules: HouseRules;
  readonly score: Score;
  /** null until the opening roll decides who starts the first game. */
  readonly game: Game | null;
  /** Games started so far, including draws. */
  readonly gameNumber: number;
  /** The last opening roll, kept so a tie can be shown before rolling again. */
  readonly openingRoll: Readonly<Record<Player, Die>> | null;
  readonly winner: Player | null;
}

/**
 * Everything that can happen in a match. Dice arrive inside the action from a trusted source:
 * the server online, or the device itself when playing locally.
 */
export type MatchAction =
  | { readonly type: 'opening-roll'; readonly white: Die; readonly black: Die }
  | { readonly type: 'roll'; readonly player: Player; readonly dice: Dice }
  | { readonly type: 'move'; readonly player: Player; readonly from: number; readonly die: Die }
  | { readonly type: 'undo'; readonly player: Player }
  | { readonly type: 'end-turn'; readonly player: Player }
  | { readonly type: 'resign'; readonly player: Player }
  | { readonly type: 'next-game' };

export function createMatch(rules: HouseRules): Match {
  if (!isHouseRules(rules)) throw new RuleError('invalid-rules', 'Unknown house rules');
  return {
    rules: { ...rules },
    score: { white: 0, black: 0 },
    game: null,
    gameNumber: 0,
    openingRoll: null,
    winner: null,
  };
}

/** Returns the next state, or throws a RuleError and changes nothing. */
export function applyAction(match: Match, action: MatchAction): Match {
  switch (action.type) {
    case 'opening-roll':
      return openingRoll(match, action.white, action.black);
    case 'next-game':
      return nextGame(match);
    case 'resign':
      return withGame(match, resignGame(requireGame(match), action.player));
    case 'roll':
      return withGame(match, rollDice(gameOnTurn(match, action.player), action.dice));
    case 'move':
      return withGame(match, playMove(gameOnTurn(match, action.player), action));
    case 'undo':
      return withGame(match, undoMove(gameOnTurn(match, action.player)));
    case 'end-turn':
      return withGame(match, endTurn(gameOnTurn(match, action.player)));
  }
}

/** The points a win adds to the winner's score. */
export function pointsFor(winType: WinType, rules: HouseRules, winnerScore: number): number {
  switch (winType) {
    case 'normal':
      return 1;
    case 'mars':
      return 2;
    case 'mother':
      return rules.motherWinValue === 'match' ? rules.matchTarget - winnerScore : 2;
  }
}

function openingRoll(match: Match, white: Die, black: Die): Match {
  if (match.game) throw new RuleError('wrong-phase', 'The match has already started');
  if (!isDie(white) || !isDie(black)) throw new RuleError('invalid-dice', 'A die is from 1 to 6');
  const rolled: Match = { ...match, openingRoll: { white, black } };
  return white === black ? rolled : startGame(rolled, white > black ? 'white' : 'black');
}

function nextGame(match: Match): Match {
  const { outcome, starter } = requireGame(match);
  if (!outcome) throw new RuleError('wrong-phase', 'The current game is not over');
  if (match.winner) throw new RuleError('wrong-phase', 'The match is over');
  return startGame(match, outcome.kind === 'win' ? outcome.winner : starter);
}

const startGame = (match: Match, starter: Player): Match => ({
  ...match,
  game: createGame(match.rules, starter),
  gameNumber: match.gameNumber + 1,
});

function withGame(match: Match, game: Game): Match {
  return game.outcome ? scoreGame({ ...match, game }, game.outcome) : { ...match, game };
}

function scoreGame(match: Match, outcome: Outcome): Match {
  if (outcome.kind === 'draw') return match;
  const { winner, winType } = outcome;
  const total = match.score[winner] + pointsFor(winType, match.rules, match.score[winner]);
  return {
    ...match,
    score: { ...match.score, [winner]: total },
    winner: total >= match.rules.matchTarget ? winner : null,
  };
}

function requireGame(match: Match): Game {
  if (!match.game) throw new RuleError('wrong-phase', 'Roll to see who starts first');
  return match.game;
}

function gameOnTurn(match: Match, player: Player): Game {
  const game = requireGame(match);
  if (!game.outcome && game.player !== player) {
    throw new RuleError('not-your-turn', `It is not ${player}'s turn`);
  }
  return game;
}
