import { test } from 'vitest';
import { compareWithReference } from './random-play.js';

test('legal moves match a separately written brute-force version of the rules ("play-on")', { timeout: 300_000 }, () => {
  compareWithReference(150, 'play-on');
});
