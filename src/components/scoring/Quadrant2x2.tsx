"use client";

import { QUADRANT_THRESHOLD } from "@/lib/scoring";
import { QUADRANT_META } from "@/lib/domain";
import type { Quadrant } from "@/lib/database.types";

export interface PlotPoint {
  id: string;
  label: string;
  businessValue: number;
  feasibility: number;
  quadrant: Quadrant;
  highlighted?: boolean;
  onRoadmap?: boolean;
}

/**
 * Business Value (Y) × Feasibility (X) scatter. The decision system made visual:
 * top-right = quick wins, top-left = strategic bets.
 */
export function Quadrant2x2({
  points, height = 360, onSelect, selectedId,
}: {
  points: PlotPoint[];
  height?: number;
  onSelect?: (id: string) => void;
  selectedId?: string;
}) {
  const t = QUADRANT_THRESHOLD; // 60
  return (
    <div className="relative w-full" style={{ height }}>
      {/* axis labels */}
      <div className="absolute -left-1 top-1/2 -translate-y-1/2 -rotate-90 text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">
        Business value →
      </div>
      <div className="absolute bottom-[-18px] left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">
        Feasibility →
      </div>

      <div className="relative ml-5 h-full rounded-lg border border-[var(--color-border)]" style={{ background: "var(--color-surface)" }}>
        {/* quadrant tint: top-right quick win, top-left strategic */}
        <QuadTint label="Strategic bets" color={QUADRANT_META.strategic_bet.color} style={{ left: 0, top: 0, width: `${t}%`, height: `${100 - t}%` }} />
        <QuadTint label="Quick wins" color={QUADRANT_META.quick_win.color} style={{ right: 0, top: 0, width: `${100 - t}%`, height: `${100 - t}%` }} />
        <QuadTint label="Risky / important" color={QUADRANT_META.risky_important.color} style={{ left: 0, bottom: 0, width: `${t}%`, height: `${t}%` }} />
        <QuadTint label="Defer" color={QUADRANT_META.defer.color} style={{ right: 0, bottom: 0, width: `${100 - t}%`, height: `${t}%` }} />

        {/* threshold gridlines */}
        <div className="absolute top-0 h-full w-px" style={{ left: `${t}%`, background: "var(--color-border-strong)" }} />
        <div className="absolute left-0 w-full h-px" style={{ bottom: `${t}%`, background: "var(--color-border-strong)" }} />

        {/* points */}
        {points.map((p) => {
          const meta = QUADRANT_META[p.quadrant];
          const selected = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect?.(p.id)}
              className="group absolute -translate-x-1/2 translate-y-1/2"
              style={{ left: `${p.feasibility}%`, bottom: `${p.businessValue}%` }}
              title={`${p.label} — BV ${p.businessValue}, Feas ${p.feasibility}`}
            >
              <span
                className="block rounded-full transition-all"
                style={{
                  width: selected || p.highlighted ? 16 : 12,
                  height: selected || p.highlighted ? 16 : 12,
                  background: meta.color,
                  border: `2px solid ${selected ? "#fff" : p.onRoadmap ? "var(--color-ink)" : meta.color}`,
                  boxShadow: selected ? `0 0 0 4px ${meta.soft}` : "none",
                }}
              />
              <span className="pointer-events-none absolute left-1/2 top-5 hidden -translate-x-1/2 whitespace-nowrap rounded bg-[var(--color-bg)] px-1.5 py-0.5 text-[10px] text-[var(--color-ink)] group-hover:block">
                {p.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuadTint({ label, color, style }: { label: string; color: string; style: React.CSSProperties }) {
  return (
    <div className="absolute flex items-start justify-end p-1.5" style={{ ...style, background: `${color}0c` }}>
      <span className="text-[9px] uppercase tracking-wide" style={{ color: `${color}99` }}>{label}</span>
    </div>
  );
}
