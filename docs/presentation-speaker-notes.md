# Diff · Eight-minute speaker notes

Run `npm run dev` at the repository root. Open the printed /diff/ URL and select Presentation. Press F for fullscreen. Use Right for each new numbered cue, including moving to the next slide. The first cue on each slide is already visible on arrival. Left undoes one cue. R restarts the current slide. Page Down and Page Up skip whole slides.

Click or drag the green progress bar to jump to a step. Each divider marks a new slide. Scroll over the bar to move one slide at a time.

The clock below includes time for looking, pointing and audience responses. Only the countdown runs on a timer. It stops at zero and you can skip it.

## 1. Diff · 0:00–0:20 · 20 seconds

1. “Here are two copies of the same agreement.”
2. “At a glance they look identical.”
3. “Now put the lines together.”
4. “Red shows what left. Green shows what came in.”
5. “This is Diff. See what changed.”
6. “We’re Syed Fawwad Ahmed, Md. Shaheer Saleh and Md. Jahanzeb Babar. Let’s try this with a job offer.”

## 2. Can you spot the difference? · 0:20–1:40 · 80 seconds

1. “Amina has agreed to join Cedar Works. This is the offer she read and accepted.”
2. “The company emails her another copy. They say they fixed a few formatting issues. They need a signature today.”
3. “Would you sign it? Can you spot the difference?” Give the room a moment.
4. “You’ve got ten seconds.” Let the counter finish. Ask for a show of hands. “Who caught one change? Who caught three?”
5. “Look at the salary. Two hundred and fifty thousand rupees a month became two hundred and twenty-five thousand. That’s twenty-five thousand less every month.”
6. “And the leave? Twenty-five days became fifteen. She’s lost ten paid days.”
7. “The notice period tripled. She could have to give ninety days instead of thirty.”
8. “There were three changes in plain sight. Finding the first one might even have made us stop looking.”
9. “Now imagine fifty pages, with the same headings and almost the same sentences.”
10. “What if the change you missed was the one that mattered most?” Pause. “Could we just ask a computer to check line by line?”

## 3. Why is this so difficult? · 1:40–3:10 · 90 seconds

1. “Let’s put the numbers aside and look at a simpler revision. These are six headings from a contract.”
2. “Connect line one to line one, line two to line two, and so on.”
3. “Perfect. All six match.”
4. “Now the company adds health insurance right under salary.”
5. “Watch annual leave move down. The words haven’t changed. Their address has.”
6. “Suppose the computer still checks the same line numbers.” Follow the scanning band.
7. “It compares leave to insurance, then notice to leave. It keeps finding different pairs.”
8. “Five unequal pairs and an extra line at the end. Six positions look wrong.” Pause. “How many things did I actually edit?”
9. “Follow annual leave across to where it ended up. We can still match every original heading in order.”
10. “All that red disappears when we line up the same content.”
11. “What’s left without a partner? Health insurance.”
12. “That’s one insertion. We can explain the whole revision with one action.”
13. “If this happened near the start of a long file, thousands of lines could look different.”
14. “How do we find the changes that actually matter? Let’s give the computer a very specific goal.”

## 4. How Diff thinks · 3:10–5:10 · 120 seconds

1. “Here’s a fresh example with four headings on each side.”
2. “Each heading gets a letter. See how annual leave keeps its B even when it moves?”
3. “Now watch the letters move into rows. A still means salary. The new insurance clause is X. Our job is to turn A B C D into A X B D.”
4. “One way is to throw away all four original lines.”
5. “Then type all four revised lines.”
6. “That works. But eight edits tell Amina almost nothing about what changed.”
7. “Let’s keep everything we can, in order.” Advance once per operation.
8. “Keep A. That costs nothing.”
9. “Insert X. One edit.”
10. “Keep B, even though it moved down.”
11. “Delete C. That’s our second edit.”
12. “Keep D.”
13. “Exactly the same result in two edits. X has to come in and C has to go, so we can’t do better.”
14. “We call that a shortest edit script. It means the fewest insertions and deletions needed to transform one version into another.”
15. “How do we find it? Read the original across the top and the revision down the side. Start in the top left. The far corner means both files are finished.”
16. “Right consumes an original letter. That’s a deletion.”
17. “Down takes a revised letter. That’s an insertion.”
18. “When letters match we can take both together, diagonally, for free.”
19. “With no edits, we can keep A. Then B and X disagree.”
20. “Allow one edit. Explore both alternatives. Inserting X lets us keep B as well. We save the furthest reach on each diagonal.”
21. “Allow two edits. Now a path reaches the corner. No earlier round got there, so two is the minimum.”
22. “Walk back through the saved choices. Read forwards, that’s keep A, insert X, keep B, delete C, keep D.”
23. “That’s Myers’ Difference Algorithm.”
24. “We increase the budget one edit at a time and follow matching runs for free. How much time does that save?”

## 5. How fast is it? · 5:10–6:30 · 80 seconds

