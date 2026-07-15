const SPINNER_SIZES = {
  sm: "h-4 w-4 border-2",
  md: "h-8 w-8 border-[3px]",
} as const;

export function Spinner({
  size = "md",
  className = "",
}: {
  size?: keyof typeof SPINNER_SIZES;
  className?: string;
}) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-primary/25 border-t-primary ${SPINNER_SIZES[size]} ${className}`}
    />
  );
}

/**
 * Content-area loading state used by route-segment `loading.tsx` files. The app
 * layout keeps the sidebar and header mounted, so Next.js renders this via
 * Suspense only in the `<main>` region while a page's async Server Component
 * fetches its data, then swaps in the real page.
 */
export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <Spinner />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
