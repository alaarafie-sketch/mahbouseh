/** The messages between a player's device and the server. Both sides use this one file. */
import { type Die, type HouseRules, type Match, type Player, isDie, isHouseRules } from '@mahbouseh/engine';

/** Letters and digits that cannot be mistaken for one another when read aloud or copied by hand. */
export const CODE_ALPHABET = '34679ACDEFGHJKMNPQRTUVWXY';
export const CODE_LENGTH = 5;
export const NAME_LENGTH = 20;
export const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
/** Longest message accepted from a player, in characters. Real ones are far shorter. */
export const MESSAGE_LIMIT = 1000;

/** Sent often to keep the line open. The server answers without waking the room. */
export const PING = 'ping';
export const PONG = 'pong';
export const PING_INTERVAL = 15_000;
/** A player not heard from for this long is shown as disconnected. */
export const SILENCE_LIMIT = 40_000;

/** How soon a player may remind the other one again. */
export const NUDGE_REST = 10_000;

/** How long a teasing line stays on the screen. Each player can have one there at a time. */
export const TEASE_REST = 5_000;
/** Which ready-made line, never its words: players cannot send text of their own. */
const TEASE_PATTERN = /^[a-z]+(-[a-z]+)*-\d{1,2}$/;

/** What a player wants to do. Dice are never part of it: the server rolls them. */
export type Intent =
  | { readonly type: 'roll' }
  | { readonly type: 'move'; readonly moves: readonly { readonly from: number; readonly die: Die }[] }
  | { readonly type: 'undo' }
  | { readonly type: 'end-turn' }
  /** Either device may send this when the player to move has nothing to play. */
  | { readonly type: 'pass' }
  | { readonly type: 'resign'; readonly game: number }
  /** Ready for the next game, or for a rematch once the match is over. */
  | { readonly type: 'ready'; readonly game: number };

export type ClientMessage =
  /** Always first. The private token proves who this is. The name is only needed to join. */
  | { readonly type: 'hello'; readonly token: string; readonly name?: string }
  | { readonly type: 'intent'; readonly id: number; readonly intent: Intent }
  /** Reminds the other player that it is their turn. */
  | { readonly type: 'nudge' }
  /** Shows the other player one of the ready-made teasing lines. */
  | { readonly type: 'tease'; readonly line: string }
  /** Whether this player wants teasing at all. */
  | { readonly type: 'teasing'; readonly on: boolean }
  /** Asks who is connected. */
  | { readonly type: 'presence' };

/** All that a player is told about the room. It never contains anybody's token. */
export interface RoomView {
  readonly code: string;
  readonly you: Player;
  /** null while the second player has not arrived. */
  readonly names: Readonly<Record<Player, string | null>>;
  readonly online: Readonly<Record<Player, boolean>>;
  readonly match: Match;
  /** Dice rolled so far to decide who starts. */
  readonly opening: Readonly<Record<Player, Die | null>>;
  readonly ready: Readonly<Record<Player, boolean>>;
  /** Who wants teasing. Missing from a server older than the game on this device. */
  readonly teasing?: Readonly<Record<Player, boolean>>;
}

/** 'elsewhere': the same player has opened the room in another tab. */
export type Refusal = 'missing' | 'full' | 'bad-name' | 'elsewhere';

export type ServerMessage =
  /** `ack` is the id of the last intent from this device that the view already includes. */
  | { readonly type: 'state'; readonly view: RoomView; readonly ack: number }
  | { readonly type: 'rejected'; readonly id: number; readonly view: RoomView }
  | { readonly type: 'presence'; readonly online: RoomView['online'] }
  /** The other player is waiting for you. */
  | { readonly type: 'nudge' }
  | { readonly type: 'tease'; readonly line: string }
  | { readonly type: 'refused'; readonly reason: Refusal };

/** What anyone with the link may see before joining. */
export interface RoomPreview {
  readonly host: string;
  readonly rules: HouseRules;
  readonly full: boolean;
  /** The colour left for whoever joins, or null when the room is full. */
  readonly free: Player | null;
}

export interface CreateRequest {
  readonly name: string;
  readonly token: string;
  readonly rules: HouseRules;
  /** The colour the host plays. */
  readonly color: Player;
}

/** Tidies a typed code. Returns null when it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.replace(/[\s\p{Cf}]/gu, '').toUpperCase();
  return code.length === CODE_LENGTH && [...code].every((letter) => CODE_ALPHABET.includes(letter)) ? code : null;
}

/** Tidies a nickname: no control or direction characters, single spaces, limited length. */
export function readName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  const name = [...clean].slice(0, NAME_LENGTH).join('').trim();
  return name === '' ? null : name;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

export function readCreateRequest(value: unknown): CreateRequest | null {
  if (!isObject(value)) return null;
  const name = readName(value.name);
  // Pages opened before colours could be chosen do not send one. Their host is White.
  const { token, rules, color = 'white' } = value;
  if (name === null || typeof token !== 'string' || !TOKEN_PATTERN.test(token) || !isHouseRules(rules)) return null;
  if (color !== 'white' && color !== 'black') return null;
  return { name, token, rules, color };
}

/** Checks a message from a device piece by piece. Returns null for anything unexpected. */
export function readClientMessage(text: unknown): ClientMessage | null {
  if (typeof text !== 'string' || text.length > MESSAGE_LIMIT) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(value)) return null;
  switch (value.type) {
    case 'hello': {
      const { token, name } = value;
      if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
      return typeof name === 'string' ? { type: 'hello', token, name } : { type: 'hello', token };
    }
    case 'presence':
    case 'nudge':
      return { type: value.type };
    case 'tease':
      return typeof value.line === 'string' && TEASE_PATTERN.test(value.line) && value.line.length <= 20 ? { type: 'tease', line: value.line } : null;
    case 'teasing':
      return typeof value.on === 'boolean' ? { type: 'teasing', on: value.on } : null;
    case 'intent': {
      const intent = readIntent(value.intent);
      return intent && isCount(value.id) ? { type: 'intent', id: value.id, intent } : null;
    }
    default:
      return null;
  }
}

function readIntent(value: unknown): Intent | null {
  if (!isObject(value)) return null;
  switch (value.type) {
    case 'roll':
    case 'undo':
    case 'end-turn':
    case 'pass':
      return { type: value.type };
    case 'resign':
    case 'ready':
      return isCount(value.game) ? { type: value.type, game: value.game } : null;
    case 'move': {
      const { moves } = value;
      if (!Array.isArray(moves) || moves.length < 1 || moves.length > 4) return null;
      const read = moves.map((move: unknown) =>
        isObject(move) && isCount(move.from) && isDie(move.die) ? { from: move.from, die: move.die } : null,
      );
      return read.every((move) => move !== null) ? { type: 'move', moves: read } : null;
    }
    default:
      return null;
  }
}
