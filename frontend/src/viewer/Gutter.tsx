import clsx from "clsx";

export type GutterKind = "added" | "removed";

const SIGN: Record<GutterKind, string> = { added: "+", removed: "-" };
const LABEL: Record<GutterKind, string> = {
  added: "Added",
  removed: "Removed",
};

interface GutterProps {
  /** The change this line carries. Leave it out for an unchanged line. */
  kind?: GutterKind;
  /**
   * How many digits the widest line number has. Give it to show the old and
   * new line number columns; leave it out for a gutter with only the sign,
   * as the Word and PDF views use.
   */
  digits?: number;
  oldLine?: number;
  newLine?: number;
  className?: string;
}

/**
 * The left gutter of one line: optional old and new line numbers, then `+`
 * or `-`. The signs live only here, never in the document's own text.
 */
export function Gutter({
  kind,
  digits,
  oldLine,
  newLine,
  className,
}: GutterProps) {
  const numberStyle = digits ? { width: `${digits}ch` } : undefined;

  return (
    <span className={clsx("flex shrink-0 select-none gap-2", className)}>
      {digits !== undefined && (
        <>
          <span
            aria-hidden
            className="text-right opacity-70"
            style={numberStyle}
          >
            {oldLine ?? ""}
          </span>
          <span
            aria-hidden
            className="text-right opacity-70"
            style={numberStyle}
          >
            {newLine ?? ""}
          </span>
        </>
      )}
      <span
        aria-label={kind ? LABEL[kind] : undefined}
        className={clsx(
          "w-[1ch] text-center font-semibold",
          kind === "added" && "text-[var(--diff-added-mark)]",
          kind === "removed" && "text-[var(--diff-removed-mark)]",
        )}
        role={kind ? "img" : undefined}
      >
        {kind ? SIGN[kind] : ""}
      </span>
    </span>
  );
}
