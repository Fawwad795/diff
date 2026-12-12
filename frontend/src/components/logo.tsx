import { useId } from "react";

// Drawn on a 24 by 24 grid with straight edges on whole pixels, so it stays
// sharp at small sizes. The old square sits top left, the new one bottom
// right, and a thin gap separates the three pieces.
const OLD =
  "M6.5 3H11.5A3.5 3.5 0 0 1 15 6.5V11.5A3.5 3.5 0 0 1 11.5 15H6.5A3.5 3.5 0 0 1 3 11.5V6.5A3.5 3.5 0 0 1 6.5 3Z";
const NEW =
  "M12.5 9H17.5A3.5 3.5 0 0 1 21 12.5V17.5A3.5 3.5 0 0 1 17.5 21H12.5A3.5 3.5 0 0 1 9 17.5V12.5A3.5 3.5 0 0 1 12.5 9Z";
// Each square grown by 1.5, cut out of the other square to make the gap.
const OLD_GAP =
  "M6.5 1.5H11.5A5 5 0 0 1 16.5 6.5V11.5A5 5 0 0 1 11.5 16.5H6.5A5 5 0 0 1 1.5 11.5V6.5A5 5 0 0 1 6.5 1.5Z";
const NEW_GAP =
  "M12.5 7.5H17.5A5 5 0 0 1 22.5 12.5V17.5A5 5 0 0 1 17.5 22.5H12.5A5 5 0 0 1 7.5 17.5V12.5A5 5 0 0 1 12.5 7.5Z";

/**
 * The Diff mark: what was removed (red), what was added (green) and what both
 * versions share (the text colour). Hidden from screen readers, because the
 * word "Diff" always stands next to it.
 */
export function DiffMark({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  // useId can hold colons, which are not allowed in a url(#...) reference.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const oldClip = `${id}-old`;
  const newClip = `${id}-new`;

  return (
    <svg
      aria-hidden
      className={className}
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <defs>
        <clipPath id={oldClip}>
          <path d={OLD} />
        </clipPath>
        <clipPath id={newClip}>
          <path d={NEW} />
        </clipPath>
      </defs>
      <path
        className="fill-[var(--logo-removed)]"
        clipPath={`url(#${oldClip})`}
        d={`${OLD} ${NEW_GAP}`}
        fillRule="evenodd"
      />
      <path
        className="fill-[var(--logo-added)]"
        clipPath={`url(#${newClip})`}
        d={`${NEW} ${OLD_GAP}`}
        fillRule="evenodd"
      />
      <path clipPath={`url(#${oldClip})`} d={NEW} fill="currentColor" />
    </svg>
  );
}
