# Mahbouseh (محبوسة)

**Play: https://alaarafie-sketch.github.io/mahbouseh/**
(also at https://mahbouseh.alaa-rafie.workers.dev/)

Looking after the game, in plain words: [GUIDE.md](GUIDE.md). The full specification: [SPEC.md](SPEC.md).

Every push to `main` is published twice: to GitHub Pages, and to Cloudflare together with the rooms
for online play. Each side runs the tests first and keeps the old version if any of them fails. On
Cloudflare that is done by `scripts/build.mjs`.

## Work on it

You need [Node.js](https://nodejs.org) 22 or newer. In this folder:

```
npm install        once
npm run dev        opens the site on this computer while you edit it
npm test           all tests, about a minute
npm run online     the site with online rooms, at http://localhost:8787
npm run demo       prints a full random game as text
npm run demo 42    the same game every time, for seed 42
```

## Rule decisions

Answers given on points the spec left open. These add to SPEC.md section 2.

1. A move that ends the game is always legal, even if another play would use more dice or a higher die.
2. After pinning the opponent's mother, a player wins the moment their last checker leaves their
   start. Where it lands does not matter.
3. Resigning while your mother is pinned costs the same as losing by the mother.
4. Winning by the mother is worth a whole match (برتية, the default) or a mars (2 points), chosen in
   the match settings. A whole match is added to the matches won, and the points of the match being
   played stay as they were. An immediate win and a later one score the same. This replaces the
   default and "ending the match" in SPEC.md sections 2.8 and 7.
5. With "win immediately" on, the first mother pinned wins, so draws cannot happen.
6. After a draw, whoever started the drawn game starts again.
7. Players go on for as many matches as they like. The score counts the matches each has won. The next
   match starts from zero, and the winner of the last one goes first.
8. A pinned checker inside your own home counts as being home when bearing off the others.
9. Players see the board as if sitting opposite each other. White starts at the top right and moves
   counterclockwise to a home at the bottom right. Black starts at the top left and moves clockwise to
   a home at the bottom left. This replaces "home in the same screen position" in SPEC.md section 5.
10. A player chooses White, Black or Random against the computer. Online, whoever creates the room
    chooses and the friend gets the other colour. Colours stay the same from match to match.

## The computer opponent

It judges a position with a small neural network that forecasts how the game will end: normal win,
mars, mother or draw, for either side. The match score and house rules then decide what each ending
is worth. It learned only by playing itself, separately for each way of handling a mother at risk.

- **Easy** picks among reasonable moves, with some chance of a mistake.
- **Medium** plays the move it judges best, using a smaller network with less training.
- **Hard** uses the full network, and also looks at every roll the opponent could get next and their
  best reply to each.

Measured over single games: Medium beats Easy about 83% of the time, and Hard beats Medium about 67%.

```
npm run compare -w @mahbouseh/ai -- hard medium 60          plays two levels against each other
npm run train -w @mahbouseh/ai -- play-on 12                trains the full network again (12 minutes)
npm run train -w @mahbouseh/ai -- play-on 1.5 8             trains the smaller one again
```

## Online rooms

Each room is one Cloudflare Durable Object: a tiny private server with its own storage that sleeps
between messages. It holds the match, rolls the dice with a secure generator and checks every move
with the rules engine. Devices only send what the player wants to do.

- A player's place is proved by a random private token kept on their device. The link holds only the
  room code. The same player opening a second tab takes over from the first.
- Every change is saved before anyone is told about it, so a refresh, a lost signal or a server
  restart in the middle of a turn loses nothing.
- A player who is silent for 40 seconds is shown as disconnected. If they had no legal move, the
  other device passes for them.
- After 5 seconds of waiting, a player can press Remind. It plays a sound on the other player's
  device, at most once every 10 seconds, and only if the game is open there.
- Teasing (تزريك): each player can have one ready-made line on the screen at a time. Devices send only
  which line it is, never text. Either player can turn it off in the menu, and the room then stops it
  for both. The lines follow the moment, not how good a move was,
  which is for the player to judge: after their own move until Done, after the other one's move, when
  the other one is late, and at the end. The computer teases too. The lines are in `apps/web/src/i18n/teases.ts`, where each can also
  have a form for addressing a woman, unused until players have accounts. When each fits is decided in
  `lib/teasing.ts`.
- The next game, or a rematch, starts when both players have asked for it.
- One device can have several matches open, listed on the first screen. Each has its own background
  colour and inlay (four looks, in `Inlay.tsx` and `styles.css`), given out on that device only.
- A room is deleted after 24 hours without play (`ROOM_LIFETIME_SECONDS` in `wrangler.jsonc`).

`wrangler.jsonc` lets one Cloudflare Worker serve the site and the rooms together. In Cloudflare,
connect this repository with build command `npm run build` and deploy command `npx wrangler deploy`.
The copy on GitHub Pages uses the same rooms, at the address given by `VITE_SERVER` in
`.github/workflows/publish.yml`. Setting it to `"off"` hides online play there.

## On a phone, and without internet

The site can be installed: Android offers a button on the first screen, and on an iPhone it is
Share, then "Add to Home Screen". After one visit it opens and plays the computer without internet.

- `apps/web/offline-copy.ts` lists every file of the site at build time, and
  `src/service-worker.js` keeps a copy of them on the device.
- A new version is picked up the next time the page is opened. It never changes files under an open game.
- The icons in `apps/web/public` are the medallion from the board.
- Dice and checkers are recordings of a real table, in `apps/web/src/sounds`, cleaned and made deeper.
  The pin has a thump added. To add a take, add a file with the next number. The other sounds are
  generated in `platform/sound.ts`.

## Layout

```
apps/web/src
  components/            screens, board, checkers, dice
  i18n/strings.ts        all wording, Arabic and English
  i18n/help.ts           the words of the how-to-play page
  i18n/teases.ts         the teasing lines
  i18n/roll-names.ts     traditional roll names, to be checked
  sounds/                recordings of dice and checkers
  lib/                   board layout, where a checker can go, saving, the connection to a room
  platform/              dice, storage, sharing, sound, vibration, installing and the server's address, kept separate for a future native app
apps/server/src
  index.ts           web addresses: make a room, look at one, connect to one
  room-object.ts     one room: connections, storage, dice, deletion after 24 hours
packages/room/src
  protocol.ts    every message between device and server, and how it is checked
  room.ts        seats, opening roll, turns, next game and rematch, as plain functions
packages/ai/src
  features.ts      what it looks at: race, pins, exposed checkers, blocks, both mothers
  network.ts       the network that forecasts the result
  match-value.ts   what each result is worth at this score and with these house rules
  choose.ts        the three levels
packages/engine/src
  rules.ts     house rules: options, defaults and validation, all in one place
  board.ts     points, pinning, race distance
  moves.ts     legal moves, landing, bearing off, how a game ends
  game.ts      one game: roll, move, undo, end turn, resign
  match.ts     match score, starting player, next game
packages/engine/test
  spec.test.ts     the 13 tests from SPEC.md section 7, in order
  match.test.ts    match flow, scoring and the decisions above
  random-*         5,000 random full games
  reference-*      compares legal moves with a second, separate version of the rules
```

The engine never rolls dice itself. Dice are passed in, by the server online or by the device locally.
