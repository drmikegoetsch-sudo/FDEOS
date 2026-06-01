import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  EngagementListItem, EngagementWithClient, WorkflowDetail, OpportunityWithContext,
  RoadmapItemDetail, EngagementOverview,
} from "@/lib/types";
import type {
  DepartmentRow, EngagementStageRow, ExecutiveObjectiveRow, WorkflowRow,
  OpportunityQuadrantRow, RoadmapItemRow,
} from "@/lib/database.types";

// --- Engagements -----------------------------------------------------------
export async function listEngagements(): Promise<EngagementListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("engagement")
    .select("*, client:client(id,name,industry), stages:engagement_stage(stage,status)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as EngagementListItem[];
}

export async function getEngagement(id: string): Promise<EngagementWithClient | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("engagement")
    .select("*, client:client(id,name,industry)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as EngagementWithClient) ?? null;
}

export async function getStages(engagementId: string): Promise<EngagementStageRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("engagement_stage")
    .select("*")
    .eq("engagement_id", engagementId)
    .order("position");
  if (error) throw error;
  return data ?? [];
}

export async function getObjectives(engagementId: string): Promise<ExecutiveObjectiveRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("executive_objective")
    .select("*")
    .eq("engagement_id", engagementId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getDepartments(engagementId: string): Promise<DepartmentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("department")
    .select("*")
    .eq("engagement_id", engagementId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

// --- Workflows -------------------------------------------------------------
/** Workflow ids for an engagement, resolved via departments (the spine). */
async function workflowIdsForEngagement(engagementId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data: depts } = await supabase.from("department").select("id").eq("engagement_id", engagementId);
  const deptIds = (depts ?? []).map((d) => d.id);
  if (deptIds.length === 0) return [];
  const { data: wfs } = await supabase.from("workflow").select("id").in("department_id", deptIds);
  return (wfs ?? []).map((w) => w.id);
}

export async function getWorkflowsForEngagement(
  engagementId: string,
): Promise<(WorkflowRow & { department_name: string; opportunity_count: number })[]> {
  const supabase = await createClient();
  const depts = await getDepartments(engagementId);
  const deptName = new Map(depts.map((d) => [d.id, d.name]));
  if (depts.length === 0) return [];
  const { data: wfs, error } = await supabase
    .from("workflow")
    .select("*")
    .in("department_id", depts.map((d) => d.id))
    .order("sort_order");
  if (error) throw error;
  const wfList = wfs ?? [];
  const { data: opps } = await supabase
    .from("opportunity")
    .select("id, workflow_id")
    .in("workflow_id", wfList.map((w) => w.id).length ? wfList.map((w) => w.id) : ["__none__"]);
  const oppCount = new Map<string, number>();
  (opps ?? []).forEach((o) => oppCount.set(o.workflow_id, (oppCount.get(o.workflow_id) ?? 0) + 1));
  return wfList.map((w) => ({
    ...w,
    department_name: deptName.get(w.department_id) ?? "—",
    opportunity_count: oppCount.get(w.id) ?? 0,
  }));
}

export async function getWorkflowDetail(workflowId: string): Promise<WorkflowDetail | null> {
  const supabase = await createClient();
  const { data: wf, error } = await supabase.from("workflow").select("*").eq("id", workflowId).maybeSingle();
  if (error) throw error;
  if (!wf) return null;

  const [{ data: dept }, { data: opps }, { data: artifacts }] = await Promise.all([
    supabase.from("department").select("id,name,engagement_id").eq("id", wf.department_id).maybeSingle(),
    supabase.from("opportunity_quadrant").select("*").eq("workflow_id", workflowId).order("sort_order"),
    supabase.from("artifact").select("*").eq("workflow_id", workflowId).order("created_at"),
  ]);

  let objective = null;
  if (wf.executive_objective_id) {
    const { data } = await supabase.from("executive_objective").select("id,title").eq("id", wf.executive_objective_id).maybeSingle();
    objective = data ?? null;
  }

  const oppList = (opps ?? []) as OpportunityQuadrantRow[];
  let onRoadmap = new Set<string>();
  if (oppList.length) {
    const { data: rm } = await supabase
      .from("roadmap_item").select("opportunity_id").in("opportunity_id", oppList.map((o) => o.id));
    onRoadmap = new Set((rm ?? []).map((r) => r.opportunity_id));
  }

  return {
    ...wf,
    department: dept ?? null,
    objective,
    opportunities: oppList.map((o) => ({ ...o, on_roadmap: onRoadmap.has(o.id) })),
    artifacts: artifacts ?? [],
  };
}

// --- Opportunities (engagement-wide, for the 2x2) --------------------------
export async function getOpportunitiesForEngagement(engagementId: string): Promise<OpportunityWithContext[]> {
  const supabase = await createClient();
  const depts = await getDepartments(engagementId);
  if (depts.length === 0) return [];
  const deptName = new Map(depts.map((d) => [d.id, d.name]));
  const { data: wfs } = await supabase
    .from("workflow").select("id,name,department_id").in("department_id", depts.map((d) => d.id));
  const wfList = wfs ?? [];
  if (wfList.length === 0) return [];
  const wfMap = new Map(wfList.map((w) => [w.id, w]));

  const { data: opps, error } = await supabase
    .from("opportunity_quadrant").select("*").in("workflow_id", wfList.map((w) => w.id));
  if (error) throw error;

  const { data: roadmap } = await supabase
    .from("roadmap_item").select("opportunity_id").eq("engagement_id", engagementId);
  const onRoadmap = new Set((roadmap ?? []).map((r) => r.opportunity_id));

  return (opps ?? []).map((o) => {
    const wf = wfMap.get(o.workflow_id);
    return {
      ...(o as OpportunityQuadrantRow),
      workflow_name: wf?.name ?? "—",
      department_id: wf?.department_id ?? "",
      department_name: wf ? (deptName.get(wf.department_id) ?? "—") : "—",
      on_roadmap: onRoadmap.has(o.id),
    };
  });
}

// --- Roadmap ---------------------------------------------------------------
export async function getRoadmap(engagementId: string): Promise<RoadmapItemDetail[]> {
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("roadmap_item").select("*").eq("engagement_id", engagementId).order("sort_order");
  if (error) throw error;
  const list = items ?? [];
  return Promise.all(list.map((i) => hydrateRoadmapItem(i)));
}

export async function getRoadmapItemDetail(id: string): Promise<RoadmapItemDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("roadmap_item").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return hydrateRoadmapItem(data);
}

