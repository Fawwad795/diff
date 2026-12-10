// Reads the first lines of the two files open in Compare, for the Explain tab.

import type { ChosenFiles } from "@/app/UploadPanel";

import { firstLines } from "./replay";

import { extractUnits, loadDocx } from "@/adapters/docx";
import { loadText } from "@/adapters/text";

export interface SourceLines {
  a: string[];
  b: string[];
}

/** The comparable units of a Word file, drawn off screen to find them. */
async function docxKeys(file: File, className: string): Promise<string[]> {
  const container = document.createElement("div");

  await loadDocx(file, container, className);

  return extractUnits(container).map((unit) => unit.key);
}

/**
 * The first MAX_LINES units of each file, as the keys the diff compares.
 * Returns null for a kind of file with no adapter yet.
 */
export async function loadLines(
  files: ChosenFiles,
): Promise<SourceLines | null> {
  let keys: [string[], string[]];

  if (files.kind === "text") {
    const [oldUnits, newUnits] = await Promise.all([
      loadText(files.oldFile),
      loadText(files.newFile),
    ]);

    keys = [oldUnits.map((u) => u.key), newUnits.map((u) => u.key)];
  } else if (files.kind === "docx") {
    keys = await Promise.all([
      docxKeys(files.oldFile, "docx-explain-old"),
      docxKeys(files.newFile, "docx-explain-new"),
    ]);
  } else {
    return null;
  }

  return { a: firstLines(keys[0]), b: firstLines(keys[1]) };
}
