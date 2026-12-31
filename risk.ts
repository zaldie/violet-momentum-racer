import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Compute position size, stop and take levels.
 * Adds a volatility circuit breaker: if the recent ATR is very high
 * (above the breakerThreshold) the function returns size 0, signalling
 * the arena to stay flat. This protects capital in extreme volatility.
 */
export function sizeAndStops(
  snap: Snapshot,
  sig: Signal
): { size: number; stop: number; take: number } {
  const cs = snap.candles;
  const last = cs[cs.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // True range over the last 15 candles (same as original implementation)
  const trs = cs.slice(-15).map((c, i, a) =>
    i === 0
      ? c.h - c.l
      : Math.max(
          c.h - c.l,
          Math.abs(c.h - a[i - 1].c),
          Math.abs(c.l - a[i - 1].c)
        )
  );
  const atr = trs.reduce((a, b) => a + b, 0) / trs.length;
  const atrPct = atr / last;

  // ----- volatility circuit breaker -----
  // If ATR percent exceeds this threshold we consider the market too volatile.
  // The threshold can be tuned via an environment variable; default 0.04 (4%).
  const breakerThreshold = Number(process.env.VOLATILITY_BREAKER ?? "0.04");
  if (atrPct > breakerThreshold) {
    // Return a flat signal: size 0, stop and take equal to current price.
    return { size: 0, stop: last, take: last, }; // arena should interpret size 0 as no trade.
  }

  // Original risk logic (with minor refactor for clarity)
  const stopDist = Math.max(0.012, Math.min(0.05, 1.8 * atrPct));
  const riskBudget = 0.02; // 2% of capital per trade
  let size = Math.min(
    1.5,
    Math.max(0.15, (riskBudget / stopDist) * sig.strength)
  );
  // Reduce size in high volatility (ATR > 2%)
  if (atrPct > 0.02) size *= 0.5;

  return {
    size: Number(size.toFixed(3)),
    stop: last * (1 - stopDist * dir),
    take: last * (1 + stopDist * 2.2 * dir),
  };
}
