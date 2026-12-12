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

export function Header({ tab, onTab }: HeaderProps) {
  return (
    <header className="border-b border-separator bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <span className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <DiffMark className="shrink-0" />
          Diff
        </span>
        <div aria-label="Sections" className="flex gap-2" role="tablist">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              aria-selected={tab === id}
              className="pill"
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
