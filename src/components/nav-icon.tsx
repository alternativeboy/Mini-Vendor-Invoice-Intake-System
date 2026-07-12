export type NavIconName = "grid" | "plus" | "audit" | "check" | "warning" | "shield";

const PATHS: Record<NavIconName, string> = {
  grid: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm8 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm8 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z",
  plus: "M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z",
  audit:
    "M4 4a1 1 0 011-1h8l4 4v11a1 1 0 01-1 1H5a1 1 0 01-1-1V4zm8 1v3a1 1 0 001 1h3M7 12h6M7 15h6",
  check: "M16.7 6.3a1 1 0 010 1.4l-7 7a1 1 0 01-1.4 0l-3-3a1 1 0 111.4-1.4l2.3 2.29 6.3-6.29a1 1 0 011.4 0z",
  warning:
    "M8.6 4.1a2 2 0 012.8 0l6.5 6.5a2 2 0 010 2.8l-6.5 6.5a2 2 0 01-2.8 0l-6.5-6.5a2 2 0 010-2.8l6.5-6.5zM10 8v4m0 3.5h.01",
  shield: "M10 3l7 2v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V5l7-2z",
};

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-4 w-4"}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
