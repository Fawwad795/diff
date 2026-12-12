/**
 * A toolbar that stays at the top of the window while the view under it
 * scrolls: the change summary in Compare, the step controls in Explain.
 */
export function StickyBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 bg-background py-2">
      <div className="panel flex flex-col gap-2 px-4 py-2 shadow-surface">
        {children}
      </div>
    </div>
  );
}
