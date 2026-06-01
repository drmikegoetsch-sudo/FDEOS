"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ScoreSliders } from "@/components/scoring/ScoreSliders";
import { Quadrant2x2, type PlotPoint } from "@/components/scoring/Quadrant2x2";
import { ScoreBar, Pill, Button } from "@/components/ui/primitives";
import { BUSINESS_VALUE_INPUTS, FEASIBILITY_INPUTS, QUADRANT_META } from "@/lib/domain";
import { scoreOpportunity } from "@/lib/scoring";
import { createOpportunity, updateOpportunity, deleteOpportunity } from "@/actions/opportunity";
import { promoteOpportunity } from "@/actions/roadmap";
import type { OpportunityQuadrantRow, RoadmapBucket } from "@/lib/database.types";

const SCORE_KEYS = [...BUSINESS_VALUE_INPUTS, ...FEASIBILITY_INPUTS].map((i) => i.key);

type Opp = OpportunityQuadrantRow & { on_roadmap?: boolean };

function suggestedBucket(quadrant: string): RoadmapBucket {
  if (quadrant === "quick_win") return "30";
  if (quadrant === "strategic_bet") return "60";
  if (quadrant === "risky_important") return "90";
  if (quadrant === "do_not_build") return "not_recommended";
  return "later";
}

