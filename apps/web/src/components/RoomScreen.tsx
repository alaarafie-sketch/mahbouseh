import { type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { opponentOf } from '@mahbouseh/engine';
import { type Refusal, type RoomPreview, type RoomView, readCode, readName } from '@mahbouseh/room';
import { I18nContext, makeI18n, useI18n } from '../i18n/context.js';
import { type SavedSeat, findSeat, forgetSeat, lookOf, nameOpponent, rememberSeat } from '../lib/seats.js';
import { useOnlineTable, useRoom } from '../lib/use-room.js';
import { roomLink } from '../platform/address.js';
import { applyLook } from '../platform/page.js';
import { lookUpRoom, newToken } from '../platform/server.js';
import { canShare, copyText, share } from '../platform/share.js';
import { YourColor } from './ColorChoice.js';
import { Frame, NameField } from './Frame.js';
import { GameScreen } from './GameScreen.js';
import { LookContext } from './Inlay.js';
import { RulesSummary } from './RulesSummary.js';

interface Props {
  /** From the link, as written. It may not be a real code. */
  address: string;
  nickname: string;
  onNickname: (value: string) => void;
  onSwitchLanguage: () => void;
  onHome: () => void;
}

/** Everything at the address of one room: the invitation, the wait for a friend, and the match. */
export function RoomScreen(props: Props) {
  const code = readCode(props.address);
  const [seat, setSeat] = useState(() => (code ? findSeat(code) : null));
  const look = seat ? lookOf(seat) : 0;
  useLayoutEffect(() => {
    applyLook(look);
    return () => applyLook(0);
  }, [look]);
  return <LookContext value={look}><Room {...props} code={code} seat={seat} setSeat={setSeat} /></LookContext>;
}

interface RoomProps extends Props {
  code: string | null;
  seat: SavedSeat | null;
  setSeat: (seat: SavedSeat | null) => void;
}

function Room({ code, seat, setSeat, ...props }: RoomProps) {
  const [joining, setJoining] = useState<string>();
  const [problem, setProblem] = useState<'missing' | 'full' | null>(null);

  if (!code) return <Problem {...props} kind="missing" />;
  if (problem) return <Problem {...props} kind={problem} />;
  if (!seat) {
    const join = (name: string) => {
      // Saved before joining, so that losing the signal at this very moment cannot lose the seat.
      setSeat(rememberSeat({ code, token: newToken() }));
      setJoining(name);
    };
    return <Invitation {...props} code={code} onJoin={join} />;
  }
  return (
    <SeatedRoom
      {...props}
      seat={seat}
      name={joining}
      onRefused={(reason) => {
        forgetSeat(code);
        setSeat(null);
        // Without a name, the seat was never really taken: show the invitation again.
        if (reason !== 'bad-name') setProblem(reason);
      }}
    />
  );
}

function Problem({ kind, onSwitchLanguage, onHome, children }: Props & { kind: 'missing' | 'full' | 'elsewhere' | 'unreachable'; children?: ReactNode }) {
  const { t } = useI18n();
  const [title, help] = t.roomProblem[kind];
  return (
    <Frame title={title} onSwitchLanguage={onSwitchLanguage}>
      <p>{help}</p>
      {children}
      <button type="button" className="secondary wide" onClick={onHome}>
        {t.home}
      </button>
    </Frame>
  );
}

function Invitation(props: Props & { code: string; onJoin: (name: string) => void }) {
  const { code, nickname, onNickname, onSwitchLanguage, onHome, onJoin } = props;
  const { t } = useI18n();
  const [preview, setPreview] = useState<RoomPreview | 'missing' | 'unreachable' | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setPreview(null);
    void lookUpRoom(code).then((found) => current && setPreview(found ?? 'unreachable'));
    return () => {
      current = false;
    };
  }, [code, attempt]);

  if (!preview) return <Connecting {...props} />;
  if (preview === 'missing') return <Problem {...props} kind="missing" />;
  if (preview === 'unreachable') {
    return (
      <Problem {...props} kind="unreachable">
        <button type="button" className="primary wide" onClick={() => setAttempt(attempt + 1)}>
          {t.tryAgain}
        </button>
      </Problem>
    );
  }
  if (preview.full) return <Problem {...props} kind="full" />;
  const name = readName(nickname);
  return (
    <Frame title={t.title} onSwitchLanguage={onSwitchLanguage}>
      <h2>{t.invitation(preview.host)}</h2>
      {preview.free && <YourColor color={preview.free} />}
      <form
        className="field"
        onSubmit={(event) => {
          event.preventDefault();
          if (name) onJoin(name);
        }}
      >
        <NameField value={nickname} onChange={onNickname} />
        <button type="submit" className="primary wide" disabled={!name}>
          {t.join}
        </button>
      </form>
      <h2>{t.houseRules}</h2>
      <RulesSummary rules={preview.rules} />
      <button type="button" className="secondary wide" onClick={onHome}>
        {t.home}
      </button>
    </Frame>
  );
}

