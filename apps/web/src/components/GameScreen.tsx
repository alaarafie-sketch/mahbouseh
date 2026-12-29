import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type Match,
  type MatchAction,
  applyAction,
  initialBoard,
  legalMoves,
  mustPass,
  opponentOf,
  pointsFor,
} from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import { rollName } from '../i18n/roll-names.js';
import { destinationsFrom } from '../lib/destinations.js';
import { rollDie, rollPair } from '../platform/dice.js';
import { Board, type Travel } from './Board.js';
import { DieFace, TurnDice } from './Dice.js';
import { PlayerBar } from './PlayerBar.js';
import { Sheet } from './Sheet.js';

interface Props {
  match: Match;
  onChange: (match: Match) => void;
  flipBoard: boolean;
  onFlipBoard: (value: boolean) => void;
  onSwitchLanguage: () => void;
  onRematch: () => void;
  onLeave: () => void;
}

type Panel = 'menu' | 'resign' | 'new-match' | null;

const PASS_DELAY = 2400;
const RESULT_DELAY = 900;
const START_BOARD = initialBoard();

export function GameScreen(props: Props) {
  const { match, onChange, flipBoard } = props;
  const { t, n } = useI18n();
  const { game } = match;
  const [selected, setSelected] = useState<number | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [resultShown, setResultShown] = useState(false);
  const travelId = useRef(0);

  const player = game?.player ?? 'white';
  const viewer = flipBoard ? player : 'white';
  const outcome = game?.outcome ?? null;
  const passing = game !== null && mustPass(game);

  const sources = useMemo(
    () => (game ? [...new Set(legalMoves(game).map((move) => move.from))] : []),
    [game],
  );
  const destinations = useMemo(
    () => (game && selected !== null ? destinationsFrom(game, selected) : []),
    [game, selected],
  );
  const targets = useMemo(() => destinations.map((d) => d.to), [destinations]);
  const canBearOff = targets.includes('off');

  const act = (...actions: MatchAction[]) => {
    onChange(actions.reduce(applyAction, match));
    setSelected(null);
    setTravel(null);
  };

  const moveTo = (to: number | 'off', dragged: boolean) => {
    const destination = destinations.find((d) => d.to === to);
    if (!destination || selected === null) return;
    act(...destination.moves.map(({ from, die }) => ({ type: 'move' as const, player, from, die })));
    if (!dragged) setTravel({ id: ++travelId.current, from: selected, to });
  };

  // With nothing to play, show the message for a moment, then pass by itself.
  useEffect(() => {
    if (!passing) return;
    const timer = setTimeout(() => onChange(applyAction(match, { type: 'end-turn', player })), PASS_DELAY);
    return () => clearTimeout(timer);
  }, [passing, match, player, onChange]);

  // Let the last move be seen before the result covers it.
  useEffect(() => {
    setResultShown(false);
    if (!outcome) return;
    const timer = setTimeout(() => setResultShown(true), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [outcome]);

  const turn = game?.turn ?? null;
  const turnFinished = turn !== null && !passing && sources.length === 0;

  const controls = () => {
    if (!game) {
      const tie = match.openingRoll;
      return (
        <div className="controls opening">
          <p role="status">{tie ? t.openingTie(n(tie.white)) : t.openingHelp}</p>
          <button type="button" className="primary" onClick={() => act({ type: 'opening-roll', white: rollDie(), black: rollDie() })}>
            {t.rollToStart}
          </button>
        </div>
      );
    }
    if (outcome) {
      return (
        <div className="controls opening">
          <button type="button" className="primary" onClick={() => setResultShown(true)}>
            {t.showResult}
          </button>
        </div>
      );
    }
    if (!turn) {
      const opening = match.gameNumber === 1 && isUntouched(match) ? match.openingRoll : null;
      return (
        <div className="controls opening">
          {opening ? (
            <div className="opening-dice">
              <DieFace value={opening.white} player="white" />
              <DieFace value={opening.black} player="black" />
              <p role="status">{t.openingResult(n(opening.white), n(opening.black), game.starter)}</p>
            </div>
          ) : (
            <p role="status">{t.yourTurn(player)}</p>
          )}
          <button type="button" className="primary" onClick={() => act({ type: 'roll', player, dice: rollPair() })}>
            {t.roll}
          </button>
        </div>
      );
    }
    const hint = passing ? t.noMove : turnFinished ? t.pressDone : selected === null ? t.pickChecker : t.pickPoint;
    return (
      <div className="controls">
        <button type="button" className="secondary" disabled={turn.moves.length === 0} onClick={() => act({ type: 'undo', player })}>
          {t.undo}
        </button>
        <div className="roll">
          <div className="roll-line">
            <TurnDice key={`${match.gameNumber}-${player}-${turn.dice.join('')}`} turn={turn} player={player} />
            <span className="roll-name" lang="ar">
              {rollName(turn.dice)}
            </span>
          </div>
          <p role="status" className={passing ? 'warning' : ''}>
            {hint}
          </p>
        </div>
        <button type="button" className="primary" disabled={!turnFinished} onClick={() => act({ type: 'end-turn', player })}>
          {t.done}
        </button>
      </div>
    );
  };

  const bar = (who: typeof player) => (
    <PlayerBar match={match} player={who} canBearOff={who === player && canBearOff} onBearOff={() => moveTo('off', false)} />
  );

  return (
    <main className="game">
      <header className="top-line">
        <h1>{t.title}</h1>
        <button type="button" className="menu-button" onClick={() => setPanel('menu')}>
          {t.menu}
        </button>
      </header>
      <div className="opponent">{bar(opponentOf(viewer))}</div>
      <div className="board-area" key={viewer}>
        <Board
          board={game?.board ?? START_BOARD}
          viewer={viewer}
          mover={player}
          sources={sources}
          selected={selected}
          destinations={targets}
          travel={travel}
          onSelect={setSelected}
          onMove={moveTo}
        />
      </div>
      <div className="control-area">{controls()}</div>
      <div className="self">{bar(viewer)}</div>

      {panel === 'menu' && (
        <Sheet title={t.menu} onClose={() => setPanel(null)}>
          <label className="switch">
            <input type="checkbox" checked={flipBoard} onChange={(event) => props.onFlipBoard(event.target.checked)} />
            <span>{t.flipBoard}</span>
          </label>
          <button type="button" className="secondary wide" onClick={props.onSwitchLanguage}>
            {t.otherLanguage}
          </button>
          {game && !outcome && (
            <button type="button" className="secondary wide" onClick={() => setPanel('resign')}>
              {t.resign}
            </button>
          )}
          <button type="button" className="secondary wide" onClick={() => setPanel('new-match')}>
            {t.newMatch}
          </button>
          <button type="button" className="primary wide" onClick={() => setPanel(null)}>
            {t.close}
          </button>
        </Sheet>
      )}
      {panel === 'resign' && (
        <Sheet title={t.resign} onClose={() => setPanel(null)}>
          <p>{t.resignConfirm(player)}</p>
          <button
            type="button"
            className="danger wide"
            onClick={() => {
              act({ type: 'resign', player });
              setPanel(null);
            }}
          >
            {t.resign}
          </button>
          <button type="button" className="secondary wide" onClick={() => setPanel(null)}>
            {t.cancel}
          </button>
        </Sheet>
      )}
      {panel === 'new-match' && (
        <Sheet title={t.newMatch} onClose={() => setPanel(null)}>
          <p>{t.newMatchConfirm}</p>
          <button type="button" className="danger wide" onClick={props.onLeave}>
            {t.newMatch}
          </button>
          <button type="button" className="secondary wide" onClick={() => setPanel(null)}>
            {t.cancel}
          </button>
        </Sheet>
      )}
      {outcome && resultShown && panel === null && (
        <Result {...props} onHide={() => setResultShown(false)} onNext={() => act({ type: 'next-game' })} />
      )}
    </main>
  );
}

/** True until the first roll of the match has been made. */
const isUntouched = ({ game }: Match): boolean =>
  game !== null && game.turn === null && game.player === game.starter && isStart(game.board);
const isStart = (board: typeof START_BOARD): boolean =>
  board.points[0]!.count === 15 && board.points[23]!.count === 15;

function Result({ match, onRematch, onLeave, onHide, onNext }: Props & { onHide: () => void; onNext: () => void }) {
  const { t, n } = useI18n();
  const outcome = match.game!.outcome!;
  let title = t.draw;
  let detail = t.drawDetail;
  if (outcome.kind === 'win') {
    const { winner, winType, resigned } = outcome;
    // A whole-match win is worth whatever was still missing, so work back from the target.
    const wholeMatch = winType === 'mother' && match.rules.motherWinValue === 'match';
    const points = pointsFor(winType, match.rules, 0);
    title = match.winner ? t.matchWon(winner) : t.gameWon(winner);
    detail = [
      `${t.winType[winType]}${resigned ? ` ${t.resigned}` : ''}`,
      wholeMatch ? t.motherValue.match : t.points(points, n(points)),
    ].join(' · ');
  }
  return (
    <Sheet title={title} onClose={onHide}>
      <p>{detail}</p>
      <div className="final-score">
        {(['white', 'black'] as const).map((player) => (
          <div key={player}>
            <span>{t.player[player]}</span>
            <b>{n(match.score[player])}</b>
          </div>
        ))}
      </div>
      {match.winner ? (
        <>
          <button type="button" className="primary wide" onClick={onRematch}>
            {t.rematch}
          </button>
          <button type="button" className="secondary wide" onClick={onLeave}>
            {t.changeRules}
          </button>
        </>
      ) : (
        <button type="button" className="primary wide" onClick={onNext}>
          {t.nextGame}
        </button>
      )}
      <button type="button" className="secondary wide" onClick={onHide}>
        {t.viewBoard}
      </button>
    </Sheet>
  );
}
