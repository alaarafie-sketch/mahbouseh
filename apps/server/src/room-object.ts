import { DurableObject } from 'cloudflare:workers';
import { type Player, RuleError, opponentOf } from '@mahbouseh/engine';
import {
  type CreateRequest,
  type Room,
  type RoomPreview,
  type RoomView,
  type ServerMessage,
  NUDGE_REST,
  PING,
  PONG,
  SILENCE_LIMIT,
  TEASE_REST,
  applyIntent,
  createRoom,
  freeSeat,
  isWaitingFor,
  joinRoom,
  previewOf,
  readClientMessage,
  readName,
  seatOf,
  setTeasing,
  viewFor,
  wantsTeasing,
} from '@mahbouseh/room';
import { rollDie } from './random.js';

/** Connections that have not said who they are. Beyond this the oldest is closed. */
const MAX_STRANGERS = 5;

/** Kept with each connection, so it survives while the room sleeps. */
interface Attachment {
  readonly player: Player | null;
  readonly since: number;
  /** When this player last reminded the other. */
  readonly nudged?: number;
  /** When this player last teased the other. */
  readonly teased?: number;
  /** Set when the connection ends, because it can still be listed for a moment. */
  readonly closed?: boolean;
}

interface Stored {
  readonly room: Room;
  readonly lastActive: number;
}

/**
 * One online room. It is the only place where this match exists, handles one message at a
 * time, and sleeps free of charge between messages.
 */
