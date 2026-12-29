import { MESSAGE_LIMIT, readCode, readCreateRequest } from '@mahbouseh/room';
import { randomCode } from './random.js';

export { RoomObject } from './room-object.js';

/**
 * The web address of each part:
 *   POST /api/rooms             makes a room and returns its code
 *   GET  /api/rooms/CODE        what a guest sees before joining
 *   GET  /api/rooms/CODE/live   the live connection of a player
 * Everything else is the site itself.
 */
export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (pathname === '/api/rooms') {
      return request.method === 'POST' ? makeRoom(request, env) : failure(405);
    }

    const [, given, live] = /^\/api\/rooms\/([^/]+)(\/live)?$/.exec(pathname) ?? [];
    const code = readCode(given ?? '');
    if (!code) return failure(404);
    if (request.method !== 'GET') return failure(405);
    const room = env.ROOMS.getByName(code);
    if (!live) {
      const preview = await room.preview();
      return preview ? json(preview) : failure(404);
    }
    if (request.headers.get('Upgrade') !== 'websocket') return failure(426);
    return room.fetch(request);
  },
} satisfies ExportedHandler<Env>;

async function makeRoom(request: Request, env: Env): Promise<Response> {
  const text = await request.text();
  if (text.length > MESSAGE_LIMIT) return failure(413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return failure(400);
  }
  const wanted = readCreateRequest(body);
  if (!wanted) return failure(400);
  // There are nearly ten million codes, so a clash is rare and a second try is enough.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    if (await env.ROOMS.getByName(code).create(code, wanted)) return json({ code });
  }
  return failure(503);
}

/**
 * Any site may ask, so the copy of the game on GitHub Pages can use these rooms too. That is
 * safe because nothing here relies on cookies: only the private token proves who a player is.
 */
const HEADERS = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
const json = (value: unknown): Response => Response.json(value, { headers: HEADERS });
const failure = (status: number): Response => new Response(null, { status, headers: HEADERS });
