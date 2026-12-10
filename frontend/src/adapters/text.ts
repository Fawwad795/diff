// Text adapter: reads a .txt file and returns one unit per line.

import type { DocUnit } from "@diff/engine";

/** Where a text unit sits: its line number in the file, counted from 1. */
export interface TextAnchor {
  line: number;
}

/** One line of a text file. */
export type TextUnit = DocUnit<TextAnchor>;

/**
 * Splits text into lines. A trailing carriage return is removed from each
 * line, and the empty line that a final newline produces is dropped. The key
 * is the line without trailing spaces, so a line that only gained or lost
 * spaces at its end counts as unchanged.
 */
export function splitLines(text: string): TextUnit[] {
  const lines = text.split("\n");

  if (lines[lines.length - 1] === "") lines.pop();

  return lines.map((raw, index) => {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;

    return { key: line.trimEnd(), text: line, anchor: { line: index + 1 } };
  });
}

/** Reads `file` as text and returns its lines. */
export async function loadText(file: Blob): Promise<TextUnit[]> {
  return splitLines(await file.text());
}
