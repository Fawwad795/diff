// Reads the comparable units of the two files open in Compare, for the Explain tab.

import type { ChosenFiles } from "@/app/UploadPanel";

import { extractUnits, loadDocx } from "@/adapters/docx";
import { loadPdf } from "@/adapters/pdf";
import { loadText } from "@/adapters/text";

async function pdfUnits(file: File) {
  const { doc, units } = await loadPdf(file);

  await doc.loadingTask.destroy();

  return units;
}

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

export async function loadLines(files: ChosenFiles): Promise<SourceLines> {
  let keys: [string[], string[]];

  if (files.kind !== "docx") {
    const load = files.kind === "pdf" ? pdfUnits : loadText;
    const [oldUnits, newUnits] = await Promise.all([
      load(files.oldFile),
      load(files.newFile),
    ]);

    keys = [oldUnits.map((u) => u.key), newUnits.map((u) => u.key)];
  } else {
    keys = await Promise.all([
      docxKeys(files.oldFile, "docx-explain-old"),
      docxKeys(files.newFile, "docx-explain-new"),
    ]);
  }

  return { a: keys[0], b: keys[1] };
}
