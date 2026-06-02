"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StageKey } from "@/lib/database.types";
import type { ChecklistItemState, ChecklistFile } from "@/lib/checklist";

const BUCKET = "engagement-files";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function getChecklist(
  supabase: Awaited<ReturnType<typeof createClient>>,
  engagementId: string,
  stage: StageKey,
): Promise<ChecklistItemState[]> {
  const { data: row } = await supabase
    .from("engagement_stage")
    .select("checklist")
    .eq("engagement_id", engagementId)
    .eq("stage", stage)
    .maybeSingle();
  return Array.isArray(row?.checklist)
    ? (row.checklist as unknown as ChecklistItemState[])
    : [];
}

async function saveChecklist(
  supabase: Awaited<ReturnType<typeof createClient>>,
  engagementId: string,
  stage: StageKey,
  items: ChecklistItemState[],
) {
  await supabase
    .from("engagement_stage")
    .update({ checklist: items as unknown as never })
    .eq("engagement_id", engagementId)
    .eq("stage", stage);
}

async function ensureBucket() {
  const admin = createAdminClient();
  const { data: buckets } = await admin.storage.listBuckets();
  if (!buckets?.find((b) => b.name === BUCKET)) {
    await admin.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 50 * 1024 * 1024, // 50 MB
    });
  }
}

// ---------------------------------------------------------------------------
// Engagement create
// ---------------------------------------------------------------------------

export async function createEngagement(formData: FormData) {
  const company = (formData.get("company") as string | null)?.trim();
  if (!company) return;

  const supabase = await createClient();

  const { data: client, error: ce } = await supabase
    .from("client")
    .insert({ name: company })
    .select("id")
    .single();
  if (ce || !client) return;

  const { data: eng, error: ee } = await supabase
    .from("engagement")
    .insert({ client_id: client.id, name: `${company} Transformation`, status: "active" })
    .select("id")
    .single();
  if (ee || !eng) return;

  redirect(`/e/${eng.id}`);
}

// ---------------------------------------------------------------------------
// Checklist item toggle + notes
// ---------------------------------------------------------------------------

export async function toggleChecklistItem(
  engagementId: string,
  stage: StageKey,
  itemId: string,
  done: boolean,
) {
  const supabase = await createClient();
  const existing = await getChecklist(supabase, engagementId, stage);

  const idx = existing.findIndex((i) => i.id === itemId);
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], done };
  } else {
    existing.push({ id: itemId, done });
  }

  const anyDone = existing.some((i) => i.done);
  const { data: stageRow } = await supabase
    .from("engagement_stage")
    .select("status")
    .eq("engagement_id", engagementId)
    .eq("stage", stage)
    .maybeSingle();

  const currentStatus = stageRow?.status;
  const newStatus =
    currentStatus === "complete" ? "complete" : anyDone ? "in_progress" : "not_started";

  await supabase
    .from("engagement_stage")
    .update({ checklist: existing as unknown as never, status: newStatus })
    .eq("engagement_id", engagementId)
    .eq("stage", stage);

  revalidatePath(`/e/${engagementId}`);
}

export async function saveItemNote(
  engagementId: string,
  stage: StageKey,
  itemId: string,
  notes: string,
) {
  const supabase = await createClient();
  const existing = await getChecklist(supabase, engagementId, stage);

  const idx = existing.findIndex((i) => i.id === itemId);
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], notes };
  } else {
    existing.push({ id: itemId, done: false, notes });
  }

  await saveChecklist(supabase, engagementId, stage, existing);
  revalidatePath(`/e/${engagementId}`);
}

// ---------------------------------------------------------------------------
// File upload / remove
// ---------------------------------------------------------------------------

export async function uploadChecklistFile(
  engagementId: string,
  stage: StageKey,
  itemId: string,
  formData: FormData,
): Promise<{ error?: string; file?: ChecklistFile }> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return { error: "No file provided" };

  await ensureBucket();

  const admin = createAdminClient();
  // Sanitise filename: keep extension, replace unsafe chars
  const ext = file.name.split(".").pop() ?? "";
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const path = `${engagementId}/${stage}/${itemId}/${Date.now()}_${safe}`;

  const arrayBuf = await file.arrayBuffer();
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, arrayBuf, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) return { error: uploadError.message };

  const { data: { publicUrl } } = admin.storage.from(BUCKET).getPublicUrl(path);

  const fileRef: ChecklistFile = {
    name: file.name,
    url: publicUrl,
    size: file.size,
    type: file.type || ext,
    uploadedAt: new Date().toISOString(),
  };

  // Persist to checklist item
  const supabase = await createClient();
  const existing = await getChecklist(supabase, engagementId, stage);
  const idx = existing.findIndex((i) => i.id === itemId);
  if (idx >= 0) {
    existing[idx] = { ...existing[idx], files: [...(existing[idx].files ?? []), fileRef] };
  } else {
    existing.push({ id: itemId, done: false, files: [fileRef] });
  }
  await saveChecklist(supabase, engagementId, stage, existing);
  revalidatePath(`/e/${engagementId}`);
  return { file: fileRef };
}

export async function removeChecklistFile(
  engagementId: string,
  stage: StageKey,
  itemId: string,
  fileUrl: string,
) {
  const supabase = await createClient();
  const existing = await getChecklist(supabase, engagementId, stage);

  const idx = existing.findIndex((i) => i.id === itemId);
  if (idx >= 0) {
    existing[idx] = {
      ...existing[idx],
      files: (existing[idx].files ?? []).filter((f) => f.url !== fileUrl),
    };
    await saveChecklist(supabase, engagementId, stage, existing);
  }

  // Best-effort delete from storage
  try {
    const admin = createAdminClient();
    const urlObj = new URL(fileUrl);
    // Path is everything after /object/public/engagement-files/
    const marker = `/object/public/${BUCKET}/`;
    const storagePath = urlObj.pathname.slice(urlObj.pathname.indexOf(marker) + marker.length);
    if (storagePath) await admin.storage.from(BUCKET).remove([storagePath]);
  } catch { /* ignore storage cleanup errors */ }

  revalidatePath(`/e/${engagementId}`);
}

// ---------------------------------------------------------------------------
// Stage lifecycle
// ---------------------------------------------------------------------------

export async function saveStageOutput(engagementId: string, stage: StageKey, output: string) {
  const supabase = await createClient();
  await supabase
    .from("engagement_stage")
    .update({ primary_output_ref: output })
    .eq("engagement_id", engagementId)
    .eq("stage", stage);
  revalidatePath(`/e/${engagementId}`);
}

export async function markStageComplete(engagementId: string, stage: StageKey) {
  const supabase = await createClient();
  await supabase
    .from("engagement_stage")
    .update({ status: "complete", completed_at: new Date().toISOString() })
    .eq("engagement_id", engagementId)
    .eq("stage", stage);
  revalidatePath(`/e/${engagementId}`);
}

export async function reopenStage(engagementId: string, stage: StageKey) {
  const supabase = await createClient();
  await supabase
    .from("engagement_stage")
    .update({ status: "in_progress", completed_at: null })
    .eq("engagement_id", engagementId)
    .eq("stage", stage);
  revalidatePath(`/e/${engagementId}`);
}

// ---------------------------------------------------------------------------
// Retrospective
// ---------------------------------------------------------------------------

export async function saveRetrospectiveNotes(engagementId: string, notes: string) {
  const supabase = await createClient();
  await supabase
    .from("engagement")
    .update({ retrospective_notes: notes })
    .eq("id", engagementId);
  revalidatePath(`/e/${engagementId}`);
}
