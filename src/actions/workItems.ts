"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LaborType, WorkItemRow } from "@/lib/database.types";

type Writable = Partial<Omit<WorkItemRow, "id" | "engagement_id" | "created_at" | "updated_at">>;

export async function createWorkItem(engagementId: string, values: Writable & { name: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_item")
    .insert({ ...values, engagement_id: engagementId })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/work-items`);
  return { id: data.id };
}

export async function updateWorkItem(
  engagementId: string,
  itemId: string,
  values: Writable,
) {
  const supabase = await createClient();
  const { error } = await supabase.from("work_item").update(values).eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/work-items`);
  return { ok: true };
}

export async function deleteWorkItem(engagementId: string, itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("work_item").delete().eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/work-items`);
  return { ok: true };
}
