import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import type { Level } from '@mahbouseh/ai';
import { type Match, type Player, initialBoard, legalMoves, mustPass, opponentOf, pointsFor } from '@mahbouseh/engine';
import { NUDGE_REST } from '@mahbouseh/room';
import { useI18n } from '../i18n/context.js';
import { rollName } from '../i18n/roll-names.js';
import { destinationsFrom } from '../lib/destinations.js';
import { announce, happeningBetween } from '../lib/events.js';
import { useSettings } from '../lib/settings.js';
import { type Table, latestTravel } from '../lib/table.js';
import { useMedia } from '../lib/use-media.js';
import { useReplay } from '../lib/use-replay.js';
import { useComputer } from '../lib/use-local-table.js';
import { type Teasing, useTeasing } from '../lib/use-teasing.js';
import { Board, type Travel } from './Board.js';
import { CAN_VIBRATE } from '../platform/vibration.js';
import { DieFace, TurnDice } from './Dice.js';
import { HowToPlay } from './HowToPlay.js';
import { PlayerBar } from './PlayerBar.js';
import { RulesSummary } from './RulesSummary.js';
import { Sheet } from './Sheet.js';
import { Bubble, TeaseLines } from './Tease.js';

interface Props {
  table: Table;
  /** null unless playing the computer. */
  computerLevel: Level | null;
  onSwitchLanguage: () => void;
}

type Panel = 'menu' | 'tease' | 'help' | 'resign' | 'leave' | null;

const PASS_DELAY = 2400;
/** Online, the other device passes for a player whose own device has gone quiet. */
const PASS_FOR_OPPONENT_DELAY = 4500;
const RESULT_DELAY = 900;
/** Seconds a checker travels before it lands, as in styles.css. */
const LANDING = 0.26;
/** The opponent gets this long before they can be reminded. */
const PATIENCE = 5000;
/** Tall enough for a row of its own for teasing, with the board still at least as high as it is wide. */
const ROOM_TO_TALK = '(max-aspect-ratio: 21/40), (min-aspect-ratio: 1/1) and (min-height: 600px)';
const START_BOARD = initialBoard();

