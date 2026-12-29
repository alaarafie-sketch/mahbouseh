import { useEffect, useMemo, useState } from 'react';
import { type HouseRules, type Match, DEFAULT_HOUSE_RULES, createMatch } from '@mahbouseh/engine';
import { GameScreen } from './components/GameScreen.js';
import { SetupScreen } from './components/SetupScreen.js';
import { I18nContext, makeI18n } from './i18n/context.js';
import { loadMatch, loadPreferences, saveMatch, savePreferences } from './lib/saved.js';

export function App() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [match, setMatch] = useState<Match | null>(loadMatch);
  const [rules, setRules] = useState<HouseRules>(match?.rules ?? DEFAULT_HOUSE_RULES);
  const [playing, setPlaying] = useState(false);
  const { language, flipBoard } = preferences;
  const i18n = useMemo(() => makeI18n(language), [language]);

  useEffect(() => savePreferences(preferences), [preferences]);
  useEffect(() => saveMatch(match), [match]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = i18n.t.title;
  }, [language, i18n]);

  const switchLanguage = () =>
    setPreferences((p) => ({ ...p, language: p.language === 'ar' ? 'en' : 'ar' }));
  const start = () => {
    setMatch(createMatch(rules));
    setPlaying(true);
  };

  return (
    <I18nContext value={i18n}>
      {playing && match ? (
        <GameScreen
          match={match}
          onChange={setMatch}
          flipBoard={flipBoard}
          onFlipBoard={(value) => setPreferences((p) => ({ ...p, flipBoard: value }))}
          onSwitchLanguage={switchLanguage}
          onRematch={start}
          onLeave={() => {
            setMatch(null);
            setPlaying(false);
          }}
        />
      ) : (
        <SetupScreen
          rules={rules}
          onRules={setRules}
          onStart={start}
          onResume={match && !match.winner ? () => setPlaying(true) : null}
          onSwitchLanguage={switchLanguage}
        />
      )}
    </I18nContext>
  );
}
