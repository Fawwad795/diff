# Diff

**See what changed between two versions of a PDF, Word or text file, shown in the document's own layout.**

Drop the old and the new version of a file on the page. Diff shows the new document as it looks: added lines, paragraphs and table rows are shaded soft green with `+` in the left gutter, and removed ones are put back in soft red with `-` at the position they used to have. In text files the words that changed inside a changed line are marked darker still, and `j` and `k` jump from one change to the next. Word files keep their formatting, tables and images, and PDF pages stay as they were designed. Everything runs in your browser, so your files never leave your computer. Diff is our CS-251 (Design and Analysis of Algorithms) course project, and it is built on Myers' O(ND) difference algorithm, which we wrote ourselves.

**Live app:** https://fawwad795.github.io/diff/

**Demo video:** [docs/demo.mp4](docs/demo.mp4) (45 seconds, the exam date sheet sample) · **Slides:** [docs/slides/diff.pdf](docs/slides/diff.pdf) · **Report:** [docs/report/report.pdf](docs/report/report.pdf)

| Text | Word |
|---|---|
| ![Text view](docs/screenshots/text.png) | ![Word view](docs/screenshots/word.png) |
| **PDF** | **Explain** |
| ![PDF view](docs/screenshots/pdf.png) | ![Explain tab](docs/screenshots/explain.png) |

## Run it

You need Node.js 24 and npm.

```
npm ci          # install both workspaces (engine and frontend)
npm run dev     # start the app at http://localhost:5173/diff/
npm test        # run the engine and frontend tests
npm run bench   # time Myers against the LCS baseline and write a CSV
```

`npm run build` writes the static site to `frontend/dist/`. Every push to `main` deploys it to GitHub Pages.

## How it works

1. An **adapter** reads each file and splits it into units: lines for text, paragraphs and table rows for Word, and lines with their page position for PDF.
2. Each unit gets a **key**, its text with the spacing cleaned up, plus an **anchor** that says where it is drawn.
3. The **engine** compares the two lists of keys with Myers' greedy O((N+M)D) algorithm and returns equal, delete and insert steps.
4. A **view** draws the new document and shades each changed unit through its anchor; in text, a second word-level Myers pass marks the changed words. Removed Word rows are copied back into their table, and removed PDF lines are cut from the old page image and stitched into the new one.
5. The **Explain** tab steps through the edit grid so you can watch the algorithm find the shortest edit script.

The full design, the complexity proof and the benchmark results are in the [report](docs/report/report.pdf). The slides are in [docs/slides/diff.pdf](docs/slides/diff.pdf) and the demo script is in [docs/demo-script.md](docs/demo-script.md).

## Team

| Who | What they built |
|---|---|
| Syed Fawwad Ahmed | Shared types, Myers and LCS engine with tests, text view, Explain tab, slides and demo video |
| Md. Shaheer Saleh | App scaffold, upload panel, change navigation, GitHub Pages deployment, visual design, Word view, report (motivation and design), README |
| Md. Jahanzeb Babar | PDF adapter and views, sample files, benchmarks and plots, report (algorithm, analysis and results) |

## Credits

- E. W. Myers, "An O(ND) Difference Algorithm and Its Variations", *Algorithmica* 1(2), 1986.
- [pdf.js](https://mozilla.github.io/pdf.js/) by Mozilla, for drawing PDF pages and reading their text.
- [docx-preview](https://github.com/VolodymyrBaydalka/docxjs), for drawing Word files in the browser.
- [HeroUI](https://heroui.com/), for the interface components.

## License

See [LICENSE](LICENSE).
