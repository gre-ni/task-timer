import type { ReactNode } from "react";

export function EmptyState({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-6 rounded-2xl border border-dashed border-line">
      <p className="text-ink font-medium">{title}</p>
      {subtitle && (
        <p className="text-muted text-sm mt-1.5 max-w-sm mx-auto">{subtitle}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
