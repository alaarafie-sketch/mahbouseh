import { type ReactNode, useId, useState } from 'react';
import { useI18n } from '../i18n/context.js';
import { HowToPlay } from './HowToPlay.js';
import { InlayPattern, Medallion } from './Inlay.js';

/** The page around everything that is not the board itself: inlay on top, content below. */
export function Frame({ title, onSwitchLanguage, children }: { title: string; onSwitchLanguage: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const inlay = useId();
  const [helping, setHelping] = useState(false);
  return (
    <main className="setup">
      <header className="setup-art">
        <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <InlayPattern id={inlay} size={26} />
          </defs>
          <rect width="600" height="260" fill="var(--honey)" />
          <Medallion x={300} y={130} r={112} />
          <Medallion x={40} y={130} r={112} />
          <Medallion x={560} y={130} r={112} />
          <rect width="600" height="26" fill={`url(#${inlay})`} />
          <rect y="234" width="600" height="26" fill={`url(#${inlay})`} />
        </svg>
        <div className="setup-buttons">
          <button type="button" onClick={() => setHelping(true)}>
            {t.howToPlay}
          </button>
          <button type="button" className="language" onClick={onSwitchLanguage}>
            {t.otherLanguage}
          </button>
        </div>
      </header>
      <div className="setup-body">
        <h1>{title}</h1>
        {children}
      </div>
      {helping && <HowToPlay onClose={() => setHelping(false)} />}
    </main>
  );
}

export function NameField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  return (
    <label className="field">
      <span>{t.nickname}</span>
      <input type="text" name="nickname" autoComplete="nickname" dir="auto" maxLength={20} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
