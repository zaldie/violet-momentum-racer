import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";
export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

// Simple EMA implementation
const ema = (xs: number[], n: number) => {
  const k = 2 / (n + 1);
  let e = xs[0];
  for (const x of xs) e = x * k + e * (1 - k);
  return e;
};

// RSI calculation (14‑period default)
function rsi(closes: number[], n = 14) {
  let g = 0,
    l = 0;
  for (let i = closes.length - n; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) g += d;
    else l -= d;
  }
  if (l === 0) return 100;
  const rs = g / l;
  return 100 - 100 / (1 + rs);
}

// Track consecutive losing signals. The host can call recordResult(true) when a trade wins
// and recordResult(false) when it loses. This module does not reset automatically.
let lossStreak = 0;
export function recordResult(won: boolean) {
  lossStreak = won ? 0 : lossStreak + 1;
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const closes = snap.candles.map((c) => c.c);
  const last = closes[closes.length - 1];

  // EMA8 vs EMA21
  const fast = ema(closes.slice(-30), 8);
  const slow = ema(closes.slice(-50), 21);

  // 12‑bar momentum (percentage)
  const mom = (last / closes[closes.length - 13] - 1) * 100;

  // RSI
  const r = rsi(closes);

  // Funding rate (may be undefined)
  const funding = snap.funding ?? 0;

  let score = 0;
  const why: string[] = [];

  // EMA vote
  if (fast > slow) {
    score += 1;
    why.push("EMA8>EMA21");
  } else {
    score -= 1;
    why.push("EMA8<EMA21");
  }

  // Momentum vote
  if (mom > 0.8) {
    score += 1;
    why.push(`momentum 12‑bar +${mom.toFixed(1)}%`);
  } else if (mom < -0.8) {
    score -= 1;
    why.push(`momentum 12‑bar ${mom.toFixed(1)}%`);
  }

  // RSI zone vote
  if (r > 55 && r < 72) {
    score += 0.5;
    why.push(`RSI ${r.toFixed(0)} bullish`);
  } else if (r < 45 && r > 28) {
    score -= 0.5;
    why.push(`RSI ${r.toFixed(0)} bearish`);
  }

  // RSI extremes vote against the crowd
  if (r >= 78) {
    score -= 1;
    why.push(`RSI ${r.toFixed(0)} overbought, fade`);
  } else if (r <= 22) {
    score += 1;
    why.push(`RSI ${r.toFixed(0)} oversold, bounce`);
  }

  // Funding vote – normal weight
  if (funding > 0.0005) {
    score -= 0.5;
    why.push("funding crowded long");
  } else if (funding < -0.0005) {
    score += 0.5;
    why.push("funding crowded short");
  }

  // Stronger extreme‑funding vote (double the weight of the normal vote)
  if (funding > 0.001) {
    score -= 1; // extra penalty for strong long crowd
    why.push("extreme funding long (double weight)");
  } else if (funding < -0.001) {
    score += 1; // extra bonus for strong short crowd
    why.push("extreme funding short (double weight)");
  }

  // Drawdown brake: each consecutive loss reduces the raw score
  if (lossStreak > 0) {
    const penalty = lossStreak * 0.2; // 0.2 per loss, can be tuned
    score -= penalty;
    why.push(`drawdown brake -${penalty.toFixed(1)}`);
  }

  // Regime‑specific filter
  if (regime === "ranging" && Math.abs(score) < 2)
    return {
      bias: "flat",
      strength: 0,
      reason: "Ranging market, edge too weak: " + why.join(", ")
    };

  // Decision thresholds
  if (score >= 1.5)
    return { bias: "long", strength: Math.min(1, score / 3), reason: why.join(", ") };
  if (score <= -1.5)
    return { bias: "short", strength: Math.min(1, -score / 3), reason: why.join(", ") };

  return { bias: "flat", strength: 0, reason: "Signals disagree: " + why.join(", ") };
}
