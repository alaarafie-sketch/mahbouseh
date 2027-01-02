import { TOKEN_PATTERN, readCode } from '@mahbouseh/room';
import { load, save } from '../platform/storage.js';

/** The private proof of this device's place in a room. */
export interface SavedSeat {
  readonly code: string;
  readonly token: string;
  /** Known once they have joined. Only used to list this device's matches. */
  readonly opponent?: string;
  /** The colours and inlay of this match, so matches open side by side are easy to tell apart. */
  readonly look?: number;
}

export const LOOKS = 4;

const KEY = 'online-seats-v1';
/** Rooms last a week, and a forgotten seat cannot be taken again. Deleted rooms leave the list by themselves. */
const MOST = 30;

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
/** Saves a new seat, with the look used least by the other open matches. */
export function rememberSeat({ code, token }: { code: string; token: string }): SavedSeat {
  const others = loadSeats().filter((seat) => seat.code !== code);
  const uses = Array.from({ length: LOOKS }, (_, look) => others.filter((seat) => lookOf(seat) === look).length);
  const seat = { code, token, look: uses.indexOf(Math.min(...uses)) };
  save(KEY, [seat, ...others].slice(0, MOST));
  return seat;
}
export const lookOf = ({ look }: SavedSeat): number => (Number.isInteger(look) && look! >= 0 && look! < LOOKS ? look! : 0);

/** Adds the opponent's name, keeping the order. */
export const nameOpponent = (code: string, opponent: string): void =>
  save(KEY, loadSeats().map((seat) => (seat.code === code ? { ...seat, opponent } : seat)));
export const forgetSeat = (code: string): void => save(KEY, loadSeats().filter((seat) => seat.code !== code));
