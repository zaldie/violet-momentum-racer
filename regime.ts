import type { Snapshot } from "./racer.js";
export type Regime = "trending" | "ranging" | "volatile" | "unknown";
export function regimeOf(snap:Snapshot):Regime{
  const cs=snap.candles.slice(-30);if(cs.length<20)return"unknown";
  const closes=cs.map(c=>c.c);
  const rets=closes.slice(1).map((c,i)=>Math.abs(c/closes[i]-1));
  const vol=rets.reduce((a,b)=>a+b,0)/rets.length;
  const drift=Math.abs(closes[closes.length-1]/closes[0]-1);
  const path=rets.reduce((a,b)=>a+b,0);
  const efficiency=path>0?drift/path:0;
  if(vol>0.02)return"volatile";
  if(efficiency>0.35)return"trending";
  return"ranging";
}
