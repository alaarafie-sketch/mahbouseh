/** npm run train -w @mahbouseh/ai -- <play-on|win-immediately> <minutes> [hidden units] [seed] [continue] */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DEFAULT_HOUSE_RULES, type HouseRules } from '@mahbouseh/engine';
import { Network, RESULTS } from '../src/network.js';
import { learnFromOneGame, newNetwork, seededRandom } from './self-play.js';

const [rule, minutes = '5', hidden = '32', seed = '1', from = ''] = process.argv.slice(2);
if (rule !== 'play-on' && rule !== 'win-immediately') throw new Error('Say which rule to train');
const file = new URL(`../src/weights/${rule}${Number(hidden) < 16 ? '-simple' : ''}.json`, import.meta.url);
const random = seededRandom(Number(seed));
const network = from === 'continue' && existsSync(file) ? new Network(JSON.parse(readFileSync(file, 'utf8'))) : newNetwork(Number(hidden), random);
const counts = RESULTS.map(() => 0);
const start = Date.now();
const total = Number(minutes) * 60_000;
let games = 0;
let reported = 0;

const store = () => {
  const round = (values: Float64Array) => [...values].map((value) => Number(value.toFixed(3)));
  writeFileSync(file, JSON.stringify({ hidden: network.hidden, input: round(network.input), output: round(network.output) }) + '\n');
};
while (Date.now() - start < total) {
  const progress = (Date.now() - start) / total;
  const first = from === 'continue' ? 0.01 : 0.04;
  const rate = first * (0.03 ** progress);
  const rules: HouseRules = { ...DEFAULT_HOUSE_RULES, motherPinnedWhileAtRisk: rule, motherWinValue: random() < 0.6 ? 'mars' : 'match' };
  counts[learnFromOneGame(network, rules, random, rate, 0.7 + 0.2 * (1 - progress))]!++;
  games++;
  if (Date.now() - start > reported * 30_000) {
    reported++;
    const recent = counts.reduce((sum, c) => sum + c, 0);
    console.log(`${Math.round((Date.now() - start) / 1000)}s ${games} games`, counts.map((c) => (c / recent).toFixed(2)).join(' '));
    counts.fill(0);
    store();
  }
}
store();
console.log('done', games);
