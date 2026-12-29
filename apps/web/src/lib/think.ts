import { type Level, type Situation, chooseTurn, networkFor } from '@mahbouseh/ai';
import type { Move } from '@mahbouseh/engine';

export interface Question {
  readonly id: number;
  readonly situation: Situation;
  readonly level: Level;
}
export interface Answer {
  readonly id: number;
  readonly moves: readonly Move[];
}

export const answer = ({ id, situation, level }: Question): Answer => ({
  id,
  moves: chooseTurn(situation, level, {
    network: networkFor(situation.rules, level),
    random: Math.random,
    now: () => performance.now(),
  }),
});
