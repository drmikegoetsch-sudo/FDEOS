import Link from "next/link";
import { getDepartments, getWorkflowsForEngagement } from "@/db/queries";
import { PageHeader } from "@/components/shell/PageHeader";
import { Card, Pill } from "@/components/ui/primitives";
import { asStringList } from "@/lib/json";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const [departments, workflows] = await Promise.all([
    getDepartments(engagementId),
    getWorkflowsForEngagement(engagementId),
  ]);
  const wfCount = new Map<string, number>();
  workflows.forEach((w) => wfCount.set(w.department_id, (wfCount.get(w.department_id) ?? 0) + 1));

  return (
    <div className="px-8 py-8">
      <PageHeader
        eyebrow="Stage 2 · Agency Intake & Department Triage"
        title="Departments"
        description="Department profiles from intake. Read-only in v0 — full questionnaire and SME workspace are stubs."
      />
      <div className="grid gap-3 md:grid-cols-2">
        {departments.map((d) => (
          <Card key={d.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-base font-semibold">{d.name}</div>
                {d.triage_tier ? <div className="text-[11px] text-[var(--color-ink-faint)]">Triage tier {d.triage_tier}</div> : null}
              </div>
              <div className="flex gap-1.5">
                {d.bpo_involved ? <Pill color="var(--color-warn)" soft="var(--color-warn-soft)">BPO</Pill> : null}
                <Pill>{wfCount.get(d.id) ?? 0} workflows</Pill>
              </div>
            </div>
            {d.purpose ? <p className="mt-2 text-sm text-[var(--color-ink-muted)]">{d.purpose}</p> : null}
            {d.intake_summary ? (
              <p className="mt-2 text-xs text-[var(--color-ink-faint)]">{d.intake_summary}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {asStringList(d.systems).map((s, i) => <Pill key={i}>{s}</Pill>)}
            </div>
            {d.stage_status ? (
              <div className="mt-3 text-[11px] text-[var(--color-good)]">{d.stage_status}</div>
            ) : null}
            <Link href={`/e/${engagementId}/workflows`} className="mt-3 inline-block text-xs text-[var(--color-accent-ink)] hover:underline">
              View workflows →
            </Link>
          </Card>
        ))}
        {departments.length === 0 ? (
          <Card className="p-6 text-sm text-[var(--color-ink-muted)]">No departments captured yet.</Card>
        ) : null}
      </div>
    </div>
  );
}
