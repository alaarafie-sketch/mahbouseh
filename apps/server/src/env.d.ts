interface Env {
  readonly ASSETS: Fetcher;
  /** A number from wrangler.jsonc, or text when set on the command line. */
  readonly ROOM_LIFETIME_SECONDS: number | string;
  readonly ROOMS: DurableObjectNamespace<import('./room-object.js').RoomObject>;
}
