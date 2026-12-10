// The types the engine, the adapters and the views share.

/**
 * One step of an edit script. `a` and `b` are indexes into the old and the new
 * array: `equal` keeps a[a] (which is b[b]), `delete` drops a[a], `insert` adds b[b].
 */
export type Op =
  | { kind: "equal"; a: number; b: number }
  | { kind: "delete"; a: number }
  | { kind: "insert"; b: number };

/**
 * One comparable piece of a document: a line, a paragraph or a table row.
 * `key` is the cleaned-up text used for comparing, `text` is what the unit
 * says, and `anchor` tells a view where the unit sits. Each adapter defines
 * its own anchor type.
 */
export interface DocUnit<A> {
  key: string;
  text: string;
  anchor: A;
}

/** A diff algorithm: turns the old keys `a` into the new keys `b`. */
export type DiffFn = (a: string[], b: string[]) => Op[];
