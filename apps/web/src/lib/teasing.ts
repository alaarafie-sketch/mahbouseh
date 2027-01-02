import { type Board, type Match, type Player, isMotherPinned, isPinnedOn, opponentOf, raceDistance } from '@mahbouseh/engine';
import { type Situation, TEASES, lineId } from '../i18n/teases.js';

/** How much shorter the way home has to be to boast about it. */
const WELL_AHEAD = 50;
/** An unequal roll worth this little is a weak one. */
const WEAK_ROLL = 4;
/** More situations than this at once would be too many lines to choose from. */
const MOST_SITUATIONS = 3;

const pinsOn = (board: Board, player: Player): number[] =>
  board.points.map((_, i) => i + 1).filter((point) => isPinnedOn(board, player, point));

/** Everything `me` could tease the other player about now, the most important first. */
export function situationsFor(match: Match, me: Player, waitedLong = false): Situation[] {
  const { game } = match;
  if (!game) return ['friendly'];
  const { outcome, board } = game;
  if (outcome) {
    if (outcome.kind === 'draw') return ['friendly'];
    if (outcome.winner !== me) return ['lost', 'friendly'];
    // Pinning the mother often ends the game at once, and deserves its own words.
    return outcome.winType === 'mother' && !outcome.resigned ? ['mother', 'won', 'friendly'] : ['won', 'friendly'];
  }

  const you = opponentOf(me);
  const [mine, yours] = game.player === me ? [game.turn, game.lastTurn] : [game.lastTurn, game.turn];
  const since = (turn: typeof mine, player: Player) => {
    const before = turn ? pinsOn(turn.boardBefore, player) : pinsOn(board, player);
    const now = pinsOn(board, player);
    return { caught: now.some((point) => !before.includes(point)), freed: before.some((point) => !now.includes(point)) };
  };
  const caught = since(mine, you);
  const myPin: Situation[] = [];
  if (mine && isMotherPinned(board, you) && !isMotherPinned(mine.boardBefore, you)) myPin.push('mother');
  else if (caught.caught) myPin.push('pinned');
  const myDice: Situation[] = mine && mine.dice[0] === mine.dice[1] && mine.maxDice === 4 ? ['double'] : [];
  const theirs: Situation[] = [];
  if (since(yours, me).caught || caught.freed) theirs.push('escaped');
  if (yours) {
    const [one, two] = yours.dice;
    if (yours.maxDice === 0) theirs.push('stuck');
    else if (yours.maxDice === 1 || (one !== two && one + two <= WEAK_ROLL)) theirs.push('weak-roll');
  }
  // What this player is doing at the moment matters more than what the other one did before it.
  const myMoment = game.player === me && game.turn;
  const found = [...myPin, ...(myMoment ? [...myDice, ...theirs] : [...theirs, ...myDice])];
  if (waitedLong && game.player === you) found.push('slow');
  if (raceDistance(board, you) - raceDistance(board, me) >= WELL_AHEAD) found.push('ahead');
  return [...found, 'friendly'];
}

/** From this player's roll until the other one rolls. Only they can tell whether it was a good move. */
function canBoast({ game }: Match, me: Player): boolean {
  if (!game || game.outcome) return false;
  const mine = game.player === me ? game.turn : game.turn ? null : game.lastTurn;
  return Boolean(mine && mine.maxDice > 0);
}

/** The lines to offer: for the most important situations, and the friendly ones. */
export function linesFor(match: Match, me: Player, waitedLong: boolean): string[] {
  const found = situationsFor(match, me, waitedLong).filter((situation) => situation !== 'friendly');
  if (canBoast(match, me) && !found.includes('double')) {
    const urgent = found.filter((situation) => ['mother', 'pinned', 'slow'].includes(situation));
    found.splice(0, found.length, ...urgent, 'double', ...found.filter((situation) => !urgent.includes(situation)));
  }
  return [...found.slice(0, MOST_SITUATIONS), 'friendly' as const].flatMap((situation) =>
    TEASES[situation].map((_, index) => lineId(situation, index)),
  );
}

/** How often the computer says something, out of one. It should be funny, not tiring. */
const CHANCE: Readonly<Record<Situation, number>> = {
  won: 1, lost: 1, mother: 1, pinned: 0.4, escaped: 0.4, stuck: 0.5, 'weak-roll': 0.35, double: 0.4, slow: 1, ahead: 0.1, friendly: 0.03,
};

/** Worth a comment from the computer when the match has just gone from one state to the next, or null. */
export function computerRemark(before: Match, after: Match, computer: Player, random: () => number): Situation | null {
  const was = before.game;
  const is = after.game;
  if (!is) return null;
  const say = (...about: Situation[]) =>
    situationsFor(after, computer).find((situation) => about.includes(situation) && random() < CHANCE[situation]) ?? null;
  if (is.outcome) return was?.outcome ? null : say('mother', 'won', 'lost');
  if (!was || before.gameNumber !== after.gameNumber) return null;
  const person = opponentOf(computer);
  // After its own turn, after the person's roll, and after the person's turn.
  if (is.player === person && was.player === computer) return say('mother', 'pinned', 'double', 'ahead');
  if (is.player === person && is.turn && !was.turn) return say('stuck', 'weak-roll');
  if (is.player === computer && was.player === person) return say('escaped', 'friendly');
  return null;
}

/** A line for a situation, but not the one said last. */
export function pickLine(situation: Situation, last: string | null, random: () => number): string {
  const lines = TEASES[situation].map((_, index) => lineId(situation, index)).filter((id) => id !== last);
  return lines[Math.floor(random() * lines.length)]!;
}