1. “N counts the original units. Here we have four lines.”
2. “M counts the revised units. Also four.”
3. “D counts the minimum edits. Here it’s two.”
4. “We implemented a second algorithm for comparison. Dynamic programming finds the longest common subsequence, or LCS. It fills a table for all pairs, so both time and space grow with N times M.”
5. “Myers also depends on D. With few changes, it searches a narrow set of diagonals.”
6. “We save each round to recover the edits. That trace grows quadratically with D. There’s also a working array.” Leave details for viva.
7. “Here are real measurements. Five thousand lines became four thousand nine hundred and ninety-nine, with thirteen edits.”
8. “These tracks time only the algorithms.”
9. “We’ve slowed both down equally.” Wait two seconds.
10. “The medians were about 141 milliseconds and 0.171 milliseconds.”
11. “That’s about 822 times faster on this pair.”
12. “The table needed about 25 million integers. Myers used 196 for the trace and 10,003 for working space.”
13. “Now hold the size near two thousand lines and increase the differences. Watch the green line climb.”
14. “At 1,967 edits, LCS wins. About 19 milliseconds against 25.”
15. “Myers can take quadratic time. When documents are similar, the small number of changes becomes our advantage. Let’s go back to Amina.”

## 6. Meet Diff · 6:30–8:00 · 90 seconds

1. “Let’s check Amina’s offer in Diff. This is the comparison panel you’ll see when you open the app.” Use Right throughout the guided demo. The file controls are deliberately locked.
2. “We’ve loaded both contracts as local PDF files. The original is on the left, the revision on the right.”
3. “Compare runs our actual algorithm on those files.”
4. “Three lines out and three lines in. Each replacement is a deletion followed by an insertion. The red line is from the original PDF. The green line is from the revision.”
5. “First stop, salary. Compare the amounts on the two highlighted lines.” Point at the old and new amounts.
6. “Next, annual leave. We can jump straight to the change without rereading all the surrounding terms.”
7. “And here’s the longer notice period. In the main app, use J and K to move between changes.”
8. “You just saw a text-based PDF in its page layout. Diff also supports Word and plain text. Word layout is approximate. Plain text gets extra highlighting on individual words.”
9. “The files stay in your browser. You don’t have to upload your employment agreement to a comparison service. Thank you. What would you like us to show again?” Leave this screen up for questions.

## Viva preparation

1. **Why compare documents?** A small change can alter pay or obligations. Showing the surrounding text helps readers judge its importance.
2. **Why is a naive comparison insufficient?** Insertions shift later positions. Equal line numbers can refer to unrelated content.
3. **What is a shortest edit script?** A minimum sequence of insertions and deletions. Keeping a match costs zero. Replacing a line costs two. Several scripts may tie.
4. **Why Myers?** Related revisions often have small D. The search extends matches without spending edits and stops at the first successful budget.
5. **Did you invent an algorithm?** No. We implemented Myers’ published algorithm and the classical dynamic programming baseline.
6. **How does it differ from LCS?** Our LCS fills a prefix table to maximize the kept subsequence. Myers searches for minimum edit cost. For LCS length L, D = N + M − 2L.
7. **Time and space?** Assuming constant-time unit comparisons, LCS uses O(NM) time and auxiliary space for nonempty inputs, with (N+1)(M+1) table entries including boundaries. Myers uses O((N+M)(D+1)) time, conventionally O((N+M)D) for D ≥ 1. For a completed run its trace contains (D+1)² integers and its working array contains 2 min(N+M, maxEdits) + 3. Add those terms for auxiliary space. The default cap is 5,000. Both exclude the input units and up to O(N+M) output operations. Counts exclude object overhead and file rendering. A linear-space Myers variant exists. We implemented the saved-trace version.
8. **Why save the trace?** The final frontier tells us the minimum cost. Earlier frontiers let us reconstruct which lines to keep, add and remove.
9. **When can LCS win?** With many edits Myers explores more diagonals and saves more history. At D = 1,967 the measured medians were 19.035 ms for LCS and 24.749 ms for Myers. The chart joins samples. It does not establish an exact crossover.
10. **How did you benchmark?** Node timed seeded synthetic pairs after one warm-up, taking the median of five runs per point. One sweep varied length with ten requested edits. The other varied edits at N = 2,000. Generated edits can differ from minimum D. The 822× ratio is 140.616 / 0.171, specific to that run. See `engine/bench/run.ts` and `engine/bench/results.csv`. Parsing and rendering are excluded.
11. **What did you contribute?** We implemented and tested both algorithms, adapted three formats into comparable units, mapped edits back to the views, built navigation and an Explain replay, and measured the trade-offs.
12. **Limitations?** No OCR for image-only scans. Two-column PDFs need side-by-side viewing. Word rendering can differ from Microsoft Word. Moves appear as removals and additions. Word-level marks are text-only. Explain excludes PDF. Myers stops above 5,000 edits and LCS rejects more than 25 million unit pairs.
