// Measures myersDiff against lcsDiff and writes engine/bench/results.csv.
// Run it from the repo root with `npm run bench`.

import type { DiffFn } from "../src/index.ts";

import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

import { editCount, lcsDiff, myersDiff } from "../src/index.ts";

import { makePair } from "./generate.ts";

const RUNS = 5;
const SEED = 251;

type Algorithm = "myers" | "lcs";

interface Point {
  sweep: 1 | 2;
  algorithm: Algorithm;
  n: number;
  edits: number;
}

const diffs: Record<Algorithm, DiffFn> = { myers: myersDiff, lcs: lcsDiff };

function points(): Point[] {
  const list: Point[] = [];

  // Sweep 1: the file grows, the number of edits stays at 10.
  for (const n of [100, 200, 500, 1_000, 2_000, 5_000]) {
    list.push({ sweep: 1, algorithm: "myers", n, edits: 10 });
    list.push({ sweep: 1, algorithm: "lcs", n, edits: 10 });
  }
  // Past 5,000 lines the LCS table is above its limit, so Myers runs alone.
  for (const n of [10_000, 20_000, 50_000, 100_000, 200_000]) {
    list.push({ sweep: 1, algorithm: "myers", n, edits: 10 });
  }

  // Sweep 2: the file stays at 2,000 lines, the number of edits grows.
  for (const edits of [1, 10, 50, 100, 500, 1_000, 2_000]) {
    list.push({ sweep: 2, algorithm: "myers", n: 2_000, edits });
    list.push({ sweep: 2, algorithm: "lcs", n: 2_000, edits });
  }

  return list;
}

function median(values: number[]): number {
  const sorted = values.slice().sort((x, y) => x - y);

  return sorted[Math.floor(sorted.length / 2)];
}

function measure(point: Point): string {
  const { a, b } = makePair(point.n, point.edits, SEED + point.edits);
  const diff = diffs[point.algorithm];

  // One warm-up run, so the JIT has compiled the function before timing.
  diff(a, b);

  const times: number[] = [];

  for (let r = 0; r < RUNS; r++) {
    const start = performance.now();

    diff(a, b);
    times.push(performance.now() - start);
  }

  // D, the edit count, is the same for both algorithms: both find a shortest script.
  const d = editCount(myersDiff(a, b));
  const stored =
    point.algorithm === "lcs"
      ? (a.length + 1) * (b.length + 1)
      : (d + 1) * (d + 1);

  return [
    point.sweep,
    point.algorithm,
    a.length,
    b.length,
    point.edits,
    d,
    median(times).toFixed(3),
    stored,
  ].join(",");
}

const header = "sweep,algorithm,n,m,edits,d,median_ms,stored_values";
const rows = [header];

for (const point of points()) {
  const row = measure(point);

  rows.push(row);
  process.stdout.write(`${row}\n`);
}

const out = fileURLToPath(new URL("./results.csv", import.meta.url));

writeFileSync(out, `${rows.join("\n")}\n`);
process.stdout.write(`Wrote ${rows.length - 1} rows to ${out}\n`);
