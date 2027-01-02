import { useI18n } from '../i18n/context.js';
import { findLine, wordsOf } from '../i18n/teases.js';

/** The words of one line, with their meaning for someone using the game in English. */
function Words({ line }: { line: string }) {
  const { language } = useI18n();
  const found = findLine(line);
  if (!found) return null;
  return (
    <>
      <span lang="ar" dir="rtl" className={found.strong ? 'strong' : ''}>
        {wordsOf(found)}
      </span>
      {language === 'en' && (
        <small lang="en" dir="ltr">
          {found.en}
        </small>
      )}
    </>
  );
}

/** What a player is saying, next to their name. */
export function Bubble({ said }: { said: { readonly id: number; readonly line: string } | null }) {
  // The live region stays on the page, so that screen readers notice new words.
  return (
    <div className="bubble-place" role="status">
      {said && (
        <p key={said.id} className="bubble">
          <Words line={said.line} />
        </p>
      )}
    </div>
  );
}

export function TeaseLines({ lines, disabled, onPick }: { lines: readonly string[]; disabled: boolean; onPick: (line: string) => void }) {
  return (
    <div className="tease-lines">
      {lines.map((line) => (
        <button key={line} type="button" className="tease-line" disabled={disabled} data-line={line} onClick={() => onPick(line)}>
          <Words line={line} />
        </button>
      ))}
    </div>
  );
}
