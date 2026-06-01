import Link from "next/link";
import { getDepartments, getWorkflowsForEngagement } from "@/db/queries";
import { PageHeader } from "@/components/shell/PageHeader";
import { AddWorkflow } from "@/components/workflow/AddWorkflow";
import { Pill } from "@/components/ui/primitives";
import { PAIN_META, AUTOMATION_META } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function WorkflowsPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const [departments, workflows] = await Promise.all([
    getDepartments(engagementId),
    getWorkflowsForEngagement(engagementId),
  ]);

  const byDept = new Map<string, typeof workflows>();
  for (const w of workflows) {
    const list = byDept.get(w.department_id) ?? [];
    list.push(w);
    byDept.set(w.department_id, list);
  }

  return (
    <div className="px-8 py-8">
      <PageHeader
        eyebrow="Stage 3 · Onsite Workflow Discovery"
        title="Workflows & Opportunities"
        description="Every workflow becomes a structured object — the basis for scoring, roadmap, and PRDs. Loose notes are where transformation dies."
        actions={<AddWorkflow engagementId={engagementId} departments={departments.map((d) => ({ id: d.id, name: d.name }))} />}
      />

      <div className="flex flex-col gap-8">
        {departments.map((dept) => {
          const list = byDept.get(dept.id) ?? [];
          return (
            <section key={dept.id}>
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-sm font-semibold">{dept.name}</h2>
                <span className="text-xs text-[var(--color-ink-faint)]">{list.length} workflow{list.length === 1 ? "" : "s"}</span>
                {dept.bpo_involved ? <Pill color="var(--color-warn)" soft="var(--color-warn-soft)">BPO</Pill> : null}
              </div>
              {list.length === 0 ? (
                <div className="card p-4 text-sm text-[var(--color-ink-muted)]">No workflows captured for this department yet.</div>
              ) : (
                <div className="grid gap-2.5 md:grid-cols-2">
                  {list.map((w) => (
                    <Link key={w.id} href={`/e/${engagementId}/workflows/${w.id}`}>
                      <div className="card p-4 transition-colors hover:border-[var(--color-border-strong)]">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-medium">{w.name}</div>
                          {w.pain_level ? (
                            <Pill color={PAIN_META[w.pain_level].color}>{PAIN_META[w.pain_level].label} pain</Pill>
                          ) : null}
                        </div>
                        {w.business_purpose ? (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--color-ink-muted)]">{w.business_purpose}</p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-ink-muted)]">
                          {w.frequency ? <span>{w.frequency}</span> : null}
                          {w.automation_potential ? <span>Automation: {AUTOMATION_META[w.automation_potential].label}</span> : null}
                          <span className="text-[var(--color-accent-ink)]">{w.opportunity_count} opportunit{w.opportunity_count === 1 ? "y" : "ies"}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
        {departments.length === 0 ? (
          <div className="card p-6 text-sm text-[var(--color-ink-muted)]">No departments yet. Departments are captured in Stage 2 (Agency Intake).</div>
        ) : null}
      </div>
    </div>
  );
}
