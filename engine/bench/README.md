# Benchmarks

Measures Myers' O((N+M)D) diff against the O(NM) LCS baseline and draws the figures used in the report and the slides.

Run both commands from the repo root:

```
npm run bench                 # writes engine/bench/results.csv (about 3 seconds)
python engine/bench/plot.py   # writes 6 figures to docs/figures/ (needs: pip install matplotlib)
```

## What is measured

- **Sweep 1:** 10 random one-line edits, n = 100, 200, 500, 1,000, 2,000 and 5,000 lines for both algorithms, then 10,000 to 200,000 lines for Myers alone. Above 5,000 lines the LCS table passes its limit of 25 million line pairs.
- **Sweep 2:** n = 2,000 lines, with 1, 10, 50, 100, 500, 1,000 and 2,000 edits, for both algorithms.

Each point gets one warm-up run, then the median of 5 timed runs. The file pairs come from `makePair` in `generate.ts`, which is seeded, so the `n`, `m` and `d` columns are the same on every run. Times vary a little from machine to machine.

## CSV columns

| Column | Meaning |
|---|---|
| `sweep` | 1 or 2 |
| `algorithm` | `myers` or `lcs` |
| `n`, `m` | lines in the old and the new file |
| `edits` | edits asked of the generator |
| `d` | lines inserted or deleted in a shortest edit script (a replacement counts twice) |
| `median_ms` | median of 5 runs, in milliseconds |
| `stored_values` | `(N+1)*(M+1)` for LCS, `(d+1)*(d+1)` for Myers |

## Figures

- `runtime-vs-n`: sweep 1, log-log.
- `runtime-vs-d`: sweep 2, linear axes.
- `stored-values`: sweep 1, log-log.
