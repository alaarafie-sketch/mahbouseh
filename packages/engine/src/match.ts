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

/**
 * Two players going on for as long as they like: one race to the target score (برتية) after
 * another. Plain data, safe to store or send as JSON.
 */
export interface Match {
  readonly rules: HouseRules;
  /** Points in the race being played. */
  readonly score: Score;
  /** Races won so far. Missing from matches saved before they were counted: read it with `matchesWon`. */
  readonly matchesWon?: Score;
  /** null until the opening roll decides who starts the first game. */
  readonly game: Game | null;
  /** Games started so far, including draws. */
  readonly gameNumber: number;
  /** The last opening roll, kept so a tie can be shown before rolling again. */
  readonly openingRoll: Readonly<Record<Player, Die>> | null;
  /** Who has just won the race, until the next game starts a new one. */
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

const NOTHING: Score = { white: 0, black: 0 };

export function createMatch(rules: HouseRules): Match {
  if (!isHouseRules(rules)) throw new RuleError('invalid-rules', 'Unknown house rules');
  return {
    rules: { ...rules },
    score: NOTHING,
    matchesWon: NOTHING,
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

export const matchesWon = (match: Match): Score =>
  match.matchesWon ?? (match.winner ? { ...NOTHING, [match.winner]: 1 } : NOTHING);

/** Is this win worth a whole match by itself? It then leaves the score of the race as it was. */
export const winsWholeMatch = (winType: WinType, rules: HouseRules): boolean =>
  winType === 'mother' && rules.motherWinValue === 'match';

/** The points a win adds to the winner's score. */
export function pointsFor(winType: WinType, rules: HouseRules): number {
  if (winsWholeMatch(winType, rules)) return 0;
  return winType === 'normal' ? 1 : 2;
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
  // After a won match the next one starts from nothing, and the same way: the winner goes first.
  const next: Match = match.winner ? { ...match, score: NOTHING, matchesWon: matchesWon(match), winner: null } : match;
  return startGame(next, outcome.kind === 'win' ? outcome.winner : starter);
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
  const total = match.score[winner] + pointsFor(winType, match.rules);
  const reached = total >= match.rules.matchTarget;
  const won = matchesWon(match);
  return {
    ...match,
    score: { ...match.score, [winner]: total },
    matchesWon: reached || winsWholeMatch(winType, match.rules) ? { ...won, [winner]: won[winner] + 1 } : won,
    winner: reached ? winner : null,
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
