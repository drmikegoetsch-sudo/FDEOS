"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { WorkflowRow } from "@/lib/database.types";

type WorkflowWritable = Partial<Omit<WorkflowRow, "id" | "created_at" | "updated_at">>;

export async function createWorkflow(
  engagementId: string,
  departmentId: string,
  values: WorkflowWritable & { name: string },
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workflow")
    .insert({ ...values, department_id: departmentId })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/workflows`);
  return { id: data.id };
}

export async function updateWorkflow(
  engagementId: string,
  workflowId: string,
  values: WorkflowWritable,
) {
  const supabase = await createClient();
  const { error } = await supabase.from("workflow").update(values).eq("id", workflowId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/workflows/${workflowId}`);
  revalidatePath(`/e/${engagementId}/workflows`);
  return { ok: true };
}
