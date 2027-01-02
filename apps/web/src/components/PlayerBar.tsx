import { type Match, type Player, isMotherPinned, matchesWon, raceDistance } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import { Checker } from './Checker.js';

interface Props {
  match: Match;
  player: Player;
  canBearOff: boolean;
  onBearOff: () => void;
}

export function PlayerBar({ match, player, canBearOff, onBearOff }: Props) {
  const { t, n } = useI18n();
  const { game } = match;
  const active = game !== null && !game.outcome && game.player === player;
  const off = game?.board.off[player] ?? 0;
  return (
    <section className={`player-bar ${active ? 'active' : ''}`} data-player={player} aria-label={t.player[player]}>
      <svg className="player-mark" viewBox="0 0 36 36" aria-hidden="true">
        <Checker player={player} x={18} y={17} r={15} />
      </svg>
      <div className="player-name">
        <strong>{t.player[player]}</strong>
        <span className="score" data-testid="score">
          <b>{t.matchesWon(n(matchesWon(match)[player]))}</b> <span>{t.score(n(match.score[player]), n(match.rules.matchTarget))}</span>
        </span>
      </div>
      {game && isMotherPinned(game.board, player) && <span className="mother-badge">{t.motherPinned}</span>}
      <div className="race">
        <span>{t.race}</span>
        <b>{n(game ? raceDistance(game.board, player) : 360)}</b>
      </div>
      <button
        type="button"
        className={`off-tray ${canBearOff ? 'target' : ''}`}
        disabled={!canBearOff}
        onClick={onBearOff}
        aria-label={canBearOff ? t.bearOff : `${t.off}: ${n(off)}`}
      >
        <span>{canBearOff ? t.bearOff : t.off}</span>
        <b>{n(off)}</b>
        <i className={player} style={{ inlineSize: `${(off / 15) * 100}%` }} />
      </button>
    </section>
  );
}
