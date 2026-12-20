import { Button } from "@heroui/react";
import { Maximize, Minimize } from "lucide-react";
import { useEffect, useState } from "react";

import { DiffMark } from "@/components/logo";
import { ThemeSwitch } from "@/components/theme-switch";

export type AppTab = "compare" | "explain";

const TABS: { id: AppTab; label: string }[] = [
  { id: "compare", label: "Compare" },
  { id: "explain", label: "Explain" },
];

interface HeaderProps {
  tab: AppTab;
  onTab: (tab: AppTab) => void;
}

function FullscreenSwitch() {
  const [active, setActive] = useState(!!document.fullscreenElement);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sync = () => {
      setActive(!!document.fullscreenElement);
      setFailed(false);
    };

    document.addEventListener("fullscreenchange", sync);

    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  if (!document.fullscreenEnabled) return null;
  const label = active ? "Exit fullscreen" : "Enter fullscreen";
  const Icon = active ? Minimize : Maximize;

  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <span className="flex" title={label}>
        <Button isIconOnly aria-label={label} variant="ghost" onPress={toggle}>
          <Icon size={18} />
        </Button>
      </span>
      {failed && (
        <button
          className="absolute top-full right-0 z-10 w-56 rounded-lg border border-separator bg-surface p-3 text-sm shadow-sm"
          type="button"
          onClick={() => setFailed(false)}
        >
          <span role="alert">Fullscreen is unavailable. Dismiss</span>
        </button>
      )}
    </>
  );
}

export function Header({ tab, onTab }: HeaderProps) {
  return (
    <header className="h-[var(--header-height)] shrink-0 border-b border-separator bg-surface">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-2 px-2 min-[380px]:gap-5 min-[380px]:px-4 sm:gap-10 sm:px-7">
        <span className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <DiffMark className="shrink-0" size={27} />
          <span className="max-[355px]:sr-only">Diff</span>
        </span>
        <div aria-label="Sections" className="sections" role="tablist">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              aria-selected={tab === id}
              role="tab"
              type="button"
              onClick={() => onTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative ml-auto flex shrink-0 items-center">
          <FullscreenSwitch />
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
