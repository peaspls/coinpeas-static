# CoinPeas Static

A small, serverless site showing the top 50 cryptocurrencies by market cap, hosted entirely on Cloudflare.

Built for lightweight network use, where every kilobyte counts: no frameworks, no trackers, no unnecessary requests — just the data, built with efficiency in mind.

The public website is **100% static** — Cloudflare serves every request directly from the edge as a static asset, so normal visitors never invoke Worker code, for free, regardless of traffic volume. The architecture was deliberately chosen to keep it that way, with no servers to run or pay for.

Nearly all of the code, and this README, was written by AI (Claude), directed toward a specific intended outcome and reviewed in detail rather than accepted as-is. Design decisions, tradeoffs, and correctness remain a human responsibility throughout.

## Architecture

```text
                   coinpeas-cron Worker
                  (Cloudflare Cron Trigger)
                             │
              every-3-hours workflow_dispatch
                             │
                             ▼
                  ┌───────────────────────┐
                  │ GitHub Actions        │   ◄── CoinGecko
                  │ deploy workflow       │
                  │ (fetch → build →      │
                  │  deploy, every run)   │
                  └───────────┬───────────┘
                              │
                              ▼
                    Cloudflare Static Assets
                              │
        ┌──────────────┬──────┴───────┬──────────────┐
        ▼              ▼              ▼              ▼
   index.html       coins/*       assets/*        fonts/*
   (coin list    (7-day chart     (JS, CSS,    (self-hosted
     inlined)      per coin)      favicon)        Inter)
        │              │              │              │
        └──────────────┴──────┬───────┴──────────────┘
                              │
                              ▼
                          Visitors
```

