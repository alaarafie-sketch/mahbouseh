/** Lost connections, restarts and old rooms, on the real server. */
import { expect, test } from 'vitest';
import { Device, HERE, newCode, playUntil, startServer, stopServer, token } from './harness.js';

test('losing the connection, or the whole server restarting, mid-turn loses nothing', { timeout: 90_000 }, async () => {
  const code = await newCode();
  let white = await Device.open(code, { token: token('a') });
  let black = await Device.open(code, { token: token('b'), name: 'Lina' });
  await white.until(() => white.view?.names.black && black.view);
  await playUntil({ white, black }, (match) => match.game?.turn?.moves.length === 1);
  const before = JSON.stringify(white.view!.match);

  black.close();
  await white.until(() => white.view?.online.black === false);
  black = await Device.open(code, { token: token('b') });
  await white.until(() => white.view?.online.black === true);
  await black.until(() => black.view);
  expect(black.view!.you).toBe('black');
  expect(JSON.stringify(black.view!.match)).toBe(before);

  await stopServer();
  await startServer();
  white = await Device.open(code, { token: token('a') });
  black = await Device.open(code, { token: token('b') });
  await black.until(() => white.view && black.view);
  expect(JSON.stringify(white.view!.match)).toBe(before);
  await playUntil({ white, black }, (match) => match.game?.outcome != null);
});

test('a second tab takes over the seat, and the first is told so', async () => {
  const code = await newCode();
  const first = await Device.open(code, { token: token('a') });
  await first.until(() => first.view);
  const second = await Device.open(code, { token: token('a') });
  await second.until(() => second.view);
  await first.until(() => first.closed);
  expect(first.messages.at(-1)).toEqual({ type: 'refused', reason: 'elsewhere' });
  expect(second.view).toMatchObject({ you: 'white', online: { white: true, black: false } });
});

test('a room nobody plays in is deleted, but one in use is kept', { timeout: 60_000 }, async () => {
  await stopServer();
  await startServer('--var', 'ROOM_LIFETIME_SECONDS:3');
  const quiet = await newCode();
  const busy = await newCode();
  const exists = async (code: string) => (await fetch(`${HERE}/api/rooms/${code}`)).status === 200;
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const device = await Device.open(busy, { token: token('a') });
    await device.until(() => device.view);
    device.close();
  }
  expect(await exists(busy)).toBe(true);
  expect(await exists(quiet)).toBe(false);
  const late = await Device.open(quiet, { token: token('a') });
  await late.until(() => late.messages[0]);
  expect(late.messages).toEqual([{ type: 'refused', reason: 'missing' }]);
});
