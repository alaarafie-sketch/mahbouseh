# Mahbouseh (محبوسة)

The full specification is in [SPEC.md](SPEC.md). Stage 1 (rules engine and tests) is done.

## Try it

You need [Node.js](https://nodejs.org) 22 or newer. In this folder:

```
npm install        once
npm test           all engine tests, about 35 seconds
npm run demo       prints a full random game as text
npm run demo 42    the same game every time, for seed 42
```

## Rule decisions

Answers given on points the spec left open. These add to SPEC.md section 2.

1. A move that ends the game is always legal, even if another play would use more dice or a higher die.
2. After pinning the opponent's mother, a player wins the moment their last checker leaves their
   start. Where it lands does not matter.
3. Resigning while your mother is pinned costs the same as losing by the mother.
4. Winning by the mother is worth a mars (2 points) or the whole match, chosen in the match settings.
   Nothing is added on top, and an immediate win and a later one score the same.
5. With "win immediately" on, the first mother pinned wins, so draws cannot happen.
6. After a draw, whoever started the drawn game starts again.
7. A rematch is a new match, so the players roll again to see who starts.
8. A pinned checker inside your own home counts as being home when bearing off the others.

## Layout

```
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