export function OpportunityPanel({
  engagementId, workflowId, initial, roadmapHref,
}: {
  engagementId: string;
  workflowId: string;
  initial: Opp[];
  roadmapHref: string;
}) {
  const router = useRouter();
  const [opps, setOpps] = useState<Opp[]>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(initial[0]?.id ?? null);
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newHyp, setNewHyp] = useState("");

  const selected = opps.find((o) => o.id === selectedId) ?? null;

  const points: PlotPoint[] = opps.map((o) => {
    const s = scoreOpportunity(o);
    return {
      id: o.id, label: o.title, businessValue: s.business_value_score,
      feasibility: s.feasibility_score, quadrant: s.quadrant,
      highlighted: o.id === selectedId, onRoadmap: o.on_roadmap,
    };
  });

  function setScore(key: string, value: number) {
    if (!selected) return;
    const updated = { ...selected, [key]: value } as Opp;
    const recomputed = { ...updated, ...scoreOpportunity(updated) };
    setOpps((prev) => prev.map((o) => (o.id === selected.id ? recomputed : o)));
    startTransition(async () => {
      await updateOpportunity(engagementId, workflowId, selected.id, { [key]: value });
    });
  }

  function patchText(key: "title" | "hypothesis", value: string) {
    if (!selected) return;
    setOpps((prev) => prev.map((o) => (o.id === selected.id ? { ...o, [key]: value } : o)));
  }
  function saveText(key: "title" | "hypothesis", value: string) {
    if (!selected) return;
    startTransition(async () => {
      await updateOpportunity(engagementId, workflowId, selected.id, { [key]: value });
    });
  }

  function create() {
    if (!newTitle.trim()) return;
    startTransition(async () => {
      const res = await createOpportunity(engagementId, workflowId, { title: newTitle.trim(), hypothesis: newHyp.trim() || undefined });
      setCreating(false);
      setNewTitle("");
      setNewHyp("");
      if ("id" in res) router.refresh();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      await deleteOpportunity(engagementId, workflowId, id);
      setOpps((prev) => prev.filter((o) => o.id !== id));
      if (selectedId === id) setSelectedId(null);
    });
  }

  function promote(o: Opp) {
    const s = scoreOpportunity(o);
    startTransition(async () => {
      await promoteOpportunity(engagementId, o.id, suggestedBucket(s.quadrant));
      setOpps((prev) => prev.map((x) => (x.id === o.id ? { ...x, on_roadmap: true } : x)));
      router.refresh();
    });
  }

  const live = selected ? scoreOpportunity(selected) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_minmax(360px,420px)]">
      {/* LEFT: list + editor */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Opportunities</h2>
          <Button size="sm" variant="ghost" onClick={() => setCreating((v) => !v)}>+ New opportunity</Button>
        </div>

        {creating ? (
          <div className="card p-4">
            <div className="field-label mb-1">Title</div>
            <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Automated COI issuance agent" autoFocus />
            <div className="field-label mb-1 mt-3">Hypothesis</div>
            <textarea className="input min-h-[70px]" value={newHyp} onChange={(e) => setNewHyp(e.target.value)} placeholder="What we'd build and the value it unlocks" />
            <div className="mt-3 flex gap-2">
              <Button variant="primary" size="sm" onClick={create} disabled={pending || !newTitle.trim()}>Create</Button>
              <Button variant="ghost" size="sm" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        ) : null}

        {opps.length === 0 && !creating ? (
          <div className="card p-6 text-center text-sm text-[var(--color-ink-muted)]">
            No opportunities yet. Capture what could be built from this workflow.
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          {opps.map((o) => {
            const s = scoreOpportunity(o);
            const meta = QUADRANT_META[s.quadrant];
            const active = o.id === selectedId;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setSelectedId(o.id)}
                className="card p-3 text-left transition-colors"
                style={{ borderColor: active ? "var(--color-border-strong)" : undefined, background: active ? "var(--color-surface-2)" : undefined }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{o.title}</div>
                    {o.hypothesis ? <div className="mt-0.5 line-clamp-1 text-xs text-[var(--color-ink-muted)]">{o.hypothesis}</div> : null}
                  </div>
                  <Pill color={meta.color} soft={meta.soft}>{meta.label}</Pill>
                </div>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-[var(--color-ink-muted)]">
                  <span>BV <b className="tabular-nums text-[var(--color-ink)]">{s.business_value_score}</b></span>
                  <span>Feas <b className="tabular-nums text-[var(--color-ink)]">{s.feasibility_score}</b></span>
                  {o.on_roadmap ? <span className="text-[var(--color-good)]">● on roadmap</span> : null}
                </div>
              </button>
            );
          })}
        </div>

        {selected ? (
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="field-label">Editing</div>
              <div className="flex gap-2">
                {selected.on_roadmap ? (
                  <Button size="sm" variant="ghost" onClick={() => router.push(roadmapHref)}>View on roadmap →</Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={() => promote(selected)} disabled={pending}>Promote to roadmap</Button>
                )}
                <Button size="sm" variant="danger" onClick={() => remove(selected.id)} disabled={pending}>Delete</Button>
              </div>
            </div>
            <div className="field-label mb-1">Title</div>
            <input
              className="input"
              value={selected.title}
              onChange={(e) => patchText("title", e.target.value)}
              onBlur={(e) => saveText("title", e.target.value)}
            />
            <div className="field-label mb-1 mt-3">Hypothesis</div>
            <textarea
              className="input min-h-[70px]"
              value={selected.hypothesis ?? ""}
              onChange={(e) => patchText("hypothesis", e.target.value)}
              onBlur={(e) => saveText("hypothesis", e.target.value)}
            />

            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <ScoreSliders title="Business value" inputs={BUSINESS_VALUE_INPUTS} values={selected as never} onChange={setScore} accent="var(--color-good)" />
              <ScoreSliders title="Feasibility" inputs={FEASIBILITY_INPUTS} values={selected as never} onChange={setScore} accent="var(--color-accent)" />
            </div>
          </div>
        ) : null}
      </div>

      {/* RIGHT: live scores + 2x2 */}
      <div className="flex flex-col gap-4">
        <div className="card p-4">
          <div className="field-label mb-3">Live score{selected ? `: ${selected.title}` : ""}</div>
          {live ? (
            <div className="flex flex-col gap-3">
              <ScoreBar label="Business value" value={live.business_value_score} color="var(--color-good)" />
              <ScoreBar label="Feasibility" value={live.feasibility_score} color="var(--color-accent)" />
              <div className="flex items-center justify-between pt-1">
                <span className="field-label">Quadrant</span>
                <Pill color={QUADRANT_META[live.quadrant].color} soft={QUADRANT_META[live.quadrant].soft}>
                  {QUADRANT_META[live.quadrant].label}
                </Pill>
              </div>
              <p className="text-xs text-[var(--color-ink-muted)]">{QUADRANT_META[live.quadrant].blurb}</p>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-ink-muted)]">Select an opportunity to score it.</p>
          )}
        </div>

        <div className="card p-4 pb-7">
          <div className="field-label mb-3">This workflow&apos;s opportunities</div>
          <Quadrant2x2 points={points} onSelect={setSelectedId} selectedId={selectedId ?? undefined} height={300} />
        </div>
      </div>
    </div>
  );
}
