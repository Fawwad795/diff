// Word adapter: draws a .docx file with docx-preview and lists its comparable
// units in document order. A unit is a paragraph outside a table, or a whole
// table row, because a changed exam on a date sheet is a changed row.

import type { DocUnit } from "@diff/engine";

import { renderAsync } from "docx-preview";

/** Where a Word unit sits: the element docx-preview drew for it. */
export interface DocxAnchor {
  el: HTMLElement;
}

/** A paragraph or table row of a drawn Word document. */
export type DocxUnit = DocUnit<DocxAnchor>;

/**
 * Draws `file` into `container`. Resolves once the document is on screen.
 * docx-preview writes the document's styles as page-wide rules named after
 * `className`, so two documents drawn on one page need different names or
 * the styles of one restyle the other.
 */
export async function loadDocx(
  file: Blob,
  container: HTMLElement,
  className = "docx",
): Promise<void> {
  container.innerHTML = "";
  await renderAsync(file, container, undefined, {
    className,
    ignoreHeight: true,
    useBase64URL: true,
    renderHeaders: false,
    renderFooters: false,
  });
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function imageSources(el: Element): string[] {
  return Array.from(el.querySelectorAll("img"), (img) =>
    img.getAttribute("src"),
  ).filter((src): src is string => !!src);
}

/** The text and image sources joined, so a changed picture changes the key. */
function withImages(text: string, el: Element): string {
  return [text, ...imageSources(el)].filter(Boolean).join(" ");
}

function paragraphUnit(p: HTMLElement): DocxUnit | null {
  const text = collapse(p.textContent ?? "");
  const key = withImages(text, p);

  return key ? { key, text, anchor: { el: p } } : null;
}

/** A cell's text, with a space between its paragraphs. */
function cellText(cell: HTMLTableCellElement): string {
  const paragraphs = Array.from(cell.querySelectorAll("p"));

  if (paragraphs.length === 0) return collapse(cell.textContent ?? "");

  return collapse(paragraphs.map((p) => p.textContent ?? "").join(" "));
}

function rowUnit(row: HTMLTableRowElement): DocxUnit | null {
  const cells = Array.from(row.cells);
  const texts = cells.map(cellText);
  const keys = cells.map((cell, i) => withImages(texts[i], cell));

  if (keys.every((k) => k === "")) return null;

  return {
    key: keys.join("\t"),
    text: texts.join("\t"),
    anchor: { el: row },
  };
}

/** The rows that belong to `table` itself, not to a table nested in a cell. */
function ownRows(table: HTMLTableElement): HTMLTableRowElement[] {
  return Array.from(table.rows).filter((row) => row.closest("table") === table);
}

/**
 * Walks the drawn document in order and returns one unit per paragraph outside
 * a table and one per table row. Elements with an empty key are skipped.
 */
export function extractUnits(root: HTMLElement): DocxUnit[] {
  const units: DocxUnit[] = [];

  const visit = (el: Element) => {
    const tag = el.tagName;

    if (tag === "TABLE") {
      for (const row of ownRows(el as HTMLTableElement)) {
        const unit = rowUnit(row);

        if (unit) units.push(unit);
      }

      return;
    }
    if (tag === "P") {
      const unit = paragraphUnit(el as HTMLElement);

      if (unit) units.push(unit);

      return;
    }
    // docx-preview puts its styles in <style> tags inside the container.
    if (tag === "STYLE" || tag === "SCRIPT") return;
    for (const child of Array.from(el.children)) visit(child);
  };

  for (const child of Array.from(root.children)) visit(child);

  return units;
}
