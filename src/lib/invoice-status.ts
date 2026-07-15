export const STATUS_STYLES: Record<string, string> = {
  submitted: "bg-secondary text-secondary-foreground",
  matched: "bg-brand-blue/15 text-brand-blue",
  // Bright brand-yellow text on the light yellow tint is only ~1.5:1; use a
  // dark amber on light and keep brand-yellow on dark (both ≥4.9:1 AA).
  in_approval: "bg-brand-yellow/20 text-[#8a5a00] dark:text-brand-yellow",
  exception: "bg-primary/15 text-primary",
  approved: "bg-brand-green/15 text-brand-green",
  rejected: "bg-brand-pink/15 text-brand-pink",
};

export const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  matched: "Matched",
  in_approval: "In approval",
  exception: "Exception",
  approved: "Approved",
  rejected: "Rejected",
};

export function formatCents(cents: number): string {
  return `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}
