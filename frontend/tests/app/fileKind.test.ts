import { describe, expect, it } from "vitest";

import {
  checkPair,
  kindOf,
  MISMATCH_MESSAGE,
  UNSUPPORTED_MESSAGE,
} from "../../src/app/fileKind";
import { SAMPLES } from "../../src/app/samples";

describe("kindOf", () => {
  it("maps the three supported extensions, ignoring case", () => {
    expect(kindOf("a.txt")).toBe("text");
    expect(kindOf("A.DOCX")).toBe("docx");
    expect(kindOf("x.y.pdf")).toBe("pdf");
  });

  it("returns null for anything else", () => {
    expect(kindOf("photo.png")).toBeNull();
    expect(kindOf("old.doc")).toBeNull();
    expect(kindOf("README")).toBeNull();
  });
});

describe("checkPair", () => {
  it("accepts two files of the same type", () => {
    expect(checkPair("old.txt", "new.txt")).toEqual({ ok: true, kind: "text" });
  });

  it("reports a type mismatch", () => {
    expect(checkPair("old.pdf", "new.docx")).toEqual({
      ok: false,
      error: MISMATCH_MESSAGE,
    });
  });

  it("reports an unsupported file even when the other is missing", () => {
    expect(checkPair("pic.png", null)).toEqual({
      ok: false,
      error: UNSUPPORTED_MESSAGE,
    });
  });

  it("has no error while a file is still missing", () => {
    expect(checkPair(null, "new.pdf")).toEqual({ ok: false, error: null });
  });
});

describe("SAMPLES", () => {
  it("pairs files of the same supported type", () => {
    for (const s of SAMPLES) {
      expect(checkPair(s.oldName, s.newName).ok).toBe(true);
    }
  });
});
