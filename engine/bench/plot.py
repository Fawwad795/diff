"""Draws the benchmark figures from engine/bench/results.csv.

Run from the repo root:  python engine/bench/plot.py
Writes runtime-vs-n, runtime-vs-d and stored-values to docs/figures/,
each as .svg and as .png at 200 dpi.
"""

import csv
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CSV = ROOT / "engine" / "bench" / "results.csv"
OUT = ROOT / "docs" / "figures"

STYLE = {
    "myers": {"label": "Myers O((N+M)D)", "color": "#2f7d4f", "marker": "o"},
    "lcs": {"label": "LCS baseline O(NM)", "color": "#c2453d", "marker": "s"},
}

plt.rcParams.update(
    {
        "font.size": 14,
        "axes.titlesize": 16,
        "axes.labelsize": 15,
        "legend.fontsize": 14,
        "xtick.labelsize": 14,
        "ytick.labelsize": 14,
        "svg.fonttype": "none",
    }
)


def read_rows():
    with CSV.open(newline="") as f:
        return list(csv.DictReader(f))


def series(rows, sweep, algorithm, x, y):
    points = [
        (float(r[x]), float(r[y]))
        for r in rows
        if r["sweep"] == str(sweep) and r["algorithm"] == algorithm
    ]
    points.sort()

    return [p[0] for p in points], [p[1] for p in points]


def figure(rows, name, sweep, x, y, xlabel, ylabel, title, logx, logy):
    fig, ax = plt.subplots(figsize=(8, 5.5))

    for algorithm in ("myers", "lcs"):
        xs, ys = series(rows, sweep, algorithm, x, y)
        ax.plot(xs, ys, linewidth=2.2, markersize=7, **STYLE[algorithm])

    if logx:
        ax.set_xscale("log")
    if logy:
        ax.set_yscale("log")
    ax.set_xlabel(xlabel)
    ax.set_ylabel(ylabel)
    ax.set_title(title)
    ax.grid(True, which="major", alpha=0.35)
    ax.legend(loc="best", frameon=False)
    fig.tight_layout()

    for ext, extra in (("svg", {}), ("png", {"dpi": 200})):
        fig.savefig(OUT / f"{name}.{ext}", **extra)
    plt.close(fig)
    print(f"Wrote {name}.svg and {name}.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rows = read_rows()

    figure(
        rows,
        "runtime-vs-n",
        sweep=1,
        x="n",
        y="median_ms",
        xlabel="File length n (lines)",
        ylabel="Median time (ms)",
        title="Runtime as files grow (10 edits)",
        logx=True,
        logy=True,
    )
    figure(
        rows,
        "runtime-vs-d",
        sweep=2,
        x="d",
        y="median_ms",
        xlabel="Edit distance D (lines inserted or deleted)",
        ylabel="Median time (ms)",
        title="Runtime as edits grow (n = 2,000 lines)",
        logx=False,
        logy=False,
    )
    figure(
        rows,
        "stored-values",
        sweep=1,
        x="n",
        y="stored_values",
        xlabel="File length n (lines)",
        ylabel="Stored values (count)",
        title="Values kept in memory (10 edits)",
        logx=True,
        logy=True,
    )


if __name__ == "__main__":
    main()
