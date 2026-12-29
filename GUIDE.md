# Looking after Mahbouseh

For the owner. No programming needed. Menu names on GitHub and Cloudflare change now and then, so
look for the nearest match.

## The two addresses

| Address | Where it lives | Use it for |
|---|---|---|
| https://alaarafie-sketch.github.io/mahbouseh/ | GitHub | **Share this one with friends** |
| https://mahbouseh.alaa-rafie.workers.dev/ | Cloudflare | The same game, as a spare |

Online matches from both run on Cloudflare. Names and open matches are saved on each phone
separately for each address, so it is best if everyone keeps to one.

## Play with a friend

1. Open the game, choose **صديق عبر الإنترنت** (A friend, online), write your name, pick your
   colour and create a room. Your friend gets the other colour.
2. Press **Share** and send the link on WhatsApp. Your friend opens it, writes a name and plays.
3. To put the game on the home screen: on Android press **تثبيت** (Install) on the first screen, on
   iPhone use the Share menu, then **Add to Home Screen**.

On iPhone, links open in the browser and not in the installed game. To join from the installed
game, type the room code.

## Change a word or a roll name

1. Open the file on GitHub while signed in:
   - roll names: [roll-names.ts](https://github.com/alaarafie-sketch/mahbouseh/edit/main/apps/web/src/i18n/roll-names.ts)
   - buttons and messages: [strings.ts](https://github.com/alaarafie-sketch/mahbouseh/edit/main/apps/web/src/i18n/strings.ts)
   - the how-to-play page: [help.ts](https://github.com/alaarafie-sketch/mahbouseh/edit/main/apps/web/src/i18n/help.ts)
2. Change only the words between the quote marks `'like this'`.
3. Press **Commit changes**, twice.
4. Wait about three minutes, then close the game completely and open it again.

In the first minute after a change goes live, Cloudflare may still answer some phones with the old
version. If the game looks wrong or a room will not open just then, refresh the page.

Every change is tested first. If something is wrong, for example a missing quote mark, nothing is
published and the game carries on as before.

## See whether a change went live

Open the [Actions page](https://github.com/alaarafie-sketch/mahbouseh/actions). A green tick on the
top line means it is live on the GitHub address. A red cross means it was stopped. Cloudflare has
its own tick, shown next to the change on the
[list of changes](https://github.com/alaarafie-sketch/mahbouseh/commits/main).

## Go back to an earlier version

The simplest way is to ask Claude to "undo the last change to Mahbouseh". To do it yourself at once:

- **GitHub:** on the [Actions page](https://github.com/alaarafie-sketch/mahbouseh/actions), open the
  last good run and press **Re-run all jobs**. This works for runs up to 30 days old.
- **Cloudflare:** open **Workers & Pages**, then **mahbouseh**, then **Deployments**. Press the three
  dots beside the last good version and choose **Rollback**.

Do both, so that the two match. This lasts only until the next change is published, so the mistake
itself still has to be corrected.

## Cost

Everything runs on free plans. On Cloudflare's free plan nothing is charged for going over a limit:
online play stops until the count starts again at 00:00 UTC. The limits allow roughly 250 online games
a day. Playing the computer has no limit, because it runs on the phone.

To see the usage, open **Workers & Pages** and then **mahbouseh** on Cloudflare, and look at **Metrics**.
The game never needs a paid plan, "Zero Trust" or a payment card.

## What is stored

- **On Cloudflare:** the two names players typed and their match. It is deleted 24 hours after the
  last move. Cloudflare also keeps technical logs of requests, as any web host does.
- **On each phone:** the language and settings, the match against the computer, and a private key
  that gives the player their seat back. Clearing the browser's data loses these.
- There are no accounts, no ads and no tracking. The code on GitHub is public. Matches are not.

## If something goes wrong

| What you see | What to do |
|---|---|
| "Cannot reach the server" | Check the internet. If others see it too, look at **Metrics** on Cloudflare: the free limit may be used up until 00:00 UTC. |
| "This room is not open" | Rooms are deleted after 24 hours without play. Make a new one. |
| "This room is full" for someone who was playing | They opened the link in another browser or on another phone. Use the one they started with. |
| An old version still shows | Close every tab of the game, or the installed game, and open it again. |
| No sound | Check **Sound** in the game's menu, the phone's volume, and the silent switch on iPhone. |

## Please do not

- Rename the project on GitHub or on Cloudflare. Shared links, installed icons and online play
  depend on both names.
- Delete the **mahbouseh** worker on Cloudflare. That deletes every match being played.

## Set everything up again from nothing

Only if an account is lost. Start from a copy of this project on GitHub.

1. **Cloudflare:** sign up at https://dash.cloudflare.com. Open **Workers & Pages**, press **Create
   application**, choose **GitHub** and pick the project. Keep the name `mahbouseh`, with build command
   `npm run build` and deploy command `npx wrangler deploy`, then press **Save and Deploy**.
2. Copy the new address, which ends in `workers.dev`. The game can already be played there.
3. **GitHub:** in the project, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
4. Open `.github/workflows/publish.yml`, replace the address after `VITE_SERVER:` with the one you
   copied, and press **Commit changes**.
