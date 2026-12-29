# Mahbouseh (محبوسة)

**Play: https://alaarafie-sketch.github.io/mahbouseh/**

The full specification is in [SPEC.md](SPEC.md). Done so far: the rules engine (stage 1), a
playable board for two people on one device (stage 2) and the computer opponent (stage 3).

Every push to `main` runs the tests and, if they pass, publishes the site to GitHub Pages.

## Work on it

You need [Node.js](https://nodejs.org) 22 or newer. In this folder:

```
npm install        once
npm run dev        opens the site on this computer while you edit it
npm test           all tests, about 35 seconds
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

## Layout

```
apps/web/src
  components/            screens, board, checkers, dice
  i18n/strings.ts        all wording, Arabic and English
  i18n/roll-names.ts     traditional roll names, to be checked
  lib/                   board layout, where a checker can go, saving
  platform/              dice, storage and the background worker, kept separate for a future native app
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
