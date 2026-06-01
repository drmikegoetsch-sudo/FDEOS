import type { ReactNode } from "react";

export function PageHeader({
  eyebrow, title, description, actions,
}: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        {eyebrow ? <div className="mb-1 text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">{eyebrow}</div> : null}
        <h1 className="text-xl font-semibold">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-[var(--color-ink-muted)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </div>
  );
}
