// Public API of the diff engine. The frontend imports it as "@diff/engine".
// No browser or interface code here: this package is built without the DOM types.
export type { DiffFn, DocUnit, Op } from "./types.ts";
export { DiffTooLargeError } from "./errors.ts";
export { applyOps, editCount } from "./ops.ts";
export { MAX_EDITS, myersDiff } from "./myers.ts";
export { lcsDiff, MAX_LCS_CELLS } from "./lcs.ts";
export type { Point, Step } from "./steps.ts";
export { MAX_STEP_UNITS, myersSteps, recordSearch } from "./steps.ts";
export type { LinePair, Range, WordDiff } from "./words.ts";
export { MAX_WORD_EDITS, pairChangedLines, wordDiff } from "./words.ts";
