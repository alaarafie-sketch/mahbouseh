import type { Die } from '@mahbouseh/engine';
import { CODE_ALPHABET, CODE_LENGTH } from '@mahbouseh/room';

/** A fair whole number from 0 up to `limit`, from a cryptographically secure generator. */
function randomBelow(limit: number): number {
  const byte = new Uint8Array(1);
  const fair = 256 - (256 % limit);
  do crypto.getRandomValues(byte);
  while (byte[0]! >= fair);
  return byte[0]! % limit;
}

export const rollDie = (): Die => (randomBelow(6) + 1) as Die;

export const randomCode = (): string =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomBelow(CODE_ALPHABET.length)]).join('');
