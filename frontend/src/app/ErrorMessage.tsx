import { AlertIcon } from "@/components/icons";

/** A calm, readable error line used by the upload panel and the views. */
export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex items-start gap-2 rounded-2xl bg-danger-soft px-4 py-2 text-sm text-danger-soft-foreground"
      role="alert"
    >
      {/* As tall as one line of text, so the icon lines up with the first. */}
      <span className="flex h-5 shrink-0 items-center">
        <AlertIcon />
      </span>
      <p>{children}</p>
    </div>
  );
}
