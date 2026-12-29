import { createContext, useContext } from 'react';
import { type Language, type Opponent, type Strings, formatNumber, stringsFor } from './strings.js';

export interface I18n {
  language: Language;
  t: Strings;
  n: (value: number) => string;
}

export const makeI18n = (language: Language, opponent: Opponent = 'here'): I18n => ({
  language,
  t: stringsFor(language, opponent),
  n: (value) => formatNumber(value, language),
});

export const I18nContext = createContext<I18n>(makeI18n('ar'));
export const useI18n = (): I18n => useContext(I18nContext);
