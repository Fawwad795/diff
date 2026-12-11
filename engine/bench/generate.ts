// Builds pairs of files for the benchmark: an old version of n lines and a new
// version made from it by a given number of random one-line edits.

/**
 * A small seeded random number generator (mulberry32), so the same seed
 * always gives the same pair and two runs measure the same inputs.
 */
export function makeRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns `{ a, b }`: `a` has `n` distinct lines, and `b` is `a` after `edits`
 * random one-line inserts, deletes or replacements at random places. Inserted
 * and replacing lines are new text that appears nowhere in `a`.
 *
 * The three kinds come in about equal numbers, with never more inserts than
 * deletes, so `b` is never longer than `a`. That keeps the LCS table inside
 * its limit at n = 5,000.
 */
export function makePair(
  n: number,
  edits: number,
  seed: number,
): { a: string[]; b: string[] } {
  const random = makeRandom(seed);
  const a: string[] = [];

  for (let i = 0; i < n; i++) a.push(`line ${i}`);

  // A deck of edit kinds, shuffled with the seeded generator.
  const inserts = Math.floor(edits / 3);
  const deletes = Math.ceil((edits - inserts) / 2);
  const kinds: Array<"insert" | "delete" | "replace"> = [];

  for (let e = 0; e < edits; e++) {
    if (e < inserts) kinds.push("insert");
    else if (e < inserts + deletes) kinds.push("delete");
    else kinds.push("replace");
  }
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));

    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }

  const b = a.slice();
  let fresh = 0;

  for (const kind of kinds) {
    if (kind === "insert" || b.length === 0) {
      // Any position, the end included.
      b.splice(Math.floor(random() * (b.length + 1)), 0, `new ${fresh++}`);
    } else if (kind === "delete") {
      b.splice(Math.floor(random() * b.length), 1);
    } else {
      b[Math.floor(random() * b.length)] = `new ${fresh++}`;
    }
  }

  return { a, b };
}
