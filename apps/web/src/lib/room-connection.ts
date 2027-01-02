import { type Match, type MatchAction, applyAction } from '@mahbouseh/engine';
import {
  type ClientMessage,
  type Intent,
  type Refusal,
  type RoomView,
  type ServerMessage,
  PING,
  PING_INTERVAL,
  PONG,
} from '@mahbouseh/room';

export interface RoomSnapshot {
  readonly connected: boolean;
  /** Set when the server will not let this device in. It then stops trying. */
  readonly refused: Refusal | null;
  /** The room, including this player's own moves that the server has not confirmed yet. */
  readonly view: RoomView | null;
  /** Waiting for the server to answer something that cannot be shown early, such as a roll. */
  readonly waiting: boolean;
  /** How many times the opponent has reminded this player. */
  readonly nudges: number;
  /** The last line the opponent teased this player with. A new object each time. */
  readonly teased: { readonly line: string } | null;
}

interface Options {
  readonly open: () => WebSocket;
  readonly token: string;
  /** Needed only the first time, to take the second seat. */
  readonly name?: string | undefined;
  readonly onChange: (snapshot: RoomSnapshot) => void;
}

const RETRY_DELAYS = [300, 1000, 2000, 4000, 8000];
/** An answer to a ping takes well under a second. Without one the line is dead. */
const PONG_LIMIT = 5000;

/**
 * Keeps one device connected to its room. The server decides everything. A player's own moves
 * are shown at once and quietly replaced by the server's version when it arrives.
 */
export class RoomConnection {
  private socket: WebSocket | null = null;
  private connected = false;
  private refused: Refusal | null = null;
  private confirmed: RoomView | null = null;
  private pending: { id: number; intent: Intent }[] = [];
  private lastId = 0;
  private nudges = 0;
  private teased: RoomSnapshot['teased'] = null;
  private failures = 0;
  private ended = false;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private pongTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly pingTimer: ReturnType<typeof setInterval>;

  constructor(private readonly options: Options) {
    this.pingTimer = setInterval(() => this.check(), PING_INTERVAL);
    this.connect();
  }

  send(intent: Intent): void {
    if (!this.connected || !this.confirmed) return;
    const id = ++this.lastId;
    this.pending.push({ id, intent });
    this.transmit({ type: 'intent', id, intent });
    this.report();
  }

  /** Reminds the opponent that it is their turn. */
  nudge(): void {
    if (this.connected) this.transmit({ type: 'nudge' });
  }

  tease(line: string): void {
    if (this.connected) this.transmit({ type: 'tease', line });
  }

  /** Tells the room whether this player wants teasing. */
  setTeasing(on: boolean): void {
    if (this.connected) this.transmit({ type: 'teasing', on });
  }

  /** Call when the phone wakes or the network returns: finds out now, not at the next ping. */
  check(): void {
    if (this.ended || this.refused) return;
    if (!this.socket) return this.connect();
    if (!this.connected) return;
    this.socket.send(PING);
    this.transmit({ type: 'presence' });
    this.pongTimer ??= setTimeout(() => this.lost(), PONG_LIMIT);
  }

  close(): void {
    this.ended = true;
    clearInterval(this.pingTimer);
    this.drop();
  }

  private connect(): void {
    clearTimeout(this.retryTimer);
    const socket = this.options.open();
    this.socket = socket;
    // A connection attempt that hangs is given up like a silent line.
    this.pongTimer = setTimeout(() => this.lost(), PONG_LIMIT * 2);
    const current = (step: () => void) => () => {
      if (this.socket === socket) step();
    };
    socket.onopen = current(() => {
      const { token, name } = this.options;
      this.transmit(name === undefined ? { type: 'hello', token } : { type: 'hello', token, name });
    });
    socket.onmessage = (event: MessageEvent<string>) => {
      if (this.socket === socket) this.receive(event.data);
    };
    socket.onclose = current(() => this.lost());
    socket.onerror = current(() => this.lost());
  }

  private receive(data: string): void {
    clearTimeout(this.pongTimer);
    this.pongTimer = undefined;
    if (data === PONG) return;
    const message = JSON.parse(data) as ServerMessage;
    switch (message.type) {
      case 'state':
        this.connected = true;
        this.failures = 0;
        this.confirmed = message.view;
        this.pending = this.pending.filter(({ id }) => id > message.ack);
        break;
      case 'rejected':
        // The server saw things differently. Drop our guesses and show its version.
        this.confirmed = message.view;
        this.pending = [];
        break;
      case 'presence':
        if (this.confirmed) this.confirmed = { ...this.confirmed, online: message.online };
        break;
      case 'nudge':
        this.nudges++;
        break;
      case 'tease':
        this.teased = { line: message.line };
        break;
      case 'refused':
        this.refused = message.reason;
        this.drop();
        break;
    }
    this.report();
  }

  private lost(): void {
    this.drop();
    if (this.ended || this.refused) return;
    const delay = RETRY_DELAYS[Math.min(this.failures++, RETRY_DELAYS.length - 1)]!;
    this.retryTimer = setTimeout(() => this.connect(), delay);
    this.report();
  }

  private drop(): void {
    clearTimeout(this.retryTimer);
    clearTimeout(this.pongTimer);
    this.pongTimer = undefined;
    const { socket } = this;
    this.socket = null;
    this.connected = false;
    // Anything unconfirmed may or may not have arrived. The server will say when we are back.
    this.pending = [];
    socket?.close();
  }

  private transmit(message: ClientMessage): void {
    this.socket?.send(JSON.stringify(message));
  }

  private report(): void {
    if (this.ended) return;
    const { view, waiting } = withPending(this.confirmed, this.pending.map(({ intent }) => intent));
    this.options.onChange({ connected: this.connected, refused: this.refused, view, waiting, nudges: this.nudges, teased: this.teased });
  }
}

/** Adds this player's unconfirmed moves to the server's view, as far as they can be foreseen. */
export function withPending(view: RoomView | null, intents: readonly Intent[]): { view: RoomView | null; waiting: boolean } {
  if (!view) return { view, waiting: false };
  let { match } = view;
  for (const intent of intents) {
    const actions = foreseeable(intent, view.you);
    if (!actions) return { view: { ...view, match }, waiting: true };
    try {
      match = actions.reduce<Match>(applyAction, match);
    } catch {
      return { view, waiting: true };
    }
  }
  return { view: { ...view, match }, waiting: false };
}

function foreseeable(intent: Intent, player: RoomView['you']): MatchAction[] | null {
  switch (intent.type) {
    case 'move':
      return intent.moves.map(({ from, die }) => ({ type: 'move', player, from, die }));
    case 'undo':
    case 'end-turn':
      return [{ type: intent.type, player }];
    default:
      return null;
  }
}
