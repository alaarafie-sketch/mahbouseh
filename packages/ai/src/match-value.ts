import { type HouseRules, type Player, type Score, type WinType, opponentOf, pointsFor, winsWholeMatch } from '@mahbouseh/engine';
import { RESULTS, RESULT_COUNT } from './network.js';

/** Roughly how often each kind of result happens between equal players, from self-play. */
const HOW_WON: Record<WinType, number> = { normal: 0.55, mars: 0.41, mother: 0.04 };

/**
 * The chance of winning the match from a score, between equal players. What leaves the score as
 * it was only puts the question off, so it can be left out: draws, and a mother worth a match.
 */
function chanceToWin(rules: HouseRules, mine: number, theirs: number, known: Map<string, number>): number {
  if (mine >= rules.matchTarget) return 1;
  if (theirs >= rules.matchTarget) return 0;
  const key = `${mine}-${theirs}`;
  const cached = known.get(key);
  if (cached !== undefined) return cached;
  let chance = 0;
  let counted = 0;
  for (const winType of ['normal', 'mars', 'mother'] as const) {
    if (winsWholeMatch(winType, rules)) continue;
    const half = HOW_WON[winType] / 2;
    const points = pointsFor(winType, rules);
    chance += half * (chanceToWin(rules, mine + points, theirs, known) + chanceToWin(rules, mine, theirs + points, known));
    counted += HOW_WON[winType];
  }
  chance /= counted;
  known.set(key, chance);
  return chance;
}

/** Winning instead of losing a match is worth 1. A whole match on the side is half of that, as nobody loses one for it. */
const MATCH_ON_THE_SIDE = 0.5;

/**
 * What each result is worth to a player at this match score: their chance of then winning the
 * match, and a match won or lost on the side. This is how the score and the house rules shape the computer's choices.
 */
export function resultValues(rules: HouseRules, score: Score, player: Player): Float64Array {
  const mine = score[player];
  const theirs = score[opponentOf(player)];
  const known = new Map<string, number>();
  const onTheSide = (type: WinType) => (winsWholeMatch(type, rules) ? MATCH_ON_THE_SIDE : 0);
  const winning = (type: WinType) => chanceToWin(rules, mine + pointsFor(type, rules), theirs, known) + onTheSide(type);
  const losing = (type: WinType) => chanceToWin(rules, mine, theirs + pointsFor(type, rules), known) - onTheSide(type);
  const values: Record<(typeof RESULTS)[number], number> = {
    'win-normal': winning('normal'),
    'win-mars': winning('mars'),
    'win-mother': winning('mother'),
    draw: chanceToWin(rules, mine, theirs, known),
    'lose-mother': losing('mother'),
    'lose-mars': losing('mars'),
    'lose-normal': losing('normal'),
  };
  return Float64Array.from({ length: RESULT_COUNT }, (_, i) => values[RESULTS[i]!]);
}
