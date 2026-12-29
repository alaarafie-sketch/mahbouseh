import { useSyncExternalStore } from 'react';
import { useI18n } from '../i18n/context.js';
import { install, installWay, onInstallChange } from '../platform/install.js';

/** Offers to put the game on the home screen, where this device allows it. */
export function InstallHint() {
  const { t } = useI18n();
  const way = useSyncExternalStore(onInstallChange, installWay);
  if (!way) return null;
  return (
    <section className="field">
      <h2>{t.installTitle}</h2>
      <p>{way === 'button' ? t.installHelp : t.installFromShareMenu}</p>
      {way === 'button' && (
        <button type="button" className="secondary wide" onClick={() => void install()}>
          {t.install}
        </button>
      )}
    </section>
  );
}
