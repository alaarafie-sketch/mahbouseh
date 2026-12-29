import type { HouseRules } from '@mahbouseh/engine';
import { Network } from './network.js';
import playOn from './weights/play-on.json' with { type: 'json' };
import winImmediately from './weights/win-immediately.json' with { type: 'json' };

export { type Level, type Situation, LEVELS, chooseTurn, situationOf } from './choose.js';

const networks = new Map<string, Network>();

/** The trained network for these rules. Each way of handling the mother has its own. */
export function networkFor(rules: HouseRules): Network {
  const rule = rules.motherPinnedWhileAtRisk;
  let network = networks.get(rule);
  if (!network) {
    network = new Network(rule === 'play-on' ? playOn : winImmediately);
    networks.set(rule, network);
  }
  return network;
}
