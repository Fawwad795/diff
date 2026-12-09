// Decides which view a pair of files opens, from the file names alone.

export type FileKind = "text" | "docx" | "pdf";

const KIND_BY_EXTENSION: Record<string, FileKind> = {
  txt: "text",
  docx: "docx",
  pdf: "pdf",
};

/** The extensions the file picker offers. */
export const ACCEPTED_EXTENSIONS = Object.keys(KIND_BY_EXTENSION)
  .map((ext) => `.${ext}`)
  .join(",");

export const UNSUPPORTED_MESSAGE = "This file type is not supported";
export const MISMATCH_MESSAGE = "Choose two files of the same type";

/** The kind of a file, or null when the app cannot compare it. */
export function kindOf(name: string): FileKind | null {
  const dot = name.lastIndexOf(".");

  if (dot < 0) return null;

  return KIND_BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? null;
}

export type PairCheck =
  { ok: true; kind: FileKind } | { ok: false; error: string | null };

/**
 * Checks the two chosen files. `error` is null while a file is still missing
 * and nothing is wrong yet.
 */
export function checkPair(
  oldName: string | null,
  newName: string | null,
): PairCheck {
  const oldKind = oldName === null ? null : kindOf(oldName);
  const newKind = newName === null ? null : kindOf(newName);

  if ((oldName !== null && !oldKind) || (newName !== null && !newKind)) {
    return { ok: false, error: UNSUPPORTED_MESSAGE };
  }
  if (!oldKind || !newKind) return { ok: false, error: null };
  if (oldKind !== newKind) return { ok: false, error: MISMATCH_MESSAGE };

  return { ok: true, kind: oldKind };
}
