import { type Match, findBoardProblem, isHouseRules } from '@mahbouseh/engine';
import { load, save } from '../platform/storage.js';
import type { Language } from '../i18n/strings.js';

export interface Preferences {
  language: Language;
  flipBoard: boolean;
}

const MATCH = 'local-match-v1';
const PREFERENCES = 'preferences-v1';

/** The match being played on this device, or null when there is none or it cannot be read. */
export function loadMatch(): Match | null {
  const match = load(MATCH) as Match | null;
  try {
    if (!match || !isHouseRules(match.rules)) return null;
    if (match.game && findBoardProblem(match.game.board)) return null;
    return match;
  } catch {
    return null;
  }
}
export const saveMatch = (match: Match | null): void => save(MATCH, match);

export function loadPreferences(): Preferences {
  const saved = (load(PREFERENCES) ?? {}) as Partial<Preferences>;
  return {
    language: saved.language === 'en' ? 'en' : 'ar',
    flipBoard: saved.flipBoard !== false,
  };
}
export const savePreferences = (preferences: Preferences): void => save(PREFERENCES, preferences);
