# Diff: project plan

Diff shows what changed between two versions of a PDF, Word or text file, in the document's own layout. It is our CS-251 (Design and Analysis of Algorithms) course project, built on Myers' O(ND) difference algorithm.

Team: Md. Shaheer Saleh, Syed Fawwad Ahmed, Md. Jahanzeb Babar.

## Deadlines

| What | When |
|---|---|
| Foundations: app runs, engine works, samples ready | Fri 4 Dec 2026 |
| Features: all views, Explain tab, benchmarks | Thu 10 Dec 2026 |
| Our own submission deadline | Sun 13 Dec 2026 |
| LMS due date | Wed 16 Dec 2026, 11:59 PM |

## Settled decisions

These are decided. Raise a change in an issue comment before acting on it.

- **Formats:** `.txt`, `.docx` and `.pdf`. Word is the first thing we cut if we run late.
- **View:** one document, shown inline in its original look. Removed lines are soft red with `-` in the left gutter, added lines soft green with `+`. It must not look like a diff file.
- **Granularity:** whole lines, paragraphs and table rows. Word-level marks are a stretch goal.
- **Algorithm:** we write Myers' greedy O(ND) diff and the LCS O(NM) baseline ourselves. Libraries only draw files and build the interface.
- **Stack:** Vite, React, TypeScript, Tailwind CSS v4, HeroUI v3. Everything runs in the browser. Hosted on GitHub Pages at https://fawwad795.github.io/diff/.
- **PDF without reflow:** pages are drawn as images with pdf.js. Removed lines are cut from the old page image and inserted as red bands, so the page grows taller. Side-by-side mode is the fallback for two-column pages.
- **Word:** drawn with docx-preview. A table row counts as one line, because date sheets are tables.
- **Explain tab:** a step-through of the edit grid, so the class can watch the algorithm run.
- **Benchmarks:** a Node script writes a CSV, and a Python script draws the figures.
- **Report:** LaTeX in `docs/report/`, one file per section. **Slides:** PowerPoint in `docs/slides/`.

## Out of scope for the whole project

- Scanned PDFs and reading text from images.
- Detecting moved text. A move shows as one removal and one addition.
- Comparing files of different types.
- Accounts, saving or sharing results. Files never leave the browser.

## How the parts fit

```
file -> adapter -> units (key, text, anchor) -> diff engine -> ops -> view
```

- An **adapter** (`frontend/src/adapters/`) reads one file and returns a list of `DocUnit`. The `key` is the cleaned-up text used for comparing. The `anchor` says where the unit sits (a line number, a drawn element, or a page and a box).
- The **engine** (`engine/src/`) only sees two arrays of keys. `myersDiff(a, b)` and `lcsDiff(a, b)` both return a list of `Op`: `equal`, `delete` or `insert`.
- A **view** (`frontend/src/viewer/`) walks the ops and uses the anchors to shade the document.

Limits: `myersDiff` stops when the edit count passes 5,000. `lcsDiff` refuses inputs where N × M passes 25 million line comparisons, so two files of 5,000 lines each are the largest it accepts (a table of about 100 MB). Both throw `DiffTooLargeError`.

## Rules every view follows

- Use the colour tokens from the main CSS file (`frontend/src/styles/globals.css`): `--diff-added`, `--diff-removed`, `--diff-added-mark`, `--diff-removed-mark`. No colours written directly in components.
- Put `data-change="added"` or `data-change="removed"` on the first element of each run of changed lines. Navigation finds changes through this attribute.
- Show "No changes" when the files match, and a clear message for `DiffTooLargeError`.

## Folder layout

The repo is two npm workspaces. The engine is its own package with no interface or browser code, and the frontend imports it as `@diff/engine`.

```
engine/                   the diff engine, package @diff/engine
  src/                    types, myers, lcs, steps, ops
  tests/                  engine tests
  bench/                  benchmark and plot scripts
frontend/                 the Vite + React + HeroUI app, package @diff/frontend
  src/adapters/           text, pdf, docx
  src/viewer/             the three views, gutter, navigation, PDF stitching
  src/explain/            the Explain tab
  src/app/                shell, upload panel, sample list
  tests/                  mirrors frontend/src/
  public/samples/         sample file pairs
docs/                     this plan, report, slides, figures, screenshots
```

Run `npm ci`, `npm run dev`, `npm run lint`, `npm test` and `npm run build` from the repo root. They cover both packages.

The boundary is checked, not just agreed:

- The engine is compiled without the DOM types, so `window` or `document` in `engine/src/` fails the build.
- ESLint fails if the engine imports React, HeroUI or anything from the frontend.
- ESLint fails if an adapter imports React, HeroUI or view code. Adapters may import `@diff/engine`.

Issues written before 2 Dec name the old paths: `src/core` is now `engine/src`, `bench` is `engine/bench`, engine tests go in `engine/tests`, and every other `src/...`, `tests` or `public/...` path is under `frontend/`.

Sample files: `datesheet-old` and `datesheet-new` (`.txt`, `.docx`, `.pdf`), `outline-old` and `outline-new` (`.docx`, `.pdf`), `twocol-old.pdf` and `twocol-new.pdf`.

## Who owns what

| Area | Issues | Owner |
|---|---|---|
| Shared types, diff engine, tests | #10, #11, #12, #13, #14 | Fawwad |
| Text view | #16 | Fawwad |
| Explain tab | #26, #27 | Fawwad |
| Slides, demo script and video | #32, #33 | Fawwad |
| Scaffold, upload panel, navigation, deploy, design | #9, #15, #17, #18, #19 | Shaheer |
| Word view | #20, #21 | Shaheer |
| Report: motivation and design, README | #35, #34 | Shaheer |
| PDF view | #22, #23, #25, #24 | Jahanzeb |
| Samples, benchmarks, plots | #28, #29, #30 | Jahanzeb |
| Report: algorithm and analysis, results | #31, #36 | Jahanzeb |

Issues #1 to #8 are the epics that group these tasks.

## How we work

- One issue, one branch, one pull request. Branch names are `<area>/<topic>`, for example `core/myers`.
- Write `Closes #n` in the pull request, and paste the evidence the issue asks for under "How to verify".
- One teammate reviews before merging. Squash merge. No direct pushes to `main`.
- If a "Stop and ask" point comes up, comment on the issue and wait for an answer.

## How we write issues

Use `.github/ISSUE_TEMPLATE/task.md` for every task.

1. Title: start with a verb and name the thing.
2. Goal: state the outcome, not the activity.
3. Context: record decisions as settled, and name the files to read first.
4. Scope: list only what this issue changes. Put tempting nearby work under "Out of scope".
5. Acceptance criteria: each line can be checked as true or false.
6. How to verify: give commands that can be copied and run, and say what output to expect.
7. Stop and ask: list the questions you could not settle.

Set the assignee, issue type, milestone, parent issue and blocking issues in the issue's right-hand column, not in the text. Size an issue to take two days at most.
