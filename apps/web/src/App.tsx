import { useCallback, useEffect, useMemo, useState } from 'react';
import { type HouseRules, type Match, DEFAULT_HOUSE_RULES, createMatch } from '@mahbouseh/engine';
import { GameScreen } from './components/GameScreen.js';
import { SetupScreen } from './components/SetupScreen.js';
import { I18nContext, makeI18n } from './i18n/context.js';
import { type Session, loadPreferences, loadSession, savePreferences, saveSession } from './lib/saved.js';

export function App() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [rules, setRules] = useState<HouseRules>(session?.match.rules ?? DEFAULT_HOUSE_RULES);
  const [playing, setPlaying] = useState(false);
  const { language, flipBoard, mode, level } = preferences;
  const againstComputer = playing && session?.mode === 'computer';
  const i18n = useMemo(() => makeI18n(language, againstComputer), [language, againstComputer]);

  useEffect(() => savePreferences(preferences), [preferences]);
  useEffect(() => saveSession(session), [session]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = i18n.t.title;
  }, [language, i18n]);

  const changeMatch = useCallback((match: Match) => setSession((s) => s && { ...s, match }), []);
  const switchLanguage = () =>
    setPreferences((p) => ({ ...p, language: p.language === 'ar' ? 'en' : 'ar' }));
  const start = () => {
    setSession({ mode, level, match: createMatch(rules) });
    setPlaying(true);
  };

  return (
    <I18nContext value={i18n}>
      {playing && session ? (
        <GameScreen
          match={session.match}
          onChange={changeMatch}
          computerLevel={againstComputer ? session.level : null}
          flipBoard={flipBoard}
          onFlipBoard={(value) => setPreferences((p) => ({ ...p, flipBoard: value }))}
          onSwitchLanguage={switchLanguage}
          onRematch={() => setSession((s) => s && { ...s, match: createMatch(s.match.rules) })}
          onLeave={() => {
            setSession(null);
            setPlaying(false);
          }}
        />
      ) : (
        <SetupScreen
          rules={rules}
          onRules={setRules}
          mode={mode}
          onMode={(value) => setPreferences((p) => ({ ...p, mode: value }))}
          level={level}
          onLevel={(value) => setPreferences((p) => ({ ...p, level: value }))}
          onStart={start}
          onResume={session && !session.match.winner ? () => setPlaying(true) : null}
          onSwitchLanguage={switchLanguage}
        />
      )}
    </I18nContext>
  );
}
