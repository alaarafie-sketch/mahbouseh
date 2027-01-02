import { type Board, type Game, type Match, type Player, type Turn, isMotherPinned, isPinnedOn, opponentOf } from '@mahbouseh/engine';
import { type About, type Situation, TEASES, lineId } from '../i18n/teases.js';

/** An unequal roll worth this little is a weak one. */
const WEAK_ROLL = 4;

/** The lines of one situation that are about one of these things, or all of them. */
function pick(situation: Situation, ...about: About[]): string[] {
  return TEASES[situation].flatMap((line, index) =>
    about.length === 0 || (line.about && about.includes(line.about)) ? [lineId(situation, index)] : [],
  );
}

const pinnedMother = (board: Board, { boardBefore }: Turn, victim: Player) =>
  isMotherPinned(board, victim) && !isMotherPinned(boardBefore, victim);

const pinsOn = (board: Board, victim: Player): number[] =>
  board.points.map((_, i) => i + 1).filter((point) => isPinnedOn(board, victim, point));

/** The turn of the other player, from their first move until this player moves. */
function theirMove({ player, turn, lastTurn }: Game, me: Player): Turn | null {
  if (player === me) return turn?.moves.length ? null : (lastTurn ?? null);
  return turn && (turn.moves.length > 0 || turn.maxDice === 0) ? turn : null;
}

/** The lines `me` can choose from now. Whether a move was good or bad is for them to say. */
export function linesFor({ game }: Match, me: Player, waitedLong: boolean): string[] {
  const anytime = pick('friendly');
  if (!game) return anytime;
  const { outcome, board, turn, player } = game;
  if (outcome) {
    if (outcome.kind === 'draw') return anytime;
    if (outcome.winner !== me) return [...pick('their-move', 'good'), ...anytime];
    // Pinning the mother often ends the game at once, before there is a turn to finish.
    return [...(outcome.winType === 'mother' && !outcome.resigned ? pick('mother') : []), ...pick('won'), ...anytime];
  }
  if (waitedLong && player !== me) return [...pick('late'), ...anytime];
  if (player === me && turn && turn.moves.length > 0) {
    return [...(pinnedMother(board, turn, opponentOf(me)) ? pick('mother') : []), ...pick('my-move'), ...anytime];
  }
  const theirs = theirMove(game, me);
  if (!theirs) return anytime;
  // Nobody has done well with a roll they could not play.
  const lines = theirs.maxDice === 0 ? [...pick('their-move', 'stuck'), ...pick('their-move', 'bad')] : pick('their-move', 'bad', 'good');
  return [...lines, ...anytime];
}

/** What the computer could say, and how often it does, out of one. It should be funny, not tiring. */
interface Remark {
  readonly lines: readonly string[];
  readonly chance: number;
  /** Too good to keep quiet about, even when it has just spoken. */
  readonly urgent?: true;
}

/** What the computer says to a person who takes too long. */
export const LATE_LINES: readonly string[] = pick('late');

/** What the computer has to say when the match has just gone from one state to the next, or null. */
export function computerRemark(before: Match, after: Match, computer: Player, random: () => number): Remark | null {
  const was = before.game;
  const is = after.game;
  if (!is) return null;
  const person = opponentOf(computer);
  const say = (...remarks: (Remark | false)[]) => remarks.find((remark) => remark && random() < remark.chance) || null;
  const { outcome, board, lastTurn } = is;
  if (outcome) {
    if (was?.outcome || outcome.kind === 'draw') return null;
    if (outcome.winner === person) return say({ lines: pick('their-move', 'good'), chance: 1, urgent: true });
    const mother = outcome.winType === 'mother' && !outcome.resigned;
    return say({ lines: pick(mother ? 'mother' : 'won'), chance: 1, urgent: true });
  }
  // It speaks when a turn has ended, its own or the person's.
  if (!was || !lastTurn || before.gameNumber !== after.gameNumber || was.player === is.player) return null;
  const { dice, maxDice, boardBefore } = lastTurn;
  const victim = is.player;
  const newPin = pinsOn(board, victim).some((point) => !isPinnedOn(boardBefore, victim, point));
  const greatDouble = dice[0] === dice[1] && maxDice === 4;
  if (victim === person) {
    return say(
      pinnedMother(board, lastTurn, person) && { lines: pick('mother'), chance: 1, urgent: true },
      newPin && { lines: pick('my-move', 'pin'), chance: 0.4 },
      greatDouble && { lines: pick('my-move', 'luck'), chance: 0.4 },
    );
  }
  const escaped = pinsOn(boardBefore, person).some((point) => !isPinnedOn(board, person, point));
  const weak = maxDice === 1 || (dice[0] !== dice[1] && dice[0] + dice[1] <= WEAK_ROLL);
  return say(
    maxDice === 0 && { lines: pick('their-move', 'stuck', 'bad'), chance: 0.5 },
    (newPin || escaped || greatDouble) && { lines: pick('their-move', 'good'), chance: 0.4 },
    weak && { lines: pick('their-move', 'bad'), chance: 0.35 },
    { lines: pick('friendly'), chance: 0.03 },
  );
}

/** One of the lines, but not the one said last. */
export function pickLine(lines: readonly string[], last: string | null, random: () => number): string {
  const fresh = lines.filter((id) => id !== last);
  return fresh[Math.floor(random() * fresh.length)]!;
}
