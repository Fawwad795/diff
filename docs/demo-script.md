# Demo script

The live demo on slide 6, on the exam date sheet sample. It takes about 1 minute 30 seconds read aloud at a normal pace, and under 2 minutes with the clicks.

- **Live site:** https://fawwad795.github.io/diff/
- **Backup video:** [`docs/demo.mp4`](demo.mp4), 45 seconds, no sound. It follows steps 2 to 5 and also plays on slide 6.
- **Offline fallback:** `npm ci` once, then `npm run build && npm run preview`, and open http://localhost:4173/diff/. This was checked on the laptop we present from.

## Steps

1. **Open the site.**
   Say: "This is Diff, a What Changed viewer for text, Word and PDF files. It runs in the browser, and the files never leave the computer."

2. **Click Try a sample, then Date sheet (PDF).**
   Say: "Here is an exam date sheet before and after a revision. The page keeps the document's own layout. Removed lines are red and added lines are green, so the line under the title went from Issued 1 December to Revised 9 December. The summary says 6 lines added and 6 removed, and the diff took under a millisecond."

3. **Press J four times, then K once.**
   Say: "J jumps to the next change, so nothing gets missed. Here is the header, and here Physics for Engineers moved from 12 January to 28 January. K goes back."

4. **Click Side by side.**
   Say: "Side by side puts the old copy on the left and the new one on the right, with the removed lines marked in red on one side and the added lines in green on the other."

5. **Click Explain, keep ABCDEFGH to ABDEFXGH, and press Play.**
   Say: "The Explain tab replays our Myers search from slide 4. Each round allows one more edit, and on every diagonal the path slides as far as it can for free wherever the letters match. At the end it walks the shortest path back: delete C, insert X. That is 2 edits found with 11 comparisons, where the full table has 64 cells."

6. **Go back to the slides.**
   Say: "That was the whole tool: compare, jump through the changes, and see why the answer is the shortest one."

## Why there is no Word comparison

Issue #33 asks for a Word comparison as well. We show only the PDF. The Word sample has exactly the same seven changes as the PDF (see `frontend/public/samples/README.md`), so it would repeat the same result in a short slot, and the PDF view is the one that shows the most: the page keeps its real layout with the changes marked on it. If someone asks, Date sheet (Word) is one click away in the same menu.
