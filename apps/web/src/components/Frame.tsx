import type { ReactNode } from 'react';
import { useI18n } from '../i18n/context.js';
import { InlayPattern, Medallion } from './Inlay.js';

/** The page around everything that is not the board itself: inlay on top, content below. */
export function Frame({ title, onSwitchLanguage, children }: { title: string; onSwitchLanguage: () => void; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <main className="setup">
      <header className="setup-art">
        <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <InlayPattern size={26} />
          </defs>
          <rect width="600" height="260" fill="var(--honey)" />
          <Medallion x={300} y={130} r={112} />
          <Medallion x={40} y={130} r={112} />
          <Medallion x={560} y={130} r={112} />
          <rect width="600" height="26" fill="url(#inlay)" />
          <rect y="234" width="600" height="26" fill="url(#inlay)" />
        </svg>
        <button type="button" className="language" onClick={onSwitchLanguage}>
          {t.otherLanguage}
        </button>
      </header>
      <div className="setup-body">
        <h1>{title}</h1>
        {children}
      </div>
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
