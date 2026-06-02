import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StageAccordion, type StageData } from "@/components/engagement/StageAccordion";
import { ProjectRetrospective } from "@/components/engagement/ProjectRetrospective";
import type { StageKey, StageStatus } from "@/lib/database.types";
import { STAGE_LABELS } from "@/lib/checklist";

export const dynamic = "force-dynamic";

const ORDER: StageKey[] = [
  "executive_alignment","intake_triage","workflow_discovery",
  "prioritization_roadmap","build_planning","release_adoption","value_realization",
];

export default async function EngagementPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const supabase = await createClient();

  const [stagesResult, engagementResult] = await Promise.all([
    supabase
      .from("engagement_stage")
      .select("stage, status, checklist, primary_output_ref, notes, completed_at")
      .eq("engagement_id", engagementId)
      .order("position"),
    supabase
      .from("engagement")
      .select("retrospective_notes")
      .eq("id", engagementId)
      .maybeSingle(),
  ]);

  const { data: stages, error } = stagesResult;
  if (error || !stages || stages.length === 0) notFound();

  const completed = stages.filter(s => s.status === "complete").length;
  const current = stages.find(s => s.status === "in_progress" || s.status === "blocked")
    ?? stages.find(s => s.status !== "complete");
  const pct = Math.round((completed / 7) * 100);

  const stageData: StageData[] = stages.map(s => ({
    stage: s.stage as StageKey,
    status: s.status as StageStatus,
    checklist: Array.isArray(s.checklist) ? s.checklist as never[] : [],
    primary_output_ref: s.primary_output_ref,
    notes: s.notes,
    completed_at: s.completed_at,
  }));

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto", padding: "2rem 1.5rem 7rem" }}>
      {/* Summary bar */}
      <div style={{
        background: "var(--color-surface)",
        border: "1.5px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "1.375rem 1.625rem",
        marginBottom: "1.5rem",
        boxShadow: "0 1px 6px var(--color-shadow)",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem" }}>
          <div>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--color-text-muted)", fontWeight: 500, marginBottom: "0.25rem" }}>
              {completed === 7 ? "All stages complete" : `Currently in Stage ${completed + 1} of 7`}
            </p>
            <h2 style={{
              margin: 0,
              fontFamily: "var(--font-sans)",
              fontSize: "1.25rem", fontWeight: 800,
              color: "var(--color-text)", lineHeight: 1.2, letterSpacing: "-0.02em",
            }}>
              {current
                ? STAGE_LABELS[current.stage as StageKey].name
                : <span style={{ color: "var(--color-electric-blue)" }}>Engagement complete</span>
              }
            </h2>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{
              fontFamily: "var(--font-sans)", fontSize: "1.75rem", fontWeight: 800,
              color: "var(--color-electric-blue)", lineHeight: 1, letterSpacing: "-0.03em",
            }}>
              {pct}%
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", fontWeight: 500, marginTop: "0.15rem" }}>complete</div>
          </div>
        </div>

        {/* Stage track */}
        <div style={{ display: "flex", gap: "4px", marginBottom: "0.5rem" }}>
          {ORDER.map(k => {
            const s = stages.find(st => st.stage === k);
            const active = s?.status === "in_progress" || s?.status === "blocked";
            return (
              <div key={k} style={{
                flex: 1, height: "5px", borderRadius: "3px",
                background: s?.status === "complete" ? "var(--color-electric-blue)" :
                            active ? "rgba(38,16,255,0.35)" : "var(--color-border)",
              }} />
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--color-text-faint)", fontWeight: 500 }}>
          <span>Executive Alignment</span>
          <span>Value Realization</span>
        </div>
      </div>

      <StageAccordion engagementId={engagementId} stages={stageData} />

      <ProjectRetrospective
        engagementId={engagementId}
        initialNotes={engagementResult.data?.retrospective_notes ?? ""}
      />
    </div>
  );
}