function Connecting({ onSwitchLanguage, onHome }: Props) {
  const { t } = useI18n();
  return (
    <Frame title={t.title} onSwitchLanguage={onSwitchLanguage}>
      <p role="status">{t.connecting}</p>
      <button type="button" className="secondary wide" onClick={onHome}>
        {t.home}
      </button>
    </Frame>
  );
}

function SeatedRoom(props: Props & { seat: SavedSeat; name: string | undefined; onRefused: (reason: Exclude<Refusal, 'elsewhere'>) => void }) {
  const { seat, name, onSwitchLanguage, onHome, onRefused } = props;
  const { t, language } = useI18n();
  const room = useRoom(seat, name);
  const table = useOnlineTable(room, onHome);
  const { view, refused, connected } = room.snapshot;

  useEffect(() => {
    if (refused && refused !== 'elsewhere') onRefused(refused);
    // Only a new refusal matters here, not a new function.
  }, [refused]);

  const you = view?.you;
  const opponent = view && view.names[opponentOf(view.you)];
  useEffect(() => {
    if (opponent) nameOpponent(seat.code, opponent);
  }, [seat.code, opponent]);
  const i18n = useMemo(
    () => (you && opponent ? makeI18n(language, { you, name: opponent }) : null),
    [language, you, opponent],
  );

  if (refused === 'elsewhere') {
    return (
      <Problem {...props} kind="elsewhere">
        <button type="button" className="primary wide" onClick={room.reopen}>
          {t.useHere}
        </button>
      </Problem>
    );
  }
  if (!view || !table) return <Connecting {...props} />;
  if (!i18n) return <Lobby {...props} view={view} connected={connected} />;
  return (
    <I18nContext value={i18n}>
      <GameScreen table={table} computerLevel={null} onSwitchLanguage={onSwitchLanguage} />
    </I18nContext>
  );
}

function Lobby({ view, connected, onSwitchLanguage, onHome }: Props & { view: RoomView; connected: boolean }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<boolean | null>(null);
  const link = roomLink(view.code);
  return (
    <Frame title={connected ? t.waitingForFriend : t.reconnecting} onSwitchLanguage={onSwitchLanguage}>
      <p>{t.lobbyHelp}</p>
      <YourColor color={view.you} />
      <p className="room-code" aria-label={`${t.roomCode} ${view.code}`}>
        {view.code}
      </p>
      {canShare() && (
        <button type="button" className="primary wide" onClick={() => void share(t.title, t.shareText(view.code), link)}>
          {t.share}
        </button>
      )}
      <button
        type="button"
        className={`${canShare() ? 'secondary' : 'primary'} wide`}
        aria-live="polite"
        onClick={() => void copyText(link).then(setCopied)}
      >
        {copied ? t.copied : t.copyLink}
      </button>
      {copied === false && (
        <p>
          {t.copyByHand} <span className="room-link">{link}</span>
        </p>
      )}
      <h2>{t.houseRules}</h2>
      <RulesSummary rules={view.match.rules} />
      <button type="button" className="secondary wide" onClick={onHome}>
        {t.leaveRoom}
      </button>
    </Frame>
  );
}
