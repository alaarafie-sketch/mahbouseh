import type { HouseRules } from '@mahbouseh/engine';
import type { Level } from './choose.js';
import { Network, type Weights } from './network.js';
import playOn from './weights/play-on.json' with { type: 'json' };
import playOnSimple from './weights/play-on-simple.json' with { type: 'json' };
import winImmediately from './weights/win-immediately.json' with { type: 'json' };
import winImmediatelySimple from './weights/win-immediately-simple.json' with { type: 'json' };

export { type Level, type Situation, LEVELS, chooseTurn, situationOf } from './choose.js';

/** Hard has the full judgement. Easy and Medium share a simpler one, trained for less time. */
const WEIGHTS: Record<HouseRules['motherPinnedWhileAtRisk'], { full: Weights; simple: Weights }> = {
  'play-on': { full: playOn, simple: playOnSimple },
  'win-immediately': { full: winImmediately, simple: winImmediatelySimple },
};

const ready = new Map<Weights, Network>();

/** The trained network for these rules and this level. */
export function networkFor(rules: HouseRules, level: Level): Network {
  const weights = WEIGHTS[rules.motherPinnedWhileAtRisk][level === 'hard' ? 'full' : 'simple'];
  let network = ready.get(weights);
  if (!network) {
    network = new Network(weights);
    ready.set(weights, network);
  }
  return network;
}
