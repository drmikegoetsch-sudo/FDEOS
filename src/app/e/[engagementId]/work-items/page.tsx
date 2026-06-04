import { createClient } from "@/lib/supabase/server";
import { WorkItemsManager } from "@/components/engagement/WorkItemsManager";
import type { WorkItemRow } from "@/lib/database.types";

export const dynamic = "force-dynamic";

export default async function WorkItemsPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const supabase = await createClient();

  const { data: items } = await supabase
    .from("work_item")
    .select("*")
    .eq("engagement_id", engagementId)
    .order("sort_order")
    .order("created_at");

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "2rem 1.5rem 7rem" }}>
      <div style={{ marginBottom: "1.75rem" }}>
        <div style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--color-text-faint)", marginBottom: "0.375rem" }}>
          Unit Economics
        </div>
        <h1 style={{
          fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1.5rem",
          color: "var(--color-text)", letterSpacing: "-0.02em", margin: 0,
          lineHeight: 1.15,
        }}>
          Work Items
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem", margin: "0.375rem 0 0", lineHeight: 1.6, maxWidth: "560px" }}>
          Capture the cost baseline for each workflow discovered onsite. Internal labor uses a 1.4× loaded factor.
          These figures feed directly into Stage 4 ROI estimates and Stage 7 value tracking.
        </p>
      </div>

      <WorkItemsManager engagementId={engagementId} initialItems={(items ?? []) as WorkItemRow[]} />
    </div>
  );
}
