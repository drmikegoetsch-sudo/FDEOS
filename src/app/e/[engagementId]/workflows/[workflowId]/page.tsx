import { notFound } from "next/navigation";
import { getWorkflowDetail } from "@/db/queries";
import { SpineBreadcrumb } from "@/components/spine/SpineBreadcrumb";
import { WorkflowFields } from "@/components/workflow/WorkflowFields";
import { OpportunityPanel } from "@/components/workflow/OpportunityPanel";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function WorkflowPage({
  params,
}: { params: Promise<{ engagementId: string; workflowId: string }> }) {
  const { engagementId, workflowId } = await params;
  const wf = await getWorkflowDetail(workflowId);
  if (!wf) notFound();

  const base = `/e/${engagementId}`;

  return (
    <div className="px-8 py-6">
      <SpineBreadcrumb
        nodes={[
          wf.objective ? { label: "Objective", value: wf.objective.title, href: `${base}/dashboard` } : { label: "Objective", value: "—" },
          { label: "Department", value: wf.department?.name ?? "—", href: `${base}/workflows` },
          { label: "Workflow", value: wf.name, active: true },
        ]}
      />

      <div className="mt-5 mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">Workflow · current state</div>
          <h1 className="text-xl font-semibold">{wf.name}</h1>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)]">
        <Card className="p-6">
          <div className="field-label mb-4">Discovery — how the work happens today</div>
          <WorkflowFields engagementId={engagementId} workflow={wf} />
        </Card>

        <section>
          <OpportunityPanel
            engagementId={engagementId}
            workflowId={wf.id}
            initial={wf.opportunities}
            roadmapHref={`${base}/roadmap`}
          />
        </section>
      </div>
    </div>
  );
}
