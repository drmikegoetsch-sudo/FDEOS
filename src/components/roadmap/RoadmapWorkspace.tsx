"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Quadrant2x2, type PlotPoint } from "@/components/scoring/Quadrant2x2";
import { Pill, Button } from "@/components/ui/primitives";
import { QUADRANT_META, ROADMAP_BUCKETS } from "@/lib/domain";
import { promoteOpportunity, moveRoadmapItem, removeRoadmapItem } from "@/actions/roadmap";
import type { RoadmapBucket } from "@/lib/database.types";
import type { OpportunityWithContext, RoadmapItemDetail } from "@/lib/types";

export function RoadmapWorkspace({
  engagementId, opportunities, roadmap,
}: {
  engagementId: string;
  opportunities: OpportunityWithContext[];
  roadmap: RoadmapItemDetail[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selectedOpp, setSelectedOpp] = useState<string | null>(null);

  const points: PlotPoint[] = opportunities.map((o) => ({
    id: o.id, label: o.title, businessValue: o.business_value_score,
    feasibility: o.feasibility_score, quadrant: o.quadrant,
    onRoadmap: o.on_roadmap, highlighted: o.id === selectedOpp,
  }));

  const selected = opportunities.find((o) => o.id === selectedOpp) ?? null;

  function promote(oppId: string, quadrant: string) {
    const bucket: RoadmapBucket =
      quadrant === "quick_win" ? "30" : quadrant === "strategic_bet" ? "60" :
      quadrant === "risky_important" ? "90" : quadrant === "do_not_build" ? "not_recommended" : "later";
    start(async () => { await promoteOpportunity(engagementId, oppId, bucket); router.refresh(); });
  }
  function move(itemId: string, bucket: RoadmapBucket) {
    start(async () => { await moveRoadmapItem(engagementId, itemId, bucket); router.refresh(); });
  }
  function remove(itemId: string) {
    start(async () => { await removeRoadmapItem(engagementId, itemId); router.refresh(); });
  }

  const unplaced = opportunities.filter((o) => !o.on_roadmap);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="card p-5 pb-8">
          <div className="field-label mb-3">Opportunity landscape · {opportunities.length} scored</div>
          <Quadrant2x2 points={points} onSelect={setSelectedOpp} selectedId={selectedOpp ?? undefined} height={380} />
        </div>

        <div className="flex flex-col gap-4">
          <div className="card p-4">
            <div className="field-label mb-2">Selected</div>
            {selected ? (
              <div>
                <div className="font-medium">{selected.title}</div>
                <div className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{selected.department_name} · {selected.workflow_name}</div>
                <div className="mt-2 flex items-center gap-2">
                  <Pill color={QUADRANT_META[selected.quadrant].color} soft={QUADRANT_META[selected.quadrant].soft}>{QUADRANT_META[selected.quadrant].label}</Pill>
                  <span className="text-[11px] text-[var(--color-ink-muted)]">BV {selected.business_value_score} · Feas {selected.feasibility_score}</span>
                </div>
                {selected.hypothesis ? <p className="mt-2 text-xs text-[var(--color-ink-muted)]">{selected.hypothesis}</p> : null}
                <div className="mt-3">
                  {selected.on_roadmap ? (
                    <Pill color="var(--color-good)" soft="var(--color-good-soft)">● Already on roadmap</Pill>
                  ) : (
                    <Button size="sm" variant="primary" disabled={pending} onClick={() => promote(selected.id, selected.quadrant)}>Add to roadmap</Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--color-ink-muted)]">Click a point to inspect and place an opportunity.</p>
            )}
          </div>

          {unplaced.length > 0 ? (
            <div className="card p-4">
              <div className="field-label mb-2">Not yet placed · {unplaced.length}</div>
              <div className="flex flex-col gap-1.5">
                {unplaced.slice(0, 8).map((o) => (
                  <button key={o.id} onClick={() => setSelectedOpp(o.id)} className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs hover:bg-[var(--color-surface-2)]">
                    <span className="truncate">{o.title}</span>
                    <Pill color={QUADRANT_META[o.quadrant].color} soft={QUADRANT_META[o.quadrant].soft}>{QUADRANT_META[o.quadrant].label}</Pill>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Board */}
      <div>
        <div className="mb-3 field-label">Transformation roadmap</div>
        <div className="grid gap-3 lg:grid-cols-5">
          {ROADMAP_BUCKETS.map((b) => {
            const items = roadmap.filter((r) => r.bucket === b.key);
            return (
              <div key={b.key} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between px-1">
                  <span className="text-sm font-semibold">{b.label}</span>
                  <span className="text-[11px] text-[var(--color-ink-faint)]">{items.length}</span>
                </div>
                <div className="text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)] px-1 -mt-1.5">{b.blurb}</div>
                <div className="flex min-h-[80px] flex-col gap-2 rounded-lg border border-dashed border-[var(--color-border)] p-2">
                  {items.map((r) => (
                    <RoadmapCard key={r.id} engagementId={engagementId} item={r} onMove={move} onRemove={remove} pending={pending} />
                  ))}
                  {items.length === 0 ? <div className="py-3 text-center text-[11px] text-[var(--color-ink-faint)]">empty</div> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RoadmapCard({
  engagementId, item, onMove, onRemove, pending,
}: {
  engagementId: string;
  item: RoadmapItemDetail;
  onMove: (id: string, b: RoadmapBucket) => void;
  onRemove: (id: string) => void;
  pending: boolean;
}) {
  const router = useRouter();
  const q = item.quadrant_snapshot;
  const meta = q ? QUADRANT_META[q] : null;
  const title = item.opportunity?.title ?? item.what ?? "Untitled";
  const prdStatus = item.prd?.status;

  return (
    <div className="card p-3">
      <div className="text-sm font-medium leading-tight">{title}</div>
      <div className="mt-1 text-[11px] text-[var(--color-ink-muted)]">{item.department?.name ?? "—"}</div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {meta ? <Pill color={meta.color} soft={meta.soft}>{meta.label}</Pill> : null}
        {prdStatus ? (
          <Pill color="var(--color-accent)" soft="var(--color-accent-soft)">PRD: {prdStatus}</Pill>
        ) : null}
      </div>
      {item.expected_value ? <div className="mt-2 text-[11px] text-[var(--color-good)]">{item.expected_value}</div> : null}
      <div className="mt-3 flex items-center gap-1.5">
        <select
          className="input !py-1 !text-xs"
          value={item.bucket}
          onChange={(e) => onMove(item.id, e.target.value as RoadmapBucket)}
          disabled={pending}
        >
          {ROADMAP_BUCKETS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
        </select>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <button className="text-[11px] text-[var(--color-accent-ink)] hover:underline" onClick={() => router.push(`/e/${engagementId}/roadmap/${item.id}/prd`)}>
          {item.prd ? "Open PRD →" : "Build PRD →"}
        </button>
        <button className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-bad)]" onClick={() => onRemove(item.id)} disabled={pending}>remove</button>
      </div>
    </div>
  );
}
