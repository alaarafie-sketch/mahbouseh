import { useEffect, useRef } from 'react';
import { initialBoard } from '@mahbouseh/engine';
import { useI18n } from '../i18n/context.js';
import { HELP } from '../i18n/help.js';
import { Board } from './Board.js';
import { DieFace } from './Dice.js';
import { Diagram } from './Diagram.js';

const START = initialBoard();
const nothing = () => {};

/** The rules with pictures. Opens over whatever is on screen, so a match in progress is not disturbed. */
export function HowToPlay({ onClose }: { onClose: () => void }) {
  const { t, n, language } = useI18n();
  const help = HELP[language];
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  const list = (lines: readonly string[]) => (
    <ul>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );

  return (
    <dialog
      ref={dialog}
      className="help"
      aria-label={help.title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="help-top">
        <h1>{help.title}</h1>
        <button type="button" onClick={onClose}>
          {t.close}
        </button>
      </header>
      <article className="help-body">
        <section>
          <h2>{help.goal.title}</h2>
          <ol>
            {help.goal.ways.map((way) => (
              <li key={way}>{way}</li>
            ))}
          </ol>
          <p>{help.goal.note}</p>
        </section>

        <section>
          <h2>{help.path.title}</h2>
          <p>{help.path.text}</p>
          <div className="help-boards">
            {(['white', 'black'] as const).map((player) => (
              <figure key={player}>
                <div className="help-board" inert>
                  <Board board={START} viewer={player} mover={player} sources={[]} selected={null} destinations={[]} travel={null} onSelect={nothing} onMove={nothing} />
                  <svg className={`help-way ${player}`} viewBox="0 0 100 136" aria-hidden="true">
                    <path className="way" d="M86,38 H14 Q8,38 8,44 V92 Q8,98 14,98 H84 m-7,-5 l7,5 l-7,5" />
                  </svg>
                </div>
                <figcaption>{t.colors[player]}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section>
          <h2>{help.turn.title}</h2>
          <div className="help-dice" dir="ltr" aria-hidden="true">
            <DieFace value={6} player="white" />
            <DieFace value={5} player="white" />
          </div>
          {list(help.turn.lines)}
        </section>

        <section>
          <h2>{help.landing.title}</h2>
          <p>{help.landing.text}</p>
          <figure dir="ltr">
            <Diagram
              label={help.landing.picture}
              points={[
                { owner: 'white', count: 2 },
                { mark: 'yes' },
                { owner: 'white', count: 1, mark: 'yes' },
                { owner: 'black', count: 1, mark: 'yes' },
                { owner: 'black', count: 2, mark: 'no' },
              ]}
            />
            <figcaption className="help-captions" aria-hidden="true">
              {[help.landing.from, help.landing.allowed, help.landing.allowed, help.landing.pins, help.landing.blocked].map((caption, i) => (
                <span key={i} dir="auto">
                  {caption}
                </span>
              ))}
            </figcaption>
          </figure>
        </section>

        <section>
          <h2>{help.pinning.title}</h2>
          <div className="help-pair">
            <Diagram label={help.pinning.picture} points={[{ owner: 'white', count: 2, pinned: true }]} />
            {list(help.pinning.lines)}
          </div>
        </section>

        <section>
          <h2>{help.mother.title}</h2>
          <div className="help-pair">
            <Diagram label={help.mother.picture} points={[{ number: n(1), owner: 'white', count: 1, pinned: true, mother: true }]} />
            <div>
              <p>{help.mother.text}</p>
              {list(help.mother.cases)}
            </div>
          </div>
        </section>

        <section>
          <h2>{help.bearingOff.title}</h2>
          <figure className="help-off" dir="ltr">
            <Diagram
              label={help.bearingOff.picture}
              leaving={2}
              points={[
                { number: n(6), owner: 'white', count: 1 },
                { number: n(5) },
                { number: n(4), owner: 'white', count: 2 },
                { number: n(3), owner: 'white', count: 1 },
                { number: n(2) },
                { number: n(1), owner: 'white', count: 1 },
              ]}
            />
            <DieFace value={4} player="white" />
          </figure>
          {list(help.bearingOff.lines)}
        </section>

        <section>
          <h2>{help.scoring.title}</h2>
          <dl className="rules">
            {help.scoring.rows.map(([what, worth]) => (
              <div key={what}>
                <dt>{what}</dt>
                <dd>{worth}</dd>
              </div>
            ))}
          </dl>
          <p>{help.scoring.note}</p>
        </section>

        <section>
          <h2>{help.touch.title}</h2>
          {list(help.touch.lines)}
        </section>
        <button type="button" className="primary wide" onClick={onClose}>
          {t.close}
        </button>
      </article>
    </dialog>
  );
}
