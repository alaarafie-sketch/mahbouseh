# Mahbouseh (محبوسة): build spec

## 1. What to build

A mobile-first web game of Mahbouseh, the Levantine "pinning" version of backgammon, played the Syrian way.

Two modes:

1. **Against the computer**, with three difficulty levels. Works offline.
2. **Against a friend online**, by sharing a room link or short code. No accounts.

It ships first as a website that can be installed to a phone's home screen (PWA). It will later be wrapped as an iOS and Android app, so keep that path open, but do not build the native apps now.

This is a private game for friends. Do not add sign-in, email, payments, ads, analytics, public matchmaking, leaderboards or chat.

## 2. Game rules

Mahbouseh is NOT standard backgammon. There is no hitting and no bar. Follow this section exactly, and do not fill gaps with standard backgammon rules. If something is unclear, ask.

### 2.1 Board and setup

- 24 points, numbered 1 to 24 in one shared numbering. 15 checkers per player, two dice.
- **White** starts with all 15 checkers on point 24, moves down towards 1. White's home is points 1 to 6.
- **Black** starts with all 15 checkers on point 1, moves up towards 24. Black's home is points 19 to 24.

### 2.2 Starting

- For the first game, each player rolls one die. Higher starts; ties re-roll. The starter then rolls both dice for the first turn.
- In later games, the previous winner starts. After a draw, the same player starts again.

### 2.3 Moving

- Each die is a separate move. One checker may use both dice if the intermediate landing point is also legal.
- A double is played four times.
- A checker may land on a point that is:
  - empty,
  - held by the player's own checkers, including where they are pinning an opposing checker, or
  - occupied by exactly one opposing checker and nothing else. This pins it.
- A checker may not land on a point that has:
  - two or more opposing checkers, or
  - one or more opposing checkers on top of a pinned checker.
- A player must use as many dice as legally possible. If either die can be played but not both, the higher must be played.
- If no legal move exists, the turn passes automatically with a clear message.

### 2.4 Pinning (الحبس)

- Landing on a single opposing checker traps it. It stays on that point, underneath, and cannot move.
- The pinning player controls the point and may add more checkers to it.
- The pinned checker is free as soon as the last opposing checker leaves the point.
- A point can hold at most one pinned checker.

### 2.5 Bearing off

- A player may bear off only when all of their remaining checkers are in their home.
- An exact roll bears off a checker from that point. A higher roll may bear off from the furthest occupied point only if no checker of theirs is further back.
- A pinned checker cannot be borne off. It still counts as an occupied point when deciding whether a higher roll can be used.

### 2.6 The mother (الأم)

The "mother" is a player's last checker left on their own starting point (24 for White, 1 for Black).

When a player pins the opponent's mother:

- **If the pinning player has no checkers left on their own starting point:** they win immediately.
- **If they still have checkers on their own starting point:** play continues, with a visible "mother pinned" indicator.
  - If they get their last checker off their starting point safely, they win at that moment.
  - If their own mother is pinned first, the game is a draw and nobody scores.

### 2.7 Scoring

- A **game** is one round. A **match (برتية)** is a race to a target score.
- Normal win: 1 point.
- Mars (مارس), when the loser has not borne off any checker: 2 points.
- Win by pinning the mother: depends on the house rule below.

### 2.8 House rules

Chosen when creating a match, visible to both players, locked once it starts:

| Setting | Options | Default |
|---|---|---|
| Match target | 1, 3, 5, 7 | 5 |
| Pinning the mother is worth | 2 points / the whole match (برتية كاملة) | 2 points |
| If the pinner's own mother is still at risk | Play on as in 2.6 / win immediately | Play on |

Keep these in one typed config object, so more house rules can be added easily.

## 3. Playing online with a friend

- The host enters a nickname, picks the house rules, and gets a 5-character room code and a link. Avoid look-alike characters such as 0/O and 1/I.
- Provide "Share" (native share sheet, so it works with WhatsApp) and "Copy link" buttons.
- The friend opens the link, enters a nickname, and plays.
- Two players per room. Anyone else sees "room is full".
- Store a random private player token on each device. It restores that player's seat after a refresh, lost signal or locked phone. Never put it in the shared link.
- Show when the opponent is disconnected. Keep an inactive room for 24 hours, then delete it.
- Offer a rematch after a match, and a resign button with confirmation. Resigning gives up the current game as a normal loss, or as a mars if the resigning player has borne off nothing.
- **The server is the authority.** It rolls the dice with a cryptographically secure generator, validates every move and holds the game state. Clients only send intentions.

