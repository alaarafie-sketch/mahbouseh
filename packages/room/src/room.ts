/**
 * An online room as plain data and pure functions. The server stores it, supplies the dice
 * and passes messages; every decision about what is allowed is made here and in the engine.
 */
import {
  type Dice,
  type Die,
  type HouseRules,
  type Match,
  type MatchAction,
  type Player,
  RuleError,
  applyAction,
  createMatch,
  mustPass,
  opponentOf,
} from '@mahbouseh/engine';
import type { Intent, RoomPreview, RoomView } from './protocol.js';

export interface Seat {
  /** Known only to this player's device and the server. */
  readonly token: string;
  readonly name: string;
}

export interface Room {
  readonly code: string;
  /** The host takes one on creating the room. The other is null until a friend joins. */
  readonly seats: Readonly<Record<Player, Seat | null>>;
  readonly match: Match;
  readonly opening: RoomView['opening'];
  readonly ready: RoomView['ready'];
  /** Who has turned teasing off. Missing from rooms made before there was teasing. */
  readonly quiet?: Readonly<Record<Player, boolean>>;
}

const NOBODY = { white: false, black: false } as const;
const NOT_ROLLED = { white: null, black: null } as const;

export const createRoom = (code: string, rules: HouseRules, host: Seat, color: Player): Room => ({
  code,
  seats: { white: null, black: null, [color]: host },
  match: createMatch(rules),
  opening: NOT_ROLLED,
  ready: NOBODY,
});

export function seatOf(room: Room, token: string): Player | null {
  if (room.seats.white?.token === token) return 'white';
  if (room.seats.black?.token === token) return 'black';
  return null;
}

/** The colour nobody has taken yet, or null when the room is full. */
export const freeSeat = ({ seats }: Room): Player | null => (!seats.white ? 'white' : !seats.black ? 'black' : null);

/** Seats the second player, or returns null when the room is full. */
export function joinRoom(room: Room, guest: Seat): Room | null {
  const free = freeSeat(room);
  return free && { ...room, seats: { ...room.seats, [free]: guest } };
}

export const previewOf = (room: Room): RoomPreview => ({
  // Before anyone joins, the only name is the host's.
  host: (room.seats.white ?? room.seats.black)?.name ?? '',
  rules: room.match.rules,
  full: freeSeat(room) === null,
  free: freeSeat(room),
});

export const viewFor = (room: Room, you: Player, online: RoomView['online']): RoomView => ({
  code: room.code,
  you,
  names: { white: room.seats.white?.name ?? null, black: room.seats.black?.name ?? null },
  online,
  match: room.match,
  opening: room.opening,
  ready: room.ready,
  teasing: { white: wantsTeasing(room, 'white'), black: wantsTeasing(room, 'black') },
});

export const wantsTeasing = (room: Room, player: Player): boolean => !room.quiet?.[player];

export const setTeasing = (room: Room, player: Player, on: boolean): Room => ({
  ...room,
  quiet: { ...NOBODY, ...room.quiet, [player]: !on },
});

/**
 * Carries out what a player asked for. Throws a RuleError, changing nothing, when it is not
 * allowed. `rollDie` must come from a secure generator.
 */
export function applyIntent(room: Room, player: Player, intent: Intent, rollDie: () => Die): Room {
  if (freeSeat(room)) throw new RuleError('wrong-phase', 'Waiting for the second player');
  const { match } = room;
  const act = (...actions: MatchAction[]): Room => ({ ...room, match: actions.reduce(applyAction, match) });

  switch (intent.type) {
    case 'roll':
      if (!match.game) return rollForStart(room, player, rollDie());
      // Check that this player may roll before any dice are thrown.
      if (match.game.outcome || match.game.player !== player || match.game.turn) {
        throw new RuleError('wrong-phase', 'You cannot roll now');
      }
      return act({ type: 'roll', player, dice: [rollDie(), rollDie()] satisfies Dice });
    case 'move':
      return act(...intent.moves.map(({ from, die }) => ({ type: 'move' as const, player, from, die })));
    case 'undo':
    case 'end-turn':
      return act({ type: intent.type, player });
    case 'pass':
      if (!match.game || !mustPass(match.game)) throw new RuleError('moves-remaining', 'There is a move to play');
      return act({ type: 'end-turn', player: match.game.player });
    case 'resign':
      if (intent.game !== match.gameNumber) throw new RuleError('wrong-phase', 'That game is over');
      return act({ type: 'resign', player });
    case 'ready':
      return markReady(room, player, intent.game);
  }
}

/** Can nothing happen until this player does something? Only then may the other one remind them. */
export function isWaitingFor(room: Room, player: Player): boolean {
  const { match, opening, ready } = room;
  const other = opponentOf(player);
  if (freeSeat(room)) return false;
  if (!match.game) return opening[other] !== null && opening[player] === null;
  if (match.game.outcome) return ready[other] && !ready[player];
  return match.game.player === player;
}

/** Before the first game each player rolls one die. A tie clears both, to roll again. */
function rollForStart(room: Room, player: Player, die: Die): Room {
  const { white, black } = room.opening;
  if (white !== null && black !== null && white === black) {
    return { ...room, opening: { ...NOT_ROLLED, [player]: die } };
  }
  if (room.opening[player] !== null) throw new RuleError('wrong-phase', 'You have already rolled');
  const opening = { ...room.opening, [player]: die };
  if (opening.white === null || opening.black === null) return { ...room, opening };
  const match = applyAction(room.match, { type: 'opening-roll', white: opening.white, black: opening.black });
  return { ...room, opening, match };
}

/** The next game, or a rematch, begins once both players have asked for it. */
function markReady(room: Room, player: Player, game: number): Room {
  const { match } = room;
  if (!match.game?.outcome || game !== match.gameNumber) throw new RuleError('wrong-phase', 'The game is not over');
  const ready = { ...room.ready, [player]: true };
  if (!ready.white || !ready.black) return { ...room, ready };
  return match.winner
    ? { ...room, ready: NOBODY, opening: NOT_ROLLED, match: createMatch(match.rules) }
    : { ...room, ready: NOBODY, match: applyAction(match, { type: 'next-game' }) };
}
