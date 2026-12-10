/** A calm, readable error line used by the upload panel and the views. */
export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger-soft-foreground"
      role="alert"
    >
      {children}
    </p>
  );
}
