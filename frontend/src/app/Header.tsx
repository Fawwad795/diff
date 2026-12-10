import clsx from "clsx";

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

export function Header({ tab, onTab }: HeaderProps) {
  return (
    <header className="border-b border-separator bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-6">
        <span className="text-base font-semibold tracking-tight">Diff</span>
        <div aria-label="Sections" className="flex gap-2" role="tablist">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              aria-selected={tab === id}
              className={clsx(
                "rounded-full px-4 py-1 text-sm font-medium transition-colors",
                tab === id
                  ? "bg-accent-soft text-accent-soft-foreground"
                  : "text-muted hover:text-foreground",
              )}
              role="tab"
              type="button"
              onClick={() => onTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <ThemeSwitch className="ml-auto" />
      </div>
    </header>
  );
}
