"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { RoadmapBucket, RoadmapItemRow } from "@/lib/database.types";

/**
 * Promote a scored opportunity onto the roadmap. The quadrant is SNAPSHOTTED at
 * placement time (frozen even if scores later change), and department is
 * derived from the opportunity's workflow — the spine resolves the context.
 */
export async function promoteOpportunity(
  engagementId: string,
  opportunityId: string,
  bucket: RoadmapBucket = "later",
) {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("roadmap_item").select("id").eq("opportunity_id", opportunityId).maybeSingle();
  if (existing) return { id: existing.id, already: true };

  const { data: opp } = await supabase
    .from("opportunity_quadrant").select("id, title, hypothesis, quadrant, workflow_id").eq("id", opportunityId).maybeSingle();
  if (!opp) return { error: "Opportunity not found" };

  const { data: wf } = await supabase.from("workflow").select("id, department_id, name").eq("id", opp.workflow_id).maybeSingle();

  const { data, error } = await supabase
    .from("roadmap_item")
    .insert({
      opportunity_id: opportunityId,
      engagement_id: engagementId,
      bucket,
      quadrant_snapshot: opp.quadrant,
      what: opp.hypothesis ?? opp.title,
      department_id: wf?.department_id ?? null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap`);
  return { id: data.id };
}

export async function moveRoadmapItem(engagementId: string, itemId: string, bucket: RoadmapBucket) {
  const supabase = await createClient();
  const { error } = await supabase.from("roadmap_item").update({ bucket }).eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap`);
  return { ok: true };
}

export async function updateRoadmapItem(
  engagementId: string,
  itemId: string,
  values: Partial<Omit<RoadmapItemRow, "id" | "engagement_id" | "opportunity_id" | "created_at" | "updated_at">>,
) {
  const supabase = await createClient();
  const { error } = await supabase.from("roadmap_item").update(values).eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap/${itemId}/prd`);
  revalidatePath(`/e/${engagementId}/roadmap`);
  return { ok: true };
}

export async function removeRoadmapItem(engagementId: string, itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("roadmap_item").delete().eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap`);
  return { ok: true };
}
