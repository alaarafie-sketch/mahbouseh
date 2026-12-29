import { TOKEN_PATTERN, readCode } from '@mahbouseh/room';
import { load, save } from '../platform/storage.js';

/** The private proof of this device's place in a room. */
export interface SavedSeat {
  readonly code: string;
  readonly token: string;
}

const KEY = 'online-seats-v1';
const MOST = 10;

/** Newest first. */
export function loadSeats(): SavedSeat[] {
  const saved = load(KEY);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<SavedSeat>[]).filter(
    (seat): seat is SavedSeat =>
      typeof seat?.code === 'string' && readCode(seat.code) === seat.code && TOKEN_PATTERN.test(seat.token ?? ''),
  );
}

export const findSeat = (code: string): SavedSeat | null => loadSeats().find((seat) => seat.code === code) ?? null;
export const rememberSeat = (seat: SavedSeat): void =>
  save(KEY, [seat, ...loadSeats().filter(({ code }) => code !== seat.code)].slice(0, MOST));
export const forgetSeat = (code: string): void => save(KEY, loadSeats().filter((seat) => seat.code !== code));
