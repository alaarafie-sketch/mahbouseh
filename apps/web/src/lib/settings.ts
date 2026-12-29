import { createContext, useContext } from 'react';
import { type Preferences, loadPreferences } from './saved.js';

export interface Settings {
  readonly preferences: Preferences;
  readonly prefer: (change: Partial<Preferences>) => void;
}

export const SettingsContext = createContext<Settings>({ preferences: loadPreferences(), prefer: () => {} });
export const useSettings = (): Settings => useContext(SettingsContext);
