import { type Board, type Player, initialBoard, isMotherPinned, opponentOf } from './board.js';
import { RuleError } from './errors.js';
import {
  type Dice,
  type Die,
  type Ending,
  type Move,
  applyToBoard,
  expandDice,
  findEnding,
  isDie,
  legalNextMoves,
  maxPlayableDice,
  withoutDie,
} from './moves.js';
import type { HouseRules } from './rules.js';

export type Outcome = Ending & { readonly resigned: boolean };

/** The turn being played. It can be undone move by move until endTurn(). */
export interface Turn {
  readonly dice: Dice;
  readonly diceLeft: readonly Die[];
  /** The most dice this roll allows, fixed when rolled. */
  readonly maxDice: number;
  readonly moves: readonly Move[];
  readonly boardBefore: Board;
}

/** One game (round). Plain data, safe to store or send as JSON. */
export interface Game {
  readonly rules: HouseRules;
  readonly starter: Player;
  readonly player: Player;
  readonly board: Board;
  /** null while waiting for the player to roll. */
  readonly turn: Turn | null;
  /** The other player's turn just finished, so it can be shown again. Absent before the first one. */
  readonly lastTurn?: Turn;
  readonly outcome: Outcome | null;
}

/** `board` can be given to start from a set position. */
export function createGame(rules: HouseRules, starter: Player, board: Board = initialBoard()): Game {
  return { rules, starter, player: starter, board, turn: null, outcome: null };
}

/** The dice come from outside: the engine never makes random numbers itself. */
export function rollDice(game: Game, dice: Dice): Game {
  requireRunning(game);
  if (game.turn) throw new RuleError('wrong-phase', 'The dice have already been rolled');
  if (!Array.isArray(dice) || dice.length !== 2 || !dice.every(isDie)) {
    throw new RuleError('invalid-dice', 'A roll is two dice from 1 to 6');
  }
  const diceLeft = expandDice(dice);
  return {
    ...game,
    turn: {
      dice,
      diceLeft,
      maxDice: maxPlayableDice(game.board, game.player, diceLeft, game.rules),
      moves: [],
      boardBefore: game.board,
    },
  };
}

/** Everything the current player may do next. Empty when they have to end their turn. */
export function legalMoves(game: Game): readonly Move[] {
  const { turn } = game;
  if (!turn || game.outcome) return [];
  const diceToUse = turn.maxDice - turn.moves.length;
  return legalNextMoves(game.board, game.player, turn.diceLeft, diceToUse, game.rules);
}

/** Has the player rolled, with nothing at all to play? The turn should then pass. */
export const mustPass = (game: Game): boolean =>
  !game.outcome && game.turn !== null && game.turn.maxDice === 0;

export function playMove(game: Game, choice: Pick<Move, 'from' | 'die'>): Game {
  const turn = requireTurn(game);
  const move = legalMoves(game).find((m) => m.from === choice.from && m.die === choice.die);
  if (!move) {
    throw new RuleError('illegal-move', `Cannot move from ${choice.from} with a ${choice.die}`);
  }
  const board = applyToBoard(game.board, game.player, move);
  const ending = findEnding(board, game.player, game.rules);
  return {
    ...game,
    board,
    turn: { ...turn, diceLeft: withoutDie(turn.diceLeft, move.die), moves: [...turn.moves, move] },
    outcome: ending ? { ...ending, resigned: false } : null,
  };
}

/** Takes back the last move of this turn. Not possible once the game has ended. */
export function undoMove(game: Game): Game {
  const turn = requireTurn(game);
  if (turn.moves.length === 0) throw new RuleError('nothing-to-undo', 'No move to undo');
  const moves = turn.moves.slice(0, -1);
  return {
    ...game,
    board: moves.reduce((board, move) => applyToBoard(board, game.player, move), turn.boardBefore),
    turn: {
      ...turn,
      moves,
      diceLeft: moves.reduce((left, move) => withoutDie(left, move.die), expandDice(turn.dice)),
    },
  };
}

/** "Done", or passing when there is nothing to play. */
export function endTurn(game: Game): Game {
  const lastTurn = requireTurn(game);
  if (legalMoves(game).length > 0) {
    throw new RuleError('moves-remaining', 'There are still dice to play');
  }
  return { ...game, player: opponentOf(game.player), turn: null, lastTurn };
}

/** Either player may resign at any time, whoever's turn it is. */
export function resignGame(game: Game, player: Player): Game {
  requireRunning(game);
  // Resigning cannot be used to avoid the cost of a pinned mother.
  const winType = isMotherPinned(game.board, player)
    ? 'mother'
    : game.board.off[player] === 0
      ? 'mars'
      : 'normal';
  return {
    ...game,
    outcome: { kind: 'win', winner: opponentOf(player), winType, resigned: true },
  };
}

function requireRunning(game: Game): void {
  if (game.outcome) throw new RuleError('wrong-phase', 'The game is over');
}

function requireTurn(game: Game): Turn {
  requireRunning(game);
  if (!game.turn) throw new RuleError('wrong-phase', 'Roll the dice first');
  return game.turn;
}
