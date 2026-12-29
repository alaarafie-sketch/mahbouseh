/** iPhones do not let websites vibrate, and computers have nothing to vibrate. */
export const CAN_VIBRATE: boolean =
  typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

/** Milliseconds on, off, on and so on. */
export function vibrate(pattern: number | number[]): void {
  if (CAN_VIBRATE) navigator.vibrate(pattern);
}
