import { useCallback, useEffect, useMemo, useState } from 'react';
import { type HouseRules, type Match, DEFAULT_HOUSE_RULES, createMatch } from '@mahbouseh/engine';
import { GameScreen } from './components/GameScreen.js';
import { RoomScreen } from './components/RoomScreen.js';
import { SetupScreen } from './components/SetupScreen.js';
import { I18nContext, makeI18n } from './i18n/context.js';
import { type Session, loadPreferences, loadSession, savePreferences, saveSession } from './lib/saved.js';
import { SettingsContext } from './lib/settings.js';
import { useLocalTable } from './lib/use-local-table.js';
import { pickColor } from './platform/dice.js';
import { roomInAddress, showRoomInAddress } from './platform/address.js';
import { ONLINE_AVAILABLE } from './platform/server.js';

export function App() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [rules, setRules] = useState<HouseRules>(session?.match.rules ?? DEFAULT_HOUSE_RULES);
  const [playing, setPlaying] = useState(false);
  /** The room in the address, so a refresh returns to it. */
  const [room, setRoom] = useState(() => (ONLINE_AVAILABLE ? roomInAddress() : null));
  const { language, mode, level, color, nickname } = preferences;
  /** The person's colour while a match against the computer is on the screen. */
  const you = room === null && playing && session?.mode === 'computer' ? session.color : null;
  const i18n = useMemo(() => makeI18n(language, you ? { you, name: null } : 'here'), [language, you]);

  useEffect(() => savePreferences(preferences), [preferences]);
  useEffect(() => saveSession(session), [session]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = i18n.t.title;
  }, [language, i18n]);

  const prefer = useCallback((change: Partial<typeof preferences>) => setPreferences((p) => ({ ...p, ...change })), []);
  const settings = useMemo(() => ({ preferences, prefer }), [preferences, prefer]);
  const switchLanguage = () => prefer({ language: language === 'ar' ? 'en' : 'ar' });
  const openRoom = useCallback((code: string | null) => {
    showRoomInAddress(code);
    setRoom(code);
  }, []);
  const goHome = useCallback(() => openRoom(null), [openRoom]);
  const changeMatch = useCallback((match: Match) => setSession((s) => s && { ...s, match }), []);
  const leaveMatch = useCallback(() => {
    setSession(null);
    setPlaying(false);
  }, []);

  const screen = () => {
    if (room !== null) {
      return (
        <RoomScreen
          key={room}
          address={room}
          nickname={nickname}
          onNickname={(value) => prefer({ nickname: value })}
          onSwitchLanguage={switchLanguage}
          onHome={goHome}
        />
      );
    }
    if (playing && session) {
      return (
        <LocalGame
          session={session}
          onChange={changeMatch}
          onLeave={leaveMatch}
          onSwitchLanguage={switchLanguage}
        />
      );
    }
    return (
      <SetupScreen
        rules={rules}
        onRules={setRules}
        mode={mode}
        onMode={(value) => prefer({ mode: value })}
        level={level}
        onLevel={(value) => prefer({ level: value })}
        color={color}
        onColor={(value) => prefer({ color: value })}
        onStart={() => {
          setSession({ mode: mode === 'online' ? 'computer' : mode, level, color: pickColor(color), match: createMatch(rules) });
          setPlaying(true);
        }}
        onResume={session && !session.match.winner ? () => setPlaying(true) : null}
        nickname={nickname}
        onNickname={(value) => prefer({ nickname: value })}
        onOpenRoom={openRoom}
        onSwitchLanguage={switchLanguage}
      />
    );
  };

  return (
    <SettingsContext value={settings}>
      <I18nContext value={i18n}>{screen()}</I18nContext>
    </SettingsContext>
  );
}

interface LocalGameProps {
  session: Session;
  onChange: (match: Match) => void;
  onLeave: () => void;
  onSwitchLanguage: () => void;
}

/** A match on this device, for two people or against the computer. */
function LocalGame({ session, onChange, onLeave, ...rest }: LocalGameProps) {
  const againstComputer = session.mode === 'computer';
  const table = useLocalTable(session.match, againstComputer ? session.color : null, onChange, onLeave);
  return <GameScreen table={table} computerLevel={againstComputer ? session.level : null} {...rest} />;
}
