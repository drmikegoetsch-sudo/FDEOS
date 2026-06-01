"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { OpportunityRow } from "@/lib/database.types";

const SCORE_KEYS = [
  "bv_cost_reduction", "bv_hours_saved", "bv_avoided_hires", "bv_bpo_spend_reduction",
  "bv_risk_reduction", "bv_exec_priority", "bv_client_experience",
  "fe_process_clarity", "fe_data_availability", "fe_system_access", "fe_integration_complexity",
  "fe_change_mgmt_difficulty", "fe_compliance_risk", "fe_sme_availability", "fe_build_complexity",
] as const;

type Writable = Partial<Omit<OpportunityRow, "id" | "workflow_id" | "created_at" | "updated_at">>;

function clampScores(values: Writable): Writable {
  const out: Writable = { ...values };
  for (const k of SCORE_KEYS) {
    const v = out[k];
    if (v === null || v === undefined) continue;
    out[k] = Math.max(0, Math.min(5, Math.round(Number(v)))) as never;
  }
  return out;
}

export async function createOpportunity(
  engagementId: string,
  workflowId: string,
  values: Writable & { title: string },
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("opportunity")
    .insert({ ...clampScores(values), workflow_id: workflowId })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/workflows/${workflowId}`);
  return { id: data.id };
}

export async function updateOpportunity(
  engagementId: string,
  workflowId: string,
  opportunityId: string,
  values: Writable,
) {
  const supabase = await createClient();
  const patch = clampScores(values);
  // Any scoring change marks the opportunity scored.
  if (SCORE_KEYS.some((k) => k in patch)) patch.status = patch.status ?? "scored";
  const { error } = await supabase.from("opportunity").update(patch).eq("id", opportunityId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/workflows/${workflowId}`);
  revalidatePath(`/e/${engagementId}/roadmap`);
  return { ok: true };
}

export async function deleteOpportunity(engagementId: string, workflowId: string, opportunityId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("opportunity").delete().eq("id", opportunityId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/workflows/${workflowId}`);
  return { ok: true };
}
