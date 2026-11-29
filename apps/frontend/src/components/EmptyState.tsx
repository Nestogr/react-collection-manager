import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-rule p-8 motion-safe:animate-fade-in">
      <div>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-1 max-w-prose text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
