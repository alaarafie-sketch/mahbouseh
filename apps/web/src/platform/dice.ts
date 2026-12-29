import type { Dice, Die } from '@mahbouseh/engine';

/** A fair die from the device's secure generator. */
export function rollDie(): Die {
  const byte = new Uint8Array(1);
  // 252 is the largest multiple of 6 that fits in a byte. Higher values would favour low numbers.
  do crypto.getRandomValues(byte);
  while (byte[0]! >= 252);
  return ((byte[0]! % 6) + 1) as Die;
}

export const rollPair = (): Dice => [rollDie(), rollDie()];