async function hydrateRoadmapItem(item: RoadmapItemRow): Promise<RoadmapItemDetail> {
  const supabase = await createClient();
  const { data: opp } = await supabase.from("opportunity_quadrant").select("*").eq("id", item.opportunity_id).maybeSingle();
  let workflow = null;
  if (opp) {
    const { data: wf } = await supabase.from("workflow").select("id,name").eq("id", opp.workflow_id).maybeSingle();
    workflow = wf ?? null;
  }
  let department = null;
  if (item.department_id) {
    const { data: dep } = await supabase.from("department").select("id,name").eq("id", item.department_id).maybeSingle();
    department = dep ?? null;
  }
  const { data: prd } = await supabase.from("prd").select("*").eq("roadmap_item_id", item.id).maybeSingle();
  return {
    ...item,
    opportunity: (opp as OpportunityQuadrantRow) ?? null,
    workflow,
    department,
    prd: prd ?? null,
  };
}

// --- Dashboard overview ----------------------------------------------------
export async function getEngagementOverview(engagementId: string): Promise<EngagementOverview> {
  const supabase = await createClient();
  const wfIds = await workflowIdsForEngagement(engagementId);
  const safe = wfIds.length ? wfIds : ["__none__"];

  const [departments, workflows, opps, scored, roadmap, prds, releases] = await Promise.all([
    supabase.from("department").select("id", { count: "exact", head: true }).eq("engagement_id", engagementId),
    Promise.resolve({ count: wfIds.length }),
    supabase.from("opportunity").select("id", { count: "exact", head: true }).in("workflow_id", safe),
    supabase.from("opportunity").select("id", { count: "exact", head: true }).in("workflow_id", safe).eq("status", "scored"),
    supabase.from("roadmap_item").select("id", { count: "exact", head: true }).eq("engagement_id", engagementId),
    supabase.from("prd").select("id, roadmap_item:roadmap_item!inner(engagement_id)", { count: "exact", head: true }).eq("roadmap_item.engagement_id", engagementId),
    supabase.from("release").select("id", { count: "exact", head: true }).eq("engagement_id", engagementId),
  ]);

  return {
    departments: departments.count ?? 0,
    workflows: workflows.count ?? 0,
    opportunities: opps.count ?? 0,
    scoredOpportunities: scored.count ?? 0,
    roadmapItems: roadmap.count ?? 0,
    prds: prds.count ?? 0,
    releases: releases.count ?? 0,
    estimatedValueNote: null,
  };
}
