import { FEATURE_COUNT } from './features.js';

/** The seven ways a game can end, from the point of view of the player who has just moved. */
export const RESULTS = [
  'win-normal', 'win-mars', 'win-mother', 'draw', 'lose-mother', 'lose-mars', 'lose-normal',
] as const;
export const RESULT_COUNT = RESULTS.length;

/** The same forecast from the other side: results are listed so that this is a reversal. */
export const flip = (forecast: ArrayLike<number>): Float64Array =>
  Float64Array.from({ length: RESULT_COUNT }, (_, i) => forecast[RESULT_COUNT - 1 - i]!);

export interface Weights {
  readonly hidden: number;
  /** One row of `hidden` numbers per feature, then a last row of biases. */
  readonly input: ArrayLike<number>;
  /** One row of (hidden + 1) per result. */
  readonly output: ArrayLike<number>;
}

/** A small neural network that forecasts how a game will end. */
export class Network {
  readonly hidden: number;
  readonly input: Float64Array;
  readonly output: Float64Array;
  /** Values from the last run, used for training. */
  readonly active: Float64Array;
  readonly forecast = new Float64Array(RESULT_COUNT);

  constructor(weights: Weights) {
    this.hidden = weights.hidden;
    this.input = Float64Array.from(weights.input);
    this.output = Float64Array.from(weights.output);
    this.active = new Float64Array(this.hidden);
    if (
      this.input.length !== this.hidden * (FEATURE_COUNT + 1) ||
      this.output.length !== RESULT_COUNT * (this.hidden + 1)
    ) {
      throw new Error('These weights do not fit the network');
    }
  }

  /** Returns the chance of each result. The array is reused by the next call. */
  run(features: Float64Array): Float64Array {
    const { hidden, input, output, active, forecast } = this;
    const biases = FEATURE_COUNT * hidden;
    for (let h = 0; h < hidden; h++) active[h] = input[biases + h]!;
    for (let f = 0; f < FEATURE_COUNT; f++) {
      const value = features[f]!;
      if (value === 0) continue;
      const row = f * hidden;
      for (let h = 0; h < hidden; h++) active[h]! += input[row + h]! * value;
    }
    for (let h = 0; h < hidden; h++) active[h] = Math.tanh(active[h]!);

    let highest = -Infinity;
    for (let r = 0; r < RESULT_COUNT; r++) {
      const start = r * (hidden + 1);
      let sum = output[start + hidden]!;
      for (let h = 0; h < hidden; h++) sum += output[start + h]! * active[h]!;
      forecast[r] = sum;
      highest = Math.max(highest, sum);
    }
    let total = 0;
    for (let r = 0; r < RESULT_COUNT; r++) total += forecast[r] = Math.exp(forecast[r]! - highest);
    for (let r = 0; r < RESULT_COUNT; r++) forecast[r]! /= total;
    return forecast;
  }

  /** One training step towards `target` for these features. */
  learn(features: Float64Array, target: ArrayLike<number>, rate: number): void {
    this.run(features);
    const { hidden, input, output, active, forecast } = this;
    const back = new Float64Array(hidden);
    for (let r = 0; r < RESULT_COUNT; r++) {
      const error = target[r]! - forecast[r]!;
      const start = r * (hidden + 1);
      for (let h = 0; h < hidden; h++) {
        back[h]! += error * output[start + h]!;
        output[start + h]! += rate * error * active[h]!;
      }
      output[start + hidden]! += rate * error;
    }
    for (let h = 0; h < hidden; h++) back[h]! *= rate * (1 - active[h]! ** 2);
    for (let f = 0; f <= FEATURE_COUNT; f++) {
      const value = f === FEATURE_COUNT ? 1 : features[f]!;
      if (value === 0) continue;
      const row = f * hidden;
      for (let h = 0; h < hidden; h++) input[row + h]! += back[h]! * value;
    }
  }
}