## 4. Computer opponent

- Runs in the browser in a Web Worker, so the screen never freezes.
- Uses the same rules engine as everything else, and must never see future dice.
- **Easy:** picks from reasonable moves with some randomness.
- **Medium:** picks the best move by position evaluation.
- **Hard:** also looks ahead over the opponent's possible rolls. Under 2 seconds a move on a typical phone.
- Evaluation should consider: race distance, opposing checkers pinned (worth more the closer they are to their own start), own checkers exposed to pinning, blocked points in a row, safety of own mother, chance to pin the opposing mother, and the match score with house rules.

## 5. Interface

- Design for a phone in portrait first, then landscape and desktop.
- Arabic and English, switchable, defaulting to Arabic. Arabic layout is right to left, but the board must not be mirrored by the language setting.
- Each player sees the board from their own side, with their home in the same screen position.
- Tap a checker to highlight its legal destinations, then tap a destination. Dragging also works.
- **A pinned checker must be obvious at a glance:** visible under the pinning checker, not just hinted by colour.
- Tall stacks compress and show a count.
- Undo is allowed until the player presses "Done". The dice cannot be undone.
- Show dice left to play, race distance, borne-off checkers, match score and whose turn it is.
- Short dice, move and pin animations, with sound and vibration that can be turned off.
- A short illustrated "How to play" page in both languages.
- Look: a warm wooden Damascene board with inlaid geometric detail, original artwork, readable before decorative.
- Optional touch: show the traditional roll name, such as "شيش بيش" for 6-5 and "دوشيش" for 6-6. Keep the names in one editable file and ask me to check them.

## 6. Technical approach

- TypeScript throughout, React with Vite.
- **Rules engine:** a separate pure TypeScript package with no UI, network or random calls. Used unchanged by the browser, server and computer opponent.
- **Online play:** one Cloudflare Durable Object per room, using WebSockets, served with the site from a Cloudflare Worker. If you think another option is clearly simpler or cheaper, explain why before switching. Check current free-tier limits first.
- Save the match against the computer locally, so closing the page does not lose it.
- Keep platform features (share, vibration, storage) behind small wrappers so the site can later be packaged with Capacitor.

Suggested layout:

```
packages/engine    rules, move generation, scoring, tests
packages/ai        computer opponent
apps/web           React interface and PWA
apps/server        rooms and WebSockets
```

## 7. Tests the engine must pass

1. The starting position has 15 checkers each, and a race distance of 360 for each player.
2. Landing on a single opposing checker pins it, and it has no legal moves.
3. A point with a pinned checker and one opposing checker on top is blocked to the pinned player.
4. The pinned checker is freed when the last checker on top leaves.
5. Doubles give four moves when available, and fewer when blocked.
6. If either die can be played but not both, only the higher is allowed.
7. If using both dice is possible in only one order, moves that prevent it are rejected.
8. Bearing off is refused while any checker is outside home.
9. A pinned checker on a further home point prevents using a higher roll on a nearer one.
10. Pinning the mother wins immediately when the pinner's start is empty.
11. With the pinner's start still occupied, play continues, and both the later-win and draw outcomes work.
12. Mother scoring is correct under both house rules, including ending the match from 0-4 down.
13. Thousands of random full games finish without an illegal state, always with 15 checkers per player on the board or borne off.

## 8. Build order

Stop after each stage, tell me how to try it, and wait for my go-ahead.

1. Rules engine and tests.
2. Playable board for two people on one device.
3. Computer opponent.
4. Online rooms, reconnection and sharing.
5. Arabic and English polish, sounds, how-to-play page, PWA install.
6. Deployment, with simple steps for me to follow.

## 9. Finished when

- Two people on different phones and networks can complete a match from a shared link.
- Refreshing or losing signal mid-turn does not lose the game.
- A full match against the computer works in airplane mode after the first visit.
- All engine tests pass.
- No changes to the rules engine are needed for a future native app.
