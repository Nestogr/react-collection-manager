import type { ReactNode } from "react";

interface EmptyStateProps {
  title?: string | undefined;
  description: string;
  action: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-rule p-8 motion-safe:animate-fade-in">
      <div>
        {title && <h2 className="mb-1 text-lg font-semibold text-ink">{title}</h2>}
        <p className="max-w-prose text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
