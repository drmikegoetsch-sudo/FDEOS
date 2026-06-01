"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "engagement-files";

export async function renameEngagement(engagementId: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Name cannot be empty" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("engagement")
    .update({ name: trimmed })
    .eq("id", engagementId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}`);
  revalidatePath(`/e/${engagementId}/settings`);
  revalidatePath("/engagements");
  return { ok: true };
}

export async function archiveEngagement(engagementId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("engagement")
    .update({ status: "archived", archived_at: new Date().toISOString() })
    .eq("id", engagementId);
  if (error) return { error: error.message };
  revalidatePath("/engagements");
  redirect("/engagements");
}

export async function unarchiveEngagement(engagementId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("engagement")
    .update({ status: "active", archived_at: null })
    .eq("id", engagementId);
  if (error) return { error: error.message };
  revalidatePath(`/e/${engagementId}/settings`);
  revalidatePath("/engagements");
  return { ok: true };
}

export async function uploadEngagementLogo(
  engagementId: string,
  formData: FormData,
): Promise<{ error?: string; url?: string }> {
  const file = formData.get("logo") as File | null;
  if (!file || file.size === 0) return { error: "No file provided" };
  if (!file.type.startsWith("image/")) return { error: "Must be an image file" };
  if (file.size > 5 * 1024 * 1024) return { error: "Image must be under 5 MB" };

  const admin = createAdminClient();

  // Ensure bucket exists
  const { data: buckets } = await admin.storage.listBuckets();
  if (!buckets?.find((b) => b.name === BUCKET)) {
    await admin.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 50 * 1024 * 1024 });
  }

  const ext = file.name.split(".").pop() ?? "png";
  const path = `logos/${engagementId}/logo.${ext}`;
  const buf = await file.arrayBuffer();

  // Upsert so re-uploads replace the previous logo
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, buf, { contentType: file.type, upsert: true });
  if (uploadError) return { error: uploadError.message };

  const { data: { publicUrl } } = admin.storage.from(BUCKET).getPublicUrl(path);
  // Bust CDN cache by appending timestamp
  const url = `${publicUrl}?t=${Date.now()}`;

  const supabase = await createClient();
  const { error: dbError } = await supabase
    .from("engagement")
    .update({ logo_url: url })
    .eq("id", engagementId);
  if (dbError) return { error: dbError.message };

  revalidatePath(`/e/${engagementId}`);
  revalidatePath(`/e/${engagementId}/settings`);
  revalidatePath("/engagements");
  return { url };
}

export async function removeEngagementLogo(engagementId: string) {
  const supabase = await createClient();
  await supabase.from("engagement").update({ logo_url: null }).eq("id", engagementId);
  revalidatePath(`/e/${engagementId}/settings`);
  revalidatePath("/engagements");
  return { ok: true };
}
