/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * TODO(elyra): add fees, walk-forward testing (tune on old data, report on new data) and the worst drawdown.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

const asset = process.argv[2] ?? "BTC";
const all = await candles(asset, "4h", 180);
let equity = 1, wins = 0, trades = 0;
for (let i = 60; i < all.length - 1; i++) {
  const d = await decide({ asset, interval: "4h", candles: all.slice(i - 60, i + 1) });
  if (d.action === "flat") continue;
  const move = (all[i + 1].c - all[i].c) / all[i].c * (d.action === "long" ? 1 : -1) * d.size;
  equity *= 1 + move; trades++; if (move > 0) wins++;
}
console.log(`${asset} · ${trades} trades · win rate ${trades ? Math.round(wins / trades * 100) : 0}% · return ${((equity - 1) * 100).toFixed(1)}%`);
