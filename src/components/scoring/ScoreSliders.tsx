"use client";

import type { ScoreInput } from "@/lib/domain";

type Values = Record<string, number | null>;

/** A column of 0-5 segmented score pickers for one axis. */
export function ScoreSliders({
  title, inputs, values, onChange, accent,
}: {
  title: string;
  inputs: ScoreInput[];
  values: Values;
  onChange: (key: string, value: number) => void;
  accent: string;
}) {
  return (
    <div>
      <div className="field-label mb-3" style={{ color: accent }}>{title}</div>
      <div className="flex flex-col gap-3">
        {inputs.map((inp) => {
          const v = values[inp.key];
          return (
            <div key={inp.key} className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <div className="text-sm text-[var(--color-ink)]">
                  {inp.label}
                  {inp.invert ? <span className="ml-1 text-[10px] text-[var(--color-ink-faint)]">(higher = harder)</span> : null}
                </div>
                <div className="text-[11px] text-[var(--color-ink-faint)]">{inp.hint}</div>
              </div>
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4, 5].map((n) => {
                  const active = v === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChange(inp.key, n)}
                      className="h-7 w-7 rounded-md text-xs font-medium transition-colors"
                      style={{
                        background: active ? accent : "var(--color-surface-2)",
                        color: active ? "#0a0c10" : "var(--color-ink-muted)",
                        border: `1px solid ${active ? accent : "var(--color-border)"}`,
                      }}
                      title={`${inp.label}: ${n}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
