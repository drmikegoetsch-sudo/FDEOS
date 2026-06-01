import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAnthropic } from "@/lib/anthropic";
import { PRD_MODEL } from "@/lib/env";
import { PRD_SYSTEM_PROMPT, buildPrdUserMessage, type PrdGenerationInput } from "@/lib/prd/buildPrompt";
import { parsePrdMarkdown } from "@/lib/prd/parse";
import type { Json } from "@/lib/database.types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Load the full derivation chain server-side. The client never sees or shapes this. */
async function loadGenerationInput(roadmapItemId: string): Promise<PrdGenerationInput | null> {
  const db = createAdminClient();

  const { data: item } = await db.from("roadmap_item").select("*").eq("id", roadmapItemId).maybeSingle();
  if (!item) return null;

  const { data: opp } = await db.from("opportunity_quadrant").select("*").eq("id", item.opportunity_id).maybeSingle();
  if (!opp) return null;

  const { data: wf } = await db.from("workflow").select("*").eq("id", opp.workflow_id).maybeSingle();
  if (!wf) return null;

  const [{ data: dept }, { data: eng }] = await Promise.all([
    db.from("department").select("name,purpose").eq("id", wf.department_id).maybeSingle(),
    db.from("engagement").select("name,transformation_thesis").eq("id", item.engagement_id).maybeSingle(),
  ]);

  let objective = null;
  if (wf.executive_objective_id) {
    const { data } = await db.from("executive_objective").select("title,description").eq("id", wf.executive_objective_id).maybeSingle();
    objective = data ? { title: data.title, description: data.description } : null;
  }

  return {
    engagement: { name: eng?.name ?? "Engagement", thesis: eng?.transformation_thesis ?? null },
    objective,
    department: dept ? { name: dept.name, purpose: dept.purpose } : null,
    workflow: {
      name: wf.name, business_purpose: wf.business_purpose, trigger: wf.trigger,
      inputs: wf.inputs, systems_touched: wf.systems_touched, steps: wf.steps, handoffs: wf.handoffs,
      exceptions: wf.exceptions, approval_points: wf.approval_points, outputs: wf.outputs,
      current_owner: wf.current_owner, bpo_involvement: wf.bpo_involvement, frequency: wf.frequency,
      est_time_spent_hours: wf.est_time_spent_hours, pain_level: wf.pain_level,
      automation_potential: wf.automation_potential, risks: wf.risks,
    },
    opportunity: {
      title: opp.title, hypothesis: opp.hypothesis,
      business_value_score: opp.business_value_score, feasibility_score: opp.feasibility_score, quadrant: opp.quadrant,
    },
    roadmapItem: {
      bucket: item.bucket, what: item.what, why: item.why, expected_value: item.expected_value,
      dependencies: item.dependencies, risks: item.risks, complexity: item.complexity, release_plan: item.release_plan,
    },
  };
}

async function persistPrd(
  roadmapItemId: string, engagementId: string, rawDraft: string, input: PrdGenerationInput,
) {
  const db = createAdminClient();
  const sections = parsePrdMarkdown(rawDraft);
  const { data: existing } = await db.from("prd").select("id, version").eq("roadmap_item_id", roadmapItemId).maybeSingle();
  const record = {
    roadmap_item_id: roadmapItemId,
    ...sections,
    raw_draft: rawDraft,
    generation_input: input as unknown as Json,
    generated_by: PRD_MODEL,
    generated_at: new Date().toISOString(),
    edited_by_human: false,
    status: "draft" as const,
  };
  if (existing) {
    await db.from("prd").update({ ...record, version: (existing.version ?? 1) + 1 }).eq("id", existing.id);
  } else {
    await db.from("prd").insert(record);
  }
  revalidatePath(`/e/${engagementId}/roadmap/${roadmapItemId}/prd`);
}

export async function POST(req: NextRequest) {
  let body: { engagementId?: string; roadmapItemId?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  const { engagementId, roadmapItemId } = body;
  if (!engagementId || !roadmapItemId) return new Response("Missing ids", { status: 400 });

  let input: PrdGenerationInput | null;
  try {
    input = await loadGenerationInput(roadmapItemId);
  } catch (e) {
    return new Response(`Failed to load context: ${e instanceof Error ? e.message : e}`, { status: 500 });
  }
  if (!input) return new Response("Roadmap item, opportunity, or workflow not found", { status: 404 });

  let anthropic;
  try {
    anthropic = getAnthropic();
  } catch {
    return new Response("ANTHROPIC_API_KEY is not configured. Add it to .env.local and restart.", { status: 503 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let full = "";
      try {
        const ms = anthropic.messages.stream({
          model: PRD_MODEL,
          max_tokens: 4096,
          system: [
            { type: "text", text: PRD_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
          ],
          messages: [{ role: "user", content: buildPrdUserMessage(input!) }],
        });
        for await (const event of ms) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            full += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        await persistPrd(roadmapItemId, engagementId, full, input!);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        controller.enqueue(encoder.encode(`\n\n[generation error: ${msg}]`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
