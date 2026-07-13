const COLOR_CLASSES = {
  blue: "bg-brand-blue",
  green: "bg-brand-green",
  yellow: "bg-brand-yellow",
  red: "bg-primary",
} as const;

export function StatCard({
  label,
  value,
  detail,
  color,
}: {
  label: string;
  value: string | number;
  detail?: string;
  color: keyof typeof COLOR_CLASSES;
}) {
  return (
    <div className={`rounded-2xl p-5 text-white ${COLOR_CLASSES[color]}`}>
      <p className="text-sm font-medium text-white/85">{label}</p>
      <p className="font-display text-3xl font-semibold mt-1">{value}</p>
      {detail && <p className="mt-1 text-xs text-white/75">{detail}</p>}
    </div>
  );
}
