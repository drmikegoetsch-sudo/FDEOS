import { notFound } from "next/navigation";
import { getRoadmapItemDetail } from "@/db/queries";
import { SpineBreadcrumb } from "@/components/spine/SpineBreadcrumb";
import { PrdEditor } from "@/components/prd/PrdEditor";
import { Pill, Card } from "@/components/ui/primitives";
import { QUADRANT_META, ROADMAP_BUCKETS } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function PrdPage({
  params,
}: { params: Promise<{ engagementId: string; roadmapItemId: string }> }) {
  const { engagementId, roadmapItemId } = await params;
  const item = await getRoadmapItemDetail(roadmapItemId);
  if (!item) notFound();

  const base = `/e/${engagementId}`;
  const q = item.quadrant_snapshot;
  const bucket = ROADMAP_BUCKETS.find((b) => b.key === item.bucket);
  const title = item.opportunity?.title ?? item.what ?? "PRD";

  return (
    <div className="px-8 py-6">
      <SpineBreadcrumb
        nodes={[
          { label: "Department", value: item.department?.name ?? "—", href: `${base}/workflows` },
          { label: "Workflow", value: item.workflow?.name ?? "—", href: item.workflow ? `${base}/workflows/${item.workflow.id}` : undefined },
          { label: "Opportunity", value: item.opportunity?.title ?? "—", href: item.workflow ? `${base}/workflows/${item.workflow.id}` : undefined },
          { label: "Roadmap", value: bucket?.label ?? item.bucket, href: `${base}/roadmap` },
          { label: "PRD", value: "Build spec", active: true },
        ]}
      />

      <div className="mt-5 mb-6">
        <div className="text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">Stage 5 · Build Planning & Development Handoff</div>
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit p-4">
          <div className="field-label mb-3">From the spine</div>
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-[11px] text-[var(--color-ink-faint)]">Quadrant</dt>
              <dd className="mt-0.5">{q ? <Pill color={QUADRANT_META[q].color} soft={QUADRANT_META[q].soft}>{QUADRANT_META[q].label}</Pill> : "—"}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--color-ink-faint)]">Scores</dt>
              <dd className="mt-0.5 text-[var(--color-ink-muted)]">BV {item.opportunity?.business_value_score ?? "—"} · Feas {item.opportunity?.feasibility_score ?? "—"}</dd>
            </div>
            {item.expected_value ? (
              <div>
                <dt className="text-[11px] text-[var(--color-ink-faint)]">Expected value</dt>
                <dd className="mt-0.5 text-[var(--color-good)]">{item.expected_value}</dd>
              </div>
            ) : null}
            {item.opportunity?.hypothesis ? (
              <div>
                <dt className="text-[11px] text-[var(--color-ink-faint)]">Hypothesis</dt>
                <dd className="mt-0.5 text-[var(--color-ink-muted)]">{item.opportunity.hypothesis}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <div>
          <PrdEditor engagementId={engagementId} roadmapItemId={roadmapItemId} prd={item.prd} defaultTitle={title} />
        </div>
      </div>
    </div>
  );
}
