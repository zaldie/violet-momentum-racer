/*
 * TELEMETRY · every decision with its inputs, so you can learn from each race.
 * TODO(elyra): record the result of each decision when the next round arrives, and write a review of what loses most often.
 */
import { appendFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

export async function record(snap: Snapshot, d: Decision) {
  const last = snap.candles[snap.candles.length - 1]?.c ?? null;
  await appendFile("journal.jsonl", JSON.stringify({ at: new Date().toISOString(), asset: snap.asset, price: last, ...d }) + "\n");
}
