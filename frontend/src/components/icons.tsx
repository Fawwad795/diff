import * as React from "react";

import { IconSvgProps } from "@/types";

/**
 * The app's icons: simple outlines on a 24 by 24 grid, drawn in the current
 * text colour, so they follow the theme and the button they sit in.
 */
function Icon({
  size = 16,
  children,
  ...props
}: IconSvgProps & { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden
      fill="none"
      focusable="false"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      width={size}
      {...props}
    >
      {children}
    </svg>
  );
}

export const ArrowLeftIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);

export const ArrowRightIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const ArrowUpIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);

export const ArrowDownIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icon>
);

/** Two arrows passing each other: swap the two files. */
export const SwapIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
  </Icon>
);

/** A page with an arrow going up into it: choose a file. */
export const FileUpIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M12 17v-6M9 14l3-3 3 3" />
  </Icon>
);

/** A page with a tick: a file is chosen. */
export const FileCheckIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 15l2 2 4-4" />
  </Icon>
);

export const PlayIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M7 5v14l11-7z" fill="currentColor" />
  </Icon>
);

export const PauseIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M8 5v14M16 5v14" />
  </Icon>
);

/** Arrows pointing apart: show the lines hidden here. */
export const UnfoldIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M12 3v6M9 6l3-3 3 3M12 21v-6M9 18l3 3 3-3M4 12h16" />
  </Icon>
);

/** A circle with an exclamation mark: something went wrong. */
export const AlertIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </Icon>
);

/** A circle with a tick: nothing changed. */
export const CheckCircleIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </Icon>
);

export const SunIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (props: IconSvgProps) => (
  <Icon {...props}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
  </Icon>
);
