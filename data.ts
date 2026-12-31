/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles come from Hyperliquid's public API (no key needed).
 * TODO(elyra): add funding and open interest, and any data that gives your racer an edge.
 */
import type { Candle, Snapshot } from "./racer.js";

export async function candles(asset: string, interval = "4h", days = 120): Promise<Candle[]> {
  const endTime = Date.now(), startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "candleSnapshot", req: { coin: asset, interval, startTime, endTime } }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  return rows.map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  return { asset, interval, candles: (await candles(asset, interval, 20)).slice(-60) };
}
