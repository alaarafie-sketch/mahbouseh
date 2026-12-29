import type { CreateRequest, RoomPreview } from '@mahbouseh/room';

/**
 * Where the online rooms are. By default the same address as the site. A copy of the site
 * hosted elsewhere is built with VITE_SERVER set to the address of the rooms, or to "off"
 * when there are none, and then online play is not offered.
 */
const SERVER: string = import.meta.env.VITE_SERVER ?? '';
export const ONLINE_AVAILABLE = SERVER !== 'off';

export async function createRoom(request: CreateRequest): Promise<string | null> {
  try {
    const response = await fetch(`${SERVER}/api/rooms`, { method: 'POST', body: JSON.stringify(request) });
    return response.ok ? ((await response.json()) as { code: string }).code : null;
  } catch {
    return null;
  }
}

/** 'missing' when there is no such room, null when the server cannot be reached. */
export async function lookUpRoom(code: string): Promise<RoomPreview | 'missing' | null> {
  try {
    const response = await fetch(`${SERVER}/api/rooms/${code}`);
    if (response.status === 404) return 'missing';
    return response.ok ? ((await response.json()) as RoomPreview) : null;
  } catch {
    return null;
  }
}

export function openRoomSocket(code: string): WebSocket {
  const address = new URL(`${SERVER}/api/rooms/${code}/live`, location.href);
  address.protocol = address.protocol === 'https:' ? 'wss:' : 'ws:';
  return new WebSocket(address);
}

export function newToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
