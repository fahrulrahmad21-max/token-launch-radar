# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/fahrulrahmad21-max/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/fahrulrahmad21-max/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

PeerMark Radar: a token launch radar that prices protocols with no token yet off the market itself. Each category is priced at the median market-cap/TVL multiple of its own launched protocols in the snapshot, shrunk toward the global median when the category is thin, then adjusted for 7-day TVL growth, age and chain reach. Every row carries a confidence grade that counts the peers behind its price, a full price breakdown, and a six-step farm plan; the dashboard also publishes the peer table every price comes from and keeps live tokens in their own view.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Reads the snapshot, writes board.json, data.js, the dashboard and screenshots to the output directory, and finishes with dossier.json. Node 22.18+, standard library only.
