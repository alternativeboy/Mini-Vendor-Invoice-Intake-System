export const STATUS_STYLES: Record<string, string> = {
  submitted: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  matched: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  in_approval: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  exception: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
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
