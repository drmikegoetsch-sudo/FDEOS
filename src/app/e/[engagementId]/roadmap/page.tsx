import { getOpportunitiesForEngagement, getRoadmap } from "@/db/queries";
import { PageHeader } from "@/components/shell/PageHeader";
import { RoadmapWorkspace } from "@/components/roadmap/RoadmapWorkspace";

export const dynamic = "force-dynamic";

export default async function RoadmapPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const [opportunities, roadmap] = await Promise.all([
    getOpportunitiesForEngagement(engagementId),
    getRoadmap(engagementId),
  ]);

  const scored = opportunities.filter(
    (o) => o.business_value_score > 0 || o.feasibility_score > 0,
  );

  return (
    <div className="px-8 py-8">
      <PageHeader
        eyebrow="Stage 4 · Documentation, Prioritization & Roadmap"
        title="Roadmap & PRDs"
        description="The 2×2 turns scored opportunities into a decision. Place them into 30/60/90 and build a PRD from each — the spine carries discovery straight into the spec."
      />
      <RoadmapWorkspace engagementId={engagementId} opportunities={scored} roadmap={roadmap} />
    </div>
  );
}
