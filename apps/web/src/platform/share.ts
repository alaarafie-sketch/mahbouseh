/** Opens the phone's own share sheet (WhatsApp and so on). */
export const canShare = (): boolean => typeof navigator.share === 'function';

export async function share(title: string, text: string, url: string): Promise<void> {
  try {
    await navigator.share({ title, text, url });
  } catch {
    // Closed without choosing. Nothing to do.
  }
}

/** Returns false when the browser does not allow it. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
