"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parsePrdMarkdown } from "@/lib/prd/parse";
import { PRD_SECTIONS, type PrdSectionMap } from "@/lib/domain";
import type { Json, PrdStatus, PrdRow } from "@/lib/database.types";

/** Create an empty PRD shell for a roadmap item if none exists yet. */
export async function ensurePrd(engagementId: string, roadmapItemId: string, title: string) {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("prd").select("id").eq("roadmap_item_id", roadmapItemId).maybeSingle();
  if (existing) return { id: existing.id };
  const { data, error } = await supabase
    .from("prd").insert({ roadmap_item_id: roadmapItemId, title }).select("id").single();
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap/${roadmapItemId}/prd`);
  return { id: data.id };
}

/**
 * Persist a freshly-generated draft: store the raw markdown (audit/regenerate
 * source), the structured input snapshot, and the parsed section columns.
 */
export async function saveGeneratedPrd(
  engagementId: string,
  roadmapItemId: string,
  payload: { rawDraft: string; model: string; generationInput: Json },
) {
  const supabase = await createClient();
  const sections = parsePrdMarkdown(payload.rawDraft);

  const { data: existing } = await supabase
    .from("prd").select("id, version").eq("roadmap_item_id", roadmapItemId).maybeSingle();

  const record = {
    roadmap_item_id: roadmapItemId,
    ...sections,
    raw_draft: payload.rawDraft,
    generation_input: payload.generationInput,
    generated_by: payload.model,
    generated_at: new Date().toISOString(),
    edited_by_human: false,
    status: "draft" as PrdStatus,
  };

  if (existing) {
    const { error } = await supabase
      .from("prd").update({ ...record, version: (existing.version ?? 1) + 1 }).eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("prd").insert(record);
    if (error) return { error: error.message };
  }
  revalidatePath(`/e/${engagementId}/roadmap/${roadmapItemId}/prd`);
  return { ok: true };
}

const SECTION_KEYS = new Set(PRD_SECTIONS.map((s) => s.key as string));

/** Save a single human-edited section (debounced from the editor). */
export async function updatePrdSection(
  engagementId: string,
  roadmapItemId: string,
  prdId: string,
  key: keyof PrdSectionMap,
  value: string,
) {
  if (!SECTION_KEYS.has(key)) return { error: "Unknown section" };
  const supabase = await createClient();
  const patch: Partial<PrdRow> = { [key]: value, edited_by_human: true };
  const { error } = await supabase.from("prd").update(patch).eq("id", prdId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap/${roadmapItemId}/prd`);
  return { ok: true };
}

export async function updatePrdMeta(
  engagementId: string,
  roadmapItemId: string,
  prdId: string,
  values: { title?: string; status?: PrdStatus },
) {
  const supabase = await createClient();
  const { error } = await supabase.from("prd").update(values).eq("id", prdId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/roadmap/${roadmapItemId}/prd`);
  return { ok: true };
}
