# BotArena · Sealed-bid delivery duels

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Ruo-ai/botarena-duel-arena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Ruo-ai/botarena-duel-arena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Open **game/index.html** in a browser. No installation or server is needed. Pick two autonomous couriers and watch how much profit each can squeeze out of 24 units of cargo space.

## Rules

A string seed generates 30 delivery orders. Each needs 1–5 units and sets a price ceiling of 8–28 points. Both bots see the order and their own remaining capacity before submitting one hidden integer bid or passing.

A valid bid exceeds the cost of 3 points per unit, stays at or below the ceiling and fits the remaining capacity. The lowest valid bid wins. Seat A wins ties. With no valid bids, the order goes unclaimed. Only the winner spends capacity and earns its own bid minus cost.

The second leg repeats the same orders with seats swapped and both capacities reset to 24. The higher combined profit wins. Equal totals draw.

## Five screens

- **Arena** shows the result of each simultaneous reveal. Press Space to play or pause and use the left and right arrows to step. Each dot tracks a winning seat, cyan for A and amber for B. Gray means unclaimed.
- **Replay** rebuilds a duel from the seed and starting seats. Scrub through 60 decisions and check the arithmetic. The short hash identifies the full log for comparison.
- **Leaderboard** runs every pair of six reference bots across seven seeds. A win pays three league points and a draw pays one.
- **Compare** runs two strategies against the same three rivals. Inspect changes in winner or profit for each leg and order.
- **Developer** lets you tune a Custom bot for this session, download or copy a log and import a saved duel. Import checks the checksum and resolves recorded bids again. Keep the exported log to replay a custom strategy after reloading.

For fixed views, append `?shot=arena`, `?shot=replay`, `?shot=leaderboard` or `?shot=compare` to the page address. Try Arena and Replay in sequence to see a one-point undercut followed by a tie.

## Add a strategy

In `game/src/reference-bots.js`, define a deterministic function before the registry. The helper adds your chosen margin to cost, caps the result and passes when no valid offer fits.

```js
function courier(state) {
  if (state.ordersLeft > 8 && state.order.size > 3) return null;
  return botInterfaceBidOrPass(state, 5);
}
```

Add `Courier:courier` inside the `botRegistry` object alongside the Taktik versions and reload. The selector uses the registry key as the bot name. Add league participants to `referenceBots` instead.

The function receives `order` with one-based `index`, `size` and `ceiling`, plus `cost`, `capacityLeft`, `ordersLeft` after this order, current leg profit `myScore`, `seat`, `seed` and the current leg’s revealed `history`. Treat the state as read-only. Return an integer or `null`. For repeatable variation, use `seededStream(state.seed + "#" + state.order.index)()`.

## Package

Run `MAKEFUN_OUTPUT_DIR=/tmp/botarena-out node main.ts` with a Node release that supports TypeScript stripping. The default destination is `/output`. The kit requires an image to build the dossier. With an empty screenshots directory the copy succeeds and the packager prints a warning. Supply three or four competition renders, cover first in filename order, before the final build.
