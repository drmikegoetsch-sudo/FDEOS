import Link from "next/link";
import { Fragment } from "react";

export interface SpineNode {
  label: string;
  value: string;
  href?: string;
  active?: boolean;
}

/**
 * The signature navigation: shows where you are on the derivation chain
 * objective → department → workflow → opportunity → roadmap → PRD.
 * Each node links back up the spine. This is what makes FDE OS feel like a
 * connected method instead of a pile of CRUD screens.
 */
export function SpineBreadcrumb({ nodes }: { nodes: SpineNode[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
      {nodes.map((n, i) => (
        <Fragment key={i}>
          {i > 0 ? <span className="px-1 text-[var(--color-ink-faint)]">›</span> : null}
          <span className="inline-flex flex-col leading-tight">
            <span className="text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">{n.label}</span>
            {n.href && !n.active ? (
              <Link href={n.href} className="text-[var(--color-ink-muted)] hover:text-[var(--color-accent-ink)]">
                {n.value}
              </Link>
            ) : (
              <span className={n.active ? "font-medium text-[var(--color-ink)]" : "text-[var(--color-ink-muted)]"}>
                {n.value}
              </span>
            )}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
