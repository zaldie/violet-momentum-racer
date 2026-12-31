# Violet Momentum

## What it does
A trend-and-momentum racer for BTC, ETH and SOL perps. It only trades when several independent signals agree, sizes every position from volatility so each trade risks a similar share of capital, and stands aside in ranging markets unless the edge is strong.

## Method
1. Regime first: classify the last 30 candles as trending, ranging or volatile using path efficiency and average absolute return.
2. Score the direction: EMA8 vs EMA21, 12-bar momentum, RSI zone, and funding crowding each vote. Overbought/oversold extremes vote against the crowd.
3. Trade only at |score| >= 1.5; in a ranging regime require |score| >= 2.
4. Size from ATR: stop at 1.8x ATR (clamped 1.2%-5%), take-profit at 2.2x the stop distance, size scaled so a stop-out costs about 2% of capital, halved in high volatility, capped at 1.5x.

## Data
Arena snapshots (candles, funding, open interest) on real Hyperliquid prices. Practice/backtest pulls public Hyperliquid candle data, no key needed.

## What I changed from the starter
Rewrote signal.ts (multi-vote scoring instead of one moving-average cross), regime.ts (real classification instead of "unknown"), and risk.ts (ATR-based stops and volatility sizing instead of fixed size/stop). Wrote this sheet.

## Limits
No order-book or liquidation data yet; funding is a single snapshot value, not a time series. Next: volatility-regime position scaling per asset and a drawdown brake after consecutive losses.
