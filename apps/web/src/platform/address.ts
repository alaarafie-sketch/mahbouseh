/** The link to send a friend. It holds only the room code, never anyone's private token. */
export const roomLink = (code: string): string => `${location.origin}${location.pathname}?room=${code}`;

/** The room in this page's address, as written, or null. */
export const roomInAddress = (): string | null => new URLSearchParams(location.search).get('room');

export const showRoomInAddress = (code: string | null): void =>
  history.replaceState(null, '', code === null ? location.pathname : `?room=${encodeURIComponent(code)}`);
