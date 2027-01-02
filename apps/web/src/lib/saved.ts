import { LEVELS, type Level } from '@mahbouseh/ai';
import { type Match, type Player, findBoardProblem, isHouseRules } from '@mahbouseh/engine';
import { readName } from '@mahbouseh/room';
import { ONLINE_AVAILABLE } from '../platform/server.js';
import { load, save } from '../platform/storage.js';
import type { Language } from '../i18n/strings.js';

/** A match kept on this device. */
export type Mode = 'two-players' | 'computer';
/** What the first screen offers. */
export type SetupMode = Mode | 'online';

/** What a player may ask for. The opening roll, not the colour, decides who starts. */
export const COLORS = ['white', 'black', 'random'] as const;
export type ColorChoice = (typeof COLORS)[number];

/** A match on this device, and who is playing it. */
export interface Session {
  readonly mode: Mode;
  readonly level: Level;
  /** The person's colour against the computer. */
  readonly color: Player;
  readonly match: Match;
}

export interface Preferences {
  language: Language;
  flipBoard: boolean;
  mode: SetupMode;
  level: Level;
  color: ColorChoice;
  /** The name shown to online opponents. */
  nickname: string;
  sound: boolean;
  vibration: boolean;
  /** Teasing lines, from the computer and from friends. */
  teasing: boolean;
}

const SESSION = 'session-v2';
const OLD_MATCH = 'local-match-v1';
const PREFERENCES = 'preferences-v1';

const readMode = (value: unknown): Mode => (value === 'two-players' ? 'two-players' : 'computer');
const readLevel = (value: unknown): Level => LEVELS.find((level) => level === value) ?? 'medium';

/** The unfinished match on this device, or null when there is none or it cannot be read. */
export function loadSession(): Session | null {
  const saved = load(SESSION) as Partial<Session> | null;
  const match = readMatch(saved?.match ?? load(OLD_MATCH));
  if (!match) return null;
  // Matches saved before there was a computer opponent were all between two people.
  return {
    mode: saved ? readMode(saved.mode) : 'two-players',
    level: readLevel(saved?.level),
    // Matches saved before colours could be chosen were all played as White.
    color: saved?.color === 'black' ? 'black' : 'white',
    match,
  };
}

function readMatch(value: unknown): Match | null {
  const match = value as Match | null;
  try {
    if (!match || !isHouseRules(match.rules)) return null;
    if (match.game && findBoardProblem(match.game.board)) return null;
    return match;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null): void {
  save(SESSION, session);
  save(OLD_MATCH, null);
}

export function loadPreferences(): Preferences {
  const saved = (load(PREFERENCES) ?? {}) as Partial<Preferences>;
  return {
    language: saved.language === 'en' ? 'en' : 'ar',
    flipBoard: saved.flipBoard !== false,
    mode: saved.mode === 'online' && ONLINE_AVAILABLE ? 'online' : readMode(saved.mode),
    level: readLevel(saved.level),
    color: COLORS.find((color) => color === saved.color) ?? 'white',
    nickname: readName(saved.nickname) ?? '',
    sound: saved.sound !== false,
    vibration: saved.vibration !== false,
    teasing: saved.teasing !== false,
  };
}
export const savePreferences = (preferences: Preferences): void => save(PREFERENCES, preferences);
