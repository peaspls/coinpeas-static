import { defineConfig } from "vite";
import { coinDetails } from "./plugins/coin-details.js";
import { inlineCoinsData } from "./plugins/inline-coins-data.js";
import { subsetFontFile } from "./plugins/subset-font.js";

// The coins as CoinGecko returns them, saved by scripts/fetch-coins.mjs.
const COINS_DATA = "data/coins.json";

export default defineConfig({
  plugins: [
    // The font src/styles.css and index.html load, as
    // @subset-font/inter.woff2: Inter with only what the page uses.
    subsetFontFile({
      source: "src/fonts/inter-variable-latin.woff2",
      name: "inter.woff2",
      // Letters and digits, the punctuation the page and coin names use, and
      // a few more that coin names are likely to.
      text:
        " ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789" +
        "#$%'()+,.:_-/&!?·—−…",
      // From body text to the h1's default bold.
      axes: { wght: { min: 400, max: 700 } },
      // Kerning, and the tabular figures that line up the table's columns.
      features: ["kern", "tnum"],
    }),
    // The coin list src/app.js renders, read from window.__COINS__. CoinGecko's
    // coins carry ~30 fields (ath, atl, supply figures, a 7-day sparkline, ...);
    // only these are sent.
    inlineCoinsData({
      data: COINS_DATA,
      page: "index.html",
      global: "__COINS__",
      fields: [
        "market_cap_rank",
        "name",
        "symbol",
        "current_price",
        "price_change_percentage_1h_in_currency",
        "price_change_percentage_24h",
        "price_change_percentage_7d_in_currency",
        "price_change_percentage_30d_in_currency",
        "market_cap",
        "total_volume",
      ],
      // The changes are shown with two decimals (formatChange in src/app.js).
      round: {
        price_change_percentage_1h_in_currency: 2,
        price_change_percentage_24h: 2,
        price_change_percentage_7d_in_currency: 2,
        price_change_percentage_30d_in_currency: 2,
      },
      // Market cap and volume are shown like $1.39B (formatCompactUSD in
      // src/app.js).
      compact: { market_cap: 2, total_volume: 2 },
    }),
    // The details src/app.js fetches from /coins/ when a coin is opened, in
    // the order of the destructuring in its renderDetails. CoinGecko's
    // sparkline has one price per hour; every fourth one (SPARKLINE_STEP_MS
    // in src/app.js) at 4 significant digits is plenty for a small chart.
    coinDetails({
      data: COINS_DATA,
      dir: "coins",
      fields: ["price_change_percentage_7d_in_currency"],
      sparklineStep: 4,
      sparklinePrecision: 4,
    }),
  ],
  build: {
    // Every supported browser handles module preloading natively; without
    // the polyfill the page loads exactly one script.
    modulePreload: { polyfill: false },
  },
});