export function GameScreen(props: Props) {
  const { table, computerLevel } = props;
  const { preferences, prefer } = useSettings();
  const { match, seat, online } = table;
  const { t, n } = useI18n();
  const { game } = match;
  const [picked, setPicked] = useState<number | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [resultShown, setResultShown] = useState(false);
  const travelId = useRef(0);

  const player = game?.player ?? 'white';
  const outcome = game?.outcome ?? null;
  const opponentTurn = seat !== null && game !== null && !outcome && player !== seat;
  const viewer = seat ?? (preferences.flipBoard ? player : 'white');
  const passing = game !== null && mustPass(game);
  const resigning = seat ?? player;
  const replay = useReplay(match, LANDING, preferences);
  const { frame } = replay;
  const canAct = table.ready && !opponentTurn && !frame;

  // Show moves made by the computer or an online opponent travelling to where they landed.
  const [burst, setBurst] = useState<number | null>(null);
  const [shown, setShown] = useState(match);
  if (shown !== match) {
    setShown(match);
    const happening = happeningBetween(shown, match, seat);
    if (happening) setBurst(happening.pinnedAt);
    const latest = opponentTurn || outcome ? latestTravel(shown, match) : null;
    if (latest && latest.player !== seat && seat !== null) setTravel({ id: -match.gameNumber * 1000 - latest.id, ...latest.path });
  }

  // Sound and vibration for whatever just changed, whoever did it.
  const heard = useRef(match);
  useEffect(() => {
    const happening = happeningBetween(heard.current, match, seat);
    // Online, the roll that starts the match is the second player's single die.
    const secondDie = online && !heard.current.game && happening?.sound === 'dice';
    heard.current = match;
    if (happening) announce(secondDie ? { ...happening, sound: 'die' } : happening, preferences, travel ? LANDING : 0);
    // Only a new match state makes a sound, not a changed setting.
  }, [match]);

  // Online, the first dice of a match are rolled one at a time, before there is a game.
  const openingDice = game || !online ? 0 : Number(online.opening.white !== null) + Number(online.opening.black !== null);
  const openingHeard = useRef(openingDice);
  useEffect(() => {
    // After a tie the count goes back from two to one.
    if (openingDice > 0 && openingDice !== openingHeard.current) announce({ sound: 'die', pinnedAt: null }, preferences, 0);
    openingHeard.current = openingDice;
  }, [openingDice]);

  // Reminding the opponent, and being reminded.
  const [patient, setPatient] = useState(false);
  const [resting, setResting] = useState(false);
  const [nudgedIn, setNudgedIn] = useState<Match | null>(null);
  useEffect(() => {
    setPatient(false);
    const timer = setTimeout(() => setPatient(true), PATIENCE);
    return () => clearTimeout(timer);
  }, [match, openingDice, seat && online?.goingOn[seat]]);
  useEffect(() => {
    if (!resting) return;
    const timer = setTimeout(() => setResting(false), NUDGE_REST);
    return () => clearTimeout(timer);
  }, [resting]);
  const nudges = online?.nudges ?? 0;
  const nudgesHeard = useRef(nudges);
  useEffect(() => {
    if (nudges > nudgesHeard.current) {
      announce({ sound: 'nudge', pinnedAt: null }, preferences, 0);
      setNudgedIn(match);
    }
    nudgesHeard.current = nudges;
  }, [nudges]);
  // It stays until this player does something, so it is still there when they pick the phone up.
  const nudged = nudgedIn === match;
  const teasing = useTeasing(table, panel !== null && panel !== 'tease', patient && opponentTurn);
  const roomToTalk = useMedia(ROOM_TO_TALK);
  const teaseButton = teasing && teasing.canSend !== null && game && (
    <button type="button" className="tease-button" disabled={!teasing.canSend} onClick={() => setPanel('tease')}>
      {t.tease}
    </button>
  );
  const nudgeButton = online && (
    <button
      type="button"
      className="secondary nudge"
      disabled={!patient || resting || !table.ready || !online.opponentConnected}
      onClick={() => {
        online.nudge();
        setResting(true);
      }}
    >
      {resting ? t.nudgeSent : t.nudge}
    </button>
  );

  const sources = useMemo(
    () => (game && canAct ? [...new Set(legalMoves(game).map((move) => move.from))] : []),
    [game, canAct],
  );
  const selected = picked !== null && sources.includes(picked) ? picked : null;
  const destinations = useMemo(
    () => (game && selected !== null ? destinationsFrom(game, selected) : []),
    [game, selected],
  );
  const targets = useMemo(() => destinations.map((d) => d.to), [destinations]);
  const canBearOff = targets.includes('off');

  const act = (step: () => void) => {
    step();
    setNudgedIn(null);
    setPicked(null);
    setTravel(null);
  };

  const moveTo = (to: number | 'off', dragged: boolean) => {
    const destination = destinations.find((d) => d.to === to);
    if (!destination || selected === null) return;
    act(() => table.play(destination.moves));
    if (!dragged) setTravel({ id: ++travelId.current, from: selected, to });
  };

  // With nothing to play, show the message for a moment, then pass by itself.
  const replaying = frame !== null;
  const pass = useRef(table.pass);
  pass.current = table.pass;
  const passDelay = online && opponentTurn ? PASS_FOR_OPPONENT_DELAY : PASS_DELAY;
  useEffect(() => {
    if (!passing || !table.ready || replaying) return;
    const timer = setTimeout(() => pass.current(), passDelay);
    return () => clearTimeout(timer);
  }, [passing, passDelay, table.ready, match, replaying]);

  useComputer(table, computerLevel, panel !== null);

  // Let the last move be seen before the result covers it.
  const over = outcome !== null;
  useEffect(() => {
    setResultShown(false);
    if (!over) return;
    const timer = setTimeout(() => setResultShown(true), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [over, match.gameNumber]);

  const turn = game?.turn ?? null;
  const turnFinished = turn !== null && !passing && canAct && sources.length === 0;

  const startControls = () => {
    // Online, each player rolls their own die. On one device, one tap rolls both.
    const rolled = online ? online.opening : { white: match.openingRoll?.white ?? null, black: match.openingRoll?.black ?? null };
    const tie = rolled.white !== null && rolled.white === rolled.black;
    const mine = online && seat ? rolled[seat] : null;
    const waiting = mine !== null && !tie;
    return (
      <div className="controls opening">
        <div className="opening-dice">
          {online &&
            (['white', 'black'] as const).map((who) => rolled[who] !== null && <DieFace key={who} value={rolled[who]} player={who} />)}
          <p role="status">{tie ? t.openingTie(n(rolled.white!)) : waiting ? t.waitingForOpponent : t.openingHelp}</p>
        </div>
        {!waiting && (
          <button type="button" className="primary" disabled={!table.ready} onClick={() => act(table.rollForStart)}>
            {online ? t.rollOwnDie : t.rollToStart}
          </button>
        )}
        {waiting && nudgeButton}
      </div>
    );
  };

  const replayButton = (
    <button type="button" className="secondary" onClick={replay.start}>
      {t.replay}
    </button>
  );

  const replayControls = ({ turn, player }: NonNullable<typeof frame>) => (
    <div className="controls">
      <span className="spacer" />
      <div className="roll">
        <div className="roll-line">
          <TurnDice turn={turn} player={player} />
          <span className="roll-name" lang="ar">
            {rollName(turn.dice)}
          </span>
        </div>
        <p role="status">{turn.maxDice === 0 ? t.noMove : t.lastMoveOf(player)}</p>
      </div>
      <button type="button" className="secondary" onClick={replay.stop}>
        {t.skip}
      </button>
    </div>
  );

  const controls = () => {
    if (!game) return startControls();
    if (frame) return replayControls(frame);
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
            <p role="status">{opponentTurn ? t.opponentTurn : t.yourTurn(player)}</p>
          )}
          {opponentTurn ? (
            nudgeButton
          ) : (
            <div className="opening-buttons">
              {replay.available && replayButton}
              <button type="button" className="primary" disabled={!table.ready} onClick={() => act(table.roll)}>
                {t.roll}
              </button>
            </div>
          )}
        </div>
      );
    }
    const hint = passing ? t.noMove : opponentTurn ? t.opponentTurn : turnFinished ? t.pressDone : selected === null ? t.pickChecker : t.pickPoint;
    return (
      <div className="controls">
        {!opponentTurn && turn.moves.length === 0 && replay.available ? (
          replayButton
        ) : (
          <button type="button" className="secondary" disabled={!canAct || turn.moves.length === 0} onClick={() => act(table.undo)}>
            {t.undo}
          </button>
        )}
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
        {opponentTurn && nudgeButton ? (
          nudgeButton
        ) : (
          <button type="button" className="primary" disabled={!turnFinished} onClick={() => act(table.endTurn)}>
            {t.done}
          </button>
        )}
      </div>
    );
  };

  const trouble = online && (!online.connected ? t.reconnecting : !online.opponentConnected ? t.opponentOffline : null);
  const notice = trouble ?? (nudged && !opponentTurn ? t.nudged : null);

  const bar = (who: typeof player) => (
    <div className={who === viewer ? 'self' : 'opponent'}>
      <PlayerBar match={match} player={who} canBearOff={who === player && canBearOff} onBearOff={() => moveTo('off', false)} />
      {teasing && (who === viewer || !roomToTalk) && !(outcome && resultShown) && <Bubble said={teasing.said[who]} />}
    </div>
  );

  return (
    <main className={`game ${roomToTalk && teasing ? 'talking' : ''}`}>
      <header className="top-line">
        {notice ? (
          <p className="trouble" role="status">
            {notice}
          </p>
        ) : (
          <h1>{t.title}</h1>
        )}
        <div className="top-buttons">
          {!roomToTalk && teaseButton}
          <button type="button" className="menu-button" onClick={() => setPanel('menu')}>
            {t.menu}
          </button>
        </div>
      </header>
      {bar(opponentOf(viewer))}
      {roomToTalk && teasing && (
        <div className="talk">
          {!(outcome && resultShown) && <Bubble said={teasing.said[opponentOf(viewer)]} />}
          {teaseButton}
        </div>
      )}
      <div className="board-area" key={viewer}>
        <Board
          board={frame?.board ?? game?.board ?? START_BOARD}
          viewer={viewer}
          mover={frame?.player ?? player}
          sources={sources}
          selected={selected}
          destinations={targets}
          travel={frame ? frame.travel : travel}
          burst={frame ? frame.burst : burst}
          onSelect={setPicked}
          onMove={moveTo}
        />
      </div>
      <div className={`control-area ${nudged && !frame ? 'urged' : ''}`}>{controls()}</div>
      {bar(viewer)}

      {panel === 'menu' && (
        <Sheet title={t.menu} onClose={() => setPanel(null)}>
          {seat === null && (
            <label className="switch">
              <input type="checkbox" checked={preferences.flipBoard} onChange={(event) => prefer({ flipBoard: event.target.checked })} />
              <span>{t.flipBoard}</span>
            </label>
          )}
          <label className="switch">
            <input type="checkbox" name="sound" checked={preferences.sound} onChange={(event) => prefer({ sound: event.target.checked })} />
            <span>{t.sound}</span>
          </label>
          {CAN_VIBRATE && (
            <label className="switch">
              <input type="checkbox" name="vibration" checked={preferences.vibration} onChange={(event) => prefer({ vibration: event.target.checked })} />
              <span>{t.vibration}</span>
            </label>
          )}
          {seat !== null && (!online || online.teasing) && (
            <label className="switch">
              <input type="checkbox" name="teasing" checked={preferences.teasing} onChange={(event) => prefer({ teasing: event.target.checked })} />
              <span>
                {t.tease}
                {teasing?.canSend === null && <small>{t.teaseOffThere}</small>}
              </span>
            </label>
          )}
          <button type="button" className="secondary wide" onClick={() => setPanel('help')}>
            {t.howToPlay}
          </button>
          <button type="button" className="secondary wide" onClick={props.onSwitchLanguage}>
            {t.otherLanguage}
          </button>
          <RulesSummary rules={match.rules} />
          {game && !outcome && (
            <button type="button" className="secondary wide" disabled={!table.ready} onClick={() => setPanel('resign')}>
              {t.resign}
            </button>
          )}
          <button type="button" className="secondary wide" onClick={() => setPanel('leave')}>
            {online ? t.leaveRoom : t.newMatch}
          </button>
          <button type="button" className="primary wide" onClick={() => setPanel(null)}>
            {t.close}
          </button>
        </Sheet>
      )}
      {panel === 'tease' && teasing && (
        <Sheet title={t.tease} onClose={() => setPanel(null)}>
          <TeaseLines
            lines={teasing.lines}
            disabled={!teasing.canSend}
            onPick={(line) => {
              teasing.send(line);
              setPanel(null);
            }}
          />
          <button type="button" className="secondary wide" onClick={() => setPanel(null)}>
            {t.close}
          </button>
        </Sheet>
      )}
      {panel === 'help' && <HowToPlay onClose={() => setPanel(null)} />}
      {panel === 'resign' && (
        <Sheet title={t.resign} onClose={() => setPanel(null)}>
          <p>{t.resignConfirm(resigning)}</p>
          <button
            type="button"
            className="danger wide"
            onClick={() => {
              act(table.resign);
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
      {panel === 'leave' && (
        <Sheet title={online ? t.leaveRoom : t.newMatch} onClose={() => setPanel(null)}>
          <p>{online ? t.leaveRoomHelp : t.newMatchConfirm}</p>
          <button type="button" className="danger wide" onClick={table.leave}>
            {online ? t.leaveRoom : t.newMatch}
          </button>
          <button type="button" className="secondary wide" onClick={() => setPanel(null)}>
            {t.cancel}
          </button>
        </Sheet>
      )}
      {outcome && resultShown && panel === null && <Result table={table} teasing={teasing} nudgeButton={nudgeButton} onHide={() => setResultShown(false)} />}
    </main>
  );
}

/** True until the first roll of the match has been made. */
const isUntouched = ({ game }: Match): boolean =>
  game !== null && game.turn === null && game.player === game.starter && isStart(game.board);
const isStart = (board: typeof START_BOARD): boolean =>
  board.points[0]!.count === 15 && board.points[23]!.count === 15;

function Result({ table, teasing, nudgeButton, onHide }: { table: Table; teasing: Teasing | null; nudgeButton: ReactNode; onHide: () => void }) {
  const { t, n } = useI18n();
  const { match, seat, online } = table;
  // Online, both players have to ask before play goes on.
  const goingOn = (who: Player | null) => online !== null && who !== null && online.goingOn[who];
  const waiting = goingOn(seat);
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
      {teasing && seat && (
        <div className="result-teasing">
          <Bubble said={teasing.said[opponentOf(seat)]} />
          {teasing.said[seat] ? (
            <Bubble said={teasing.said[seat]} />
          ) : (
            teasing.canSend !== null && <TeaseLines lines={teasing.lines.filter((line) => outcome.kind === 'draw' || !line.startsWith('friendly'))} disabled={!teasing.canSend} onPick={teasing.send} />
          )}
        </div>
      )}
      {(waiting || goingOn(seat && opponentOf(seat))) && (
        <p role="status">{waiting ? t.waitingForOpponent : t.opponentReady}</p>
      )}
      {waiting ? (
        nudgeButton
      ) : (
        <button type="button" className="primary wide" disabled={!table.ready} onClick={table.goOn}>
          {match.winner ? t.rematch : t.nextGame}
        </button>
      )}
      {match.winner && (
        <button type="button" className="secondary wide" onClick={table.leave}>
          {online ? t.leaveRoom : t.changeRules}
        </button>
      )}
      <button type="button" className="secondary wide" onClick={onHide}>
        {t.viewBoard}
      </button>
    </Sheet>
  );
}
