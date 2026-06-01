import { STAGE_BY_KEY, STAGE_STATUS_META } from "@/lib/domain";
import type { EngagementStageRow } from "@/lib/database.types";

/** Compact 7-stage rail for the sidebar — the methodology, always visible. */
export function StageRail({ stages }: { stages: EngagementStageRow[] }) {
  const ordered = [...stages].sort((a, b) => STAGE_BY_KEY[a.stage].position - STAGE_BY_KEY[b.stage].position);
  return (
    <div className="flex flex-col">
      <div className="field-label mb-2 px-3">Method</div>
      <ol className="relative flex flex-col gap-0">
        {ordered.map((s, i) => {
          const def = STAGE_BY_KEY[s.stage];
          const meta = STAGE_STATUS_META[s.status];
          const last = i === ordered.length - 1;
          return (
            <li key={s.stage} className="relative flex gap-2.5 px-3" title={`${def.label} — ${meta.label}`}>
              <div className="flex flex-col items-center">
                <span
                  className="z-10 mt-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold"
                  style={{
                    background: s.status === "complete" ? "var(--color-good)" : s.status === "in_progress" ? "var(--color-accent)" : "var(--color-surface-2)",
                    color: s.status === "complete" || s.status === "in_progress" ? "#0a0c10" : "var(--color-ink-faint)",
                    border: s.status === "blocked" ? "1.5px solid var(--color-bad)" : "none",
                  }}
                >
                  {s.status === "complete" ? "✓" : def.position}
                </span>
                {!last ? <span className="w-px flex-1" style={{ background: "var(--color-border)" }} /> : null}
              </div>
              <div className={`pb-3 ${last ? "" : ""}`}>
                <div className="text-xs font-medium leading-tight" style={{ color: s.status === "not_started" ? "var(--color-ink-faint)" : "var(--color-ink)" }}>
                  {def.shortLabel}
                </div>
                <div className="text-[10px] leading-tight" style={{ color: meta.color }}>{meta.label}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