`coinpeas` is an assets-only Worker — it just serves static files, with no application code on the read path. A GitHub Actions workflow does all the real work outside Cloudflare: fetching fresh coin data, rebuilding the site, and redeploying it. A separate, tiny `coinpeas-cron` Worker starts that workflow every three hours (see [Cron schedule](#cron-schedule)); it runs only on its schedule and serves no requests. Redeploying on every update, rather than running a live backend, means there's no origin server to operate — Cloudflare's edge network caches and serves the static output worldwide, and the GitHub Actions workflow is the only recurring cost surface.

`data/coins.json` is inlined directly into `index.html` at build time instead of being fetched separately, trimmed by `plugins/inline-coins-data.js` to just the fields the coin list renders. `index.html` is already revalidated on every visit (it's what points visitors at the current asset hashes), so this adds no cacheability cost and saves an extra request.

Opening a coin shows its 7-day price chart. That data isn't inlined, since most visitors never open a coin: `plugins/coin-details.js` writes one small file per coin to `coins/<generated_at in ms>/<position in the list>.json`, and the page fetches it the first time that coin is opened. The folder name is the time the data was fetched, which the page already knows from its inlined data, so the page and the files always come from the same fetch even though a coin's position changes between fetches. After a later deploy, a page that was left open asks for a folder that no longer exists, gets a 404, and asks the visitor to reload instead of showing a chart for the wrong coin.

Both plugins take everything specific to this site as options in `vite.config.js`: the data file, the page and global the list is inlined into, the details folder, which fields each one keeps, how far the list's figures are rounded, and how far the sparkline is thinned out. The field lists, the rounding and the sparkline step must match what `src/app.js` reads and shows; the rounding drops only digits the page never displays.

## Static asset caching

`public/_headers` marks `assets/*`, `fonts/*` and `coins/*` as immutable and cacheable for a year:

```text
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/coins/*
  Cache-Control: public, max-age=31536000, immutable
```

`assets/*` is safe because every file there has a content hash in its filename — a change in content always means a new URL, so a stale cached copy is never served. `coins/*` is safe for the same reason: every fetch of the coin data writes its details into a new folder, so a file's contents never change at a given URL. `fonts/*` isn't hashed, but the font files are static and not expected to change; if they ever do, rename the file (and update the `@font-face`/preload references in `styles.css`/`index.html`) rather than relying on cache invalidation.

`/` and `/index.html` are marked `Cache-Control: no-cache`, so browsers revalidate them on every visit — that's what points visitors at the current asset hashes, and the current coin data, after each deploy.

## Deployment

Requirements: a Cloudflare account with a domain managed by Cloudflare, and a GitHub repository for the scheduled Actions workflow.

### Setup

#### GitHub Actions secrets

The workflow reads a few secrets from the GitHub repository itself, not from any file in this repo. They live under **Settings → Secrets and variables → Actions → Secrets**; add each with **New repository secret**. Secrets are encrypted at rest, and GitHub never shows the value again after you save it.

| Name | Required? | What it's for |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Yes | Lets the workflow run `wrangler deploy`. Create one in the Cloudflare dashboard with `Account → Workers Scripts → Edit` permission. |
| `CLOUDFLARE_ACCOUNT_ID` | Yes | Your Cloudflare account ID. Not actually sensitive, but kept as a secret next to the API token. The workflow passes both to Wrangler as environment variables. |
| `COINGECKO_API_KEY` | No | Raises CoinGecko's rate limit. The public API works fine without one — only add this if you start hitting limits. Sent as the `x-cg-demo-api-key` header; the frontend never sees it. |

Once the two required secrets are set, the next scheduled run (or a manual one via **Actions → Deploy → Run workflow**) will deploy.

### Update flow

On each run, `.github/workflows/deploy.yml`:

1. Checks out the repo.
2. `npm run fetch-coins` — fetches the top 50 coins from CoinGecko (with a timeout and retries) and overwrites `data/coins.json` with the coins just as CoinGecko returns them. This runs *before* the build, since Vite reads `data/coins.json` at build time to inline it into `index.html`.
3. `npm ci` + `npm run build` (Vite) — rebuilds `dist/` from scratch on every run, since the coin data (and therefore the build output) changes on almost every run.
4. `wrangler deploy` uploads `dist/` as a new `coinpeas` version.

You can also run this same sequence manually at any time with `npm run deploy`, e.g. to push a code change immediately without waiting for the next scheduled run.

### Cron schedule

The workflow has no GitHub `schedule:` trigger, since those can start late or skip runs under load. Instead, the `coinpeas-cron` Worker in `cron/` uses a Cloudflare Cron Trigger to call GitHub's `workflow_dispatch` API:

```jsonc
"triggers": {
  "crons": ["10 */3 * * *"]
}
```

That's ten past every third hour (00:10, 03:10, 06:10, …), in UTC. It's deliberately off the top of the hour, when cron schedulers are busiest. Each run's deploy message in Cloudflare reads "Cloudflare coinpeas-cron → GitHub Actions #<run>", so you can tell these runs apart from manual ones.

One-time setup:

1. On GitHub, create a **fine-grained personal access token** (**Settings → Developer settings → Personal access tokens → Fine-grained tokens**) with access to only this repository and only the **Actions: Read and write** permission. If it leaks, the worst anyone can do with it is start this workflow.
2. Store it as a Worker secret (Wrangler prompts for the value):
   ```bash
   npx wrangler secret put GITHUB_TOKEN --config cron/wrangler.jsonc
   ```
3. Deploy the Worker:
   ```bash
   npm run deploy-cron
   ```

It only needs redeploying if `cron/` changes, not on every site deploy. Runs and failures show in the Cloudflare dashboard under the `coinpeas-cron` Worker's logs. When the token expires, the scheduled runs stop until you repeat steps 1–2.

#### Free plan limits

Both Workers fit comfortably in Cloudflare's free Workers plan ([limits](https://developers.cloudflare.com/workers/platform/limits/), [pricing](https://developers.cloudflare.com/workers/platform/pricing/)):

| Free plan limit | What this project uses |
|---|---|
| Static asset requests: free and unlimited | Every visitor request to the site. The `coinpeas` Worker only serves assets, so visitors never run Worker code. |
| 100,000 Worker requests/day | 8 cron runs/day from `coinpeas-cron`, even if every run counts. |
| 10 ms CPU time per invocation (cron runs included) | Well under 1 ms: one `fetch` call. Waiting for GitHub's response doesn't count as CPU time. |
| 5 Cron Triggers per account | 1 |
| 100 Workers per account | 2 (`coinpeas` and `coinpeas-cron`) |

So the cron could run every minute (1,440 runs a day) and stay far under the request limit. The real limits on how often it can run are GitHub Actions and CoinGecko's API quota (below).

The interval comfortably stays within CoinGecko's free "Demo" plan limits: 100 requests/minute and 10,000 call credits/month. At one request per run, only a very short interval (a handful of minutes) would meaningfully risk the monthly cap — there's plenty of headroom for manual `workflow_dispatch` runs or a shorter interval later if needed.

On a public repository, GitHub Actions minutes are unlimited and free. On a private repository, factor in the ~2,000 free minutes/month and widen the interval if needed.

## Local development

Requirements: Node.js and npm.

```bash
npm install
```

Run the Vite development server:

```bash
npm run dev
```

`data/coins.json` isn't in the repo (`data/` is git-ignored). The first `npm run dev` or `npm run build` fetches it from CoinGecko once; after that both use the saved file and never fetch, so they stay fast and work regardless of CoinGecko's availability or rate limits. To get fresh coins, delete the file or run:

```bash
npm run fetch-coins
```
