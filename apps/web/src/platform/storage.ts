/** Saving on this device. Wrapped so a native app can replace it, and so a full or blocked store never breaks play. */
const PREFIX = 'mahbouseh:';

export function load(key: string): unknown {
  try {
    const text = localStorage.getItem(PREFIX + key);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private browsing or no space: the game carries on, it just is not remembered.
  }
}