export class RoomObject extends DurableObject<Env> {
  private stored: Stored | null = null;
  private readonly lifetime = Number(this.env.ROOM_LIFETIME_SECONDS) * 1000;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    void ctx.blockConcurrencyWhile(async () => {
      this.stored = (await ctx.storage.get<Stored>('stored')) ?? null;
    });
  }

  /** Returns false when this code is already in use. */
  async create(code: string, { name, token, rules, color }: CreateRequest): Promise<boolean> {
    if (this.stored) return false;
    this.save(createRoom(code, rules, { name, token }, color));
    await this.ctx.storage.setAlarm(Date.now() + this.lifetime);
    return true;
  }

  preview(): RoomPreview | null {
    return this.stored && previewOf(this.stored.room);
  }

  /** A device connecting. It has no seat until it says hello. */
  override async fetch(): Promise<Response> {
    const strangers = this.ctx.getWebSockets().filter((other) => !attachmentOf(other).player);
    if (strangers.length >= MAX_STRANGERS) {
      strangers.sort((a, b) => attachmentOf(a).since - attachmentOf(b).since)[0]!.close(1013, 'Too many connections');
    }
    const { 0: device, 1: socket } = new WebSocketPair();
    this.ctx.acceptWebSocket(socket);
    attach(socket, { player: null, since: Date.now() });
    return new Response(null, { status: 101, webSocket: device });
  }

  override async webSocketMessage(socket: WebSocket, text: string | ArrayBuffer): Promise<void> {
    const message = readClientMessage(text);
    if (!message) return socket.close(1008, 'Unexpected message');
    if (message.type === 'hello') return this.welcome(socket, message.token, message.name);

    const { player } = attachmentOf(socket);
    if (!this.stored || !player) return refuse(socket, 'missing');
    if (message.type === 'presence') return send(socket, { type: 'presence', online: this.online() });

    if (message.type === 'nudge') return this.nudge(socket, player, this.stored.room);
    if (message.type === 'tease') return this.tease(socket, player, this.stored.room, message.line);
    if (message.type === 'teasing') {
      this.save(setTeasing(this.stored.room, player, message.on));
      return this.tellEveryone(socket, 0);
    }

    try {
      this.save(applyIntent(this.stored.room, player, message.intent, rollDie));
    } catch (error) {
      if (!(error instanceof RuleError)) throw error;
      // Not allowed, or overtaken by the other player. Show the device where things stand.
      return send(socket, { type: 'rejected', id: message.id, view: viewFor(this.stored.room, player, this.online()) });
    }
    this.tellEveryone(socket, message.id);
  }

  override async webSocketClose(socket: WebSocket): Promise<void> {
    this.goodbye(socket);
  }
  override async webSocketError(socket: WebSocket): Promise<void> {
    this.goodbye(socket);
  }

  /** Wakes a lifetime after the room was made or last used, and deletes it if it has been quiet since. */
  override async alarm(): Promise<void> {
    const expires = (this.stored?.lastActive ?? 0) + this.lifetime;
    if (expires > Date.now()) return this.ctx.storage.setAlarm(expires);
    this.stored = null;
    for (const socket of this.ctx.getWebSockets()) refuse(socket, 'missing');
    await this.ctx.storage.deleteAll();
  }

  private welcome(socket: WebSocket, token: string, givenName: string | undefined): void {
    if (!this.stored) return refuse(socket, 'missing');
    let { room } = this.stored;
    let player = seatOf(room, token);
    if (!player) {
      const free = freeSeat(room);
      if (!free) return refuse(socket, 'full');
      const name = readName(givenName);
      if (!name) return refuse(socket, 'bad-name');
      room = joinRoom(room, { token, name })!;
      player = free;
    }
    // One connection for each seat, and the newest wins. A phone that lost its signal can leave
    // dead ones behind, and a second tab would otherwise play the same seat.
    for (const other of this.ctx.getWebSockets()) {
      if (other === socket || attachmentOf(other).player !== player) continue;
      attach(other, { player: null, since: 0 });
      refuse(other, 'elsewhere');
    }
    attach(socket, { player, since: Date.now() });
    this.save(room);
    this.tellEveryone(socket, 0);
  }

  /** Passes a reminder on, unless it is not the other player's turn or the last one was just now. */
  private nudge(socket: WebSocket, player: Player, room: Room): void {
    const attachment = attachmentOf(socket);
    // A little less than the devices wait, so that a slow connection never swallows one.
    if (Date.now() - (attachment.nudged ?? 0) < NUDGE_REST * 0.8) return;
    if (!isWaitingFor(room, opponentOf(player))) return;
    attach(socket, { ...attachment, nudged: Date.now() });
    this.tellOpponent(player, { type: 'nudge' });
  }

  /** Passes a teasing line on, one at a time, and only between two players who both want it. */
  private tease(socket: WebSocket, player: Player, room: Room, line: string): void {
    const attachment = attachmentOf(socket);
    if (Date.now() - (attachment.teased ?? 0) < TEASE_REST * 0.8) return;
    if (!wantsTeasing(room, 'white') || !wantsTeasing(room, 'black')) return;
    attach(socket, { ...attachment, teased: Date.now() });
    this.tellOpponent(player, { type: 'tease', line });
  }

  private tellOpponent(player: Player, message: ServerMessage): void {
    for (const other of this.ctx.getWebSockets()) {
      if (attachmentOf(other).player === opponentOf(player)) send(other, message);
    }
  }

  private goodbye(socket: WebSocket): void {
    const { player, since } = attachmentOf(socket);
    attach(socket, { player, since, closed: true });
    if (player) this.tellPresence();
  }

  private save(room: Room): void {
    this.stored = { room, lastActive: Date.now() };
    // Not awaited: Cloudflare holds back outgoing messages until this is safely written.
    void this.ctx.storage.put('stored', this.stored);
  }

  /** Who has a connection that has been heard from lately. */
  private online(): RoomView['online'] {
    const online = { white: false, black: false };
    for (const socket of this.ctx.getWebSockets()) {
      const { player, since, closed } = attachmentOf(socket);
      const heard = Math.max(since, this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0);
      if (player && !closed && Date.now() - heard < SILENCE_LIMIT) online[player] = true;
    }
    return online;
  }

  /** `sender` also learns which of its intents this state includes. */
  private tellEveryone(sender: WebSocket, ack: number): void {
    const online = this.online();
    for (const socket of this.ctx.getWebSockets()) {
      const { player } = attachmentOf(socket);
      if (!player || !this.stored) continue;
      send(socket, { type: 'state', view: viewFor(this.stored.room, player, online), ack: socket === sender ? ack : 0 });
    }
  }

  private tellPresence(): void {
    const online = this.online();
    for (const socket of this.ctx.getWebSockets()) {
      if (attachmentOf(socket).player) send(socket, { type: 'presence', online });
    }
  }
}

const attach = (socket: WebSocket, attachment: Attachment): void => socket.serializeAttachment(attachment);
const attachmentOf = (socket: WebSocket): Attachment =>
  (socket.deserializeAttachment() as Attachment | null) ?? { player: null, since: 0 };

function send(socket: WebSocket, message: ServerMessage): void {
  try {
    socket.send(JSON.stringify(message));
  } catch {
    // Already closing. The device will reconnect and be sent everything again.
  }
}

function refuse(socket: WebSocket, reason: Extract<ServerMessage, { type: 'refused' }>['reason']): void {
  send(socket, { type: 'refused', reason });
  try {
    socket.close(1000, reason);
  } catch {
    // Already closed.
  }
}
