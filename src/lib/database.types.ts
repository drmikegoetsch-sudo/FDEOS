/**
 * Hand-authored to match supabase/migrations/0001_init.sql.
 * Regenerate with `npm run gen:types` once the Supabase project is live to
 * keep this in lockstep with the schema.
 *
 * NOTE: rows are `type` aliases, not `interface`s — object-literal types
 * implicitly satisfy the library's `Row extends Record<string, unknown>`
 * constraint, whereas interfaces do not (which silently degrades results to
 * `never`). Keep them as `type`.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

// --- Enums -----------------------------------------------------------------
export type StageKey =
  | "executive_alignment"
  | "intake_triage"
  | "workflow_discovery"
  | "prioritization_roadmap"
  | "build_planning"
  | "release_adoption"
  | "value_realization";
export type StageStatus = "not_started" | "in_progress" | "blocked" | "complete";
export type EngagementStatus = "active" | "paused" | "complete" | "archived";
export type PainLevel = "low" | "medium" | "high" | "critical";
export type AutomationPotential = "none" | "low" | "medium" | "high";
export type RoadmapBucket = "30" | "60" | "90" | "later" | "not_recommended";
export type Quadrant = "quick_win" | "strategic_bet" | "risky_important" | "defer" | "do_not_build";
export type PrdStatus = "draft" | "in_review" | "approved" | "handed_off";
export type ArtifactKind =
  | "document" | "screenshot" | "recording" | "spreadsheet" | "diagram" | "link" | "other";
export type StakeholderRole =
  | "executive_sponsor" | "department_head" | "sme" | "it" | "bpo_lead" | "other";

type Timestamps = { created_at: string; updated_at: string };

// --- Row shapes ------------------------------------------------------------
export type ClientRow = Timestamps & {
  id: string; name: string; industry: string | null; notes: string | null;
};
export type EngagementRow = Timestamps & {
  id: string; client_id: string; name: string; status: EngagementStatus;
  transformation_thesis: string | null; started_on: string | null; target_end: string | null;
  logo_url: string | null; archived_at: string | null; retrospective_notes: string | null;
};
export type EngagementStageRow = Timestamps & {
  id: string; engagement_id: string; stage: StageKey; position: number;
  status: StageStatus; checklist: Json; exit_criteria: Json;
  primary_output_ref: string | null; notes: string | null; completed_at: string | null;
};
export type ExecutiveObjectiveRow = Timestamps & {
  id: string; engagement_id: string; title: string; description: string | null;
  exec_priority: number | null; success_metrics: Json; sort_order: number;
};
export type DepartmentRow = Timestamps & {
  id: string; engagement_id: string; name: string; purpose: string | null;
  serves_clients: string | null; triage_tier: number | null; intake_summary: string | null;
  systems: Json; bpo_involved: boolean; stage_status: string | null; sort_order: number;
};
export type StakeholderRow = Timestamps & {
  id: string; engagement_id: string; department_id: string | null; name: string;
  title: string | null; role: StakeholderRole; email: string | null; availability: string | null;
};
export type QuestionnaireResponseRow = Timestamps & {
  id: string; department_id: string; respondent_id: string | null; answers: Json;
  submitted_at: string | null;
};
export type WorkflowRow = Timestamps & {
  id: string; department_id: string; executive_objective_id: string | null; name: string;
  business_purpose: string | null; trigger: string | null; inputs: Json; systems_touched: Json;
  steps: Json; handoffs: Json; exceptions: Json; approval_points: Json; outputs: Json;
  current_owner: string | null; bpo_involvement: string | null; frequency: string | null;
  est_time_spent_hours: number | null; pain_level: PainLevel | null;
  automation_potential: AutomationPotential | null; risks: Json; sort_order: number;
};
export type ArtifactRow = Timestamps & {
  id: string; engagement_id: string; department_id: string | null; workflow_id: string | null;
  kind: ArtifactKind; title: string; url: string | null; notes: string | null;
};
export type OpportunityRow = Timestamps & {
  id: string; workflow_id: string; title: string; hypothesis: string | null; status: string;
  bv_cost_reduction: number | null; bv_hours_saved: number | null; bv_avoided_hires: number | null;
  bv_bpo_spend_reduction: number | null; bv_risk_reduction: number | null;
  bv_exec_priority: number | null; bv_client_experience: number | null;
  fe_process_clarity: number | null; fe_data_availability: number | null;
  fe_system_access: number | null; fe_integration_complexity: number | null;
  fe_change_mgmt_difficulty: number | null; fe_compliance_risk: number | null;
  fe_sme_availability: number | null; fe_build_complexity: number | null;
  score_weights: Json | null; sort_order: number;
};
export type OpportunityQuadrantRow = OpportunityRow & {
  business_value_score: number; feasibility_score: number; quadrant: Quadrant;
};
export type RoadmapItemRow = Timestamps & {
  id: string; opportunity_id: string; engagement_id: string; bucket: RoadmapBucket;
  quadrant_snapshot: Quadrant | null; what: string | null; why: string | null;
  expected_value: string | null; department_id: string | null; owner: string | null;
  dependencies: Json; risks: Json; complexity: string | null; release_plan: string | null;
  sort_order: number;
};
export type PrdRow = Timestamps & {
  id: string; roadmap_item_id: string; title: string; status: PrdStatus;
  problem_statement: string | null; current_state: string | null; future_state: string | null;
  target_users: string | null; inputs: string | null; outputs: string | null; systems: string | null;
  approval_points: string | null; exception_paths: string | null; mvp_scope: string | null;
  acceptance_criteria: string | null; success_metrics: string | null; risks: string | null;
  open_questions: string | null; generated_by: string | null; generation_input: Json | null;
  raw_draft: string | null; generated_at: string | null; edited_by_human: boolean; version: number;
};
export type ReleaseRow = Timestamps & {
  id: string; engagement_id: string; prd_id: string | null; department_id: string | null;
  name: string; release_notes: string | null; training_status: string | null;
  adoption_status: string | null; released_on: string | null;
};
export type TrainingPackageRow = Timestamps & {
  id: string; release_id: string; contents: Json; notes: string | null;
};
export type MetricRow = Timestamps & {
  id: string; engagement_id: string; executive_objective_id: string | null;
  roadmap_item_id: string | null; name: string; unit: string | null;
  baseline: number | null; target: number | null; current: number | null; as_of: string | null;
};
export type ExecutiveValueReportRow = Timestamps & {
  id: string; engagement_id: string; period_month: string; summary: string | null;
  metric_snapshot: Json | null; generated_at: string | null;
};
export type LaborType = "internal" | "outsourced" | "mixed";
export type WorkItemRow = Timestamps & {
  id: string; engagement_id: string; name: string; department_name: string | null;
  labor_type: LaborType; volume_per_month: number | null; time_per_item_minutes: number | null;
  annual_salary: number | null; outsourced_cost_per_item: number | null;
  notes: string | null; sort_order: number;
};

type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };
type View<Row> = { Row: Row; Relationships: [] };

export type Database = {
  public: {
    Tables: {
      client: Table<ClientRow>;
      engagement: Table<EngagementRow>;
      engagement_stage: Table<EngagementStageRow>;
      executive_objective: Table<ExecutiveObjectiveRow>;
      department: Table<DepartmentRow>;
      stakeholder: Table<StakeholderRow>;
      questionnaire_response: Table<QuestionnaireResponseRow>;
      workflow: Table<WorkflowRow>;
      artifact: Table<ArtifactRow>;
      opportunity: Table<OpportunityRow>;
      roadmap_item: Table<RoadmapItemRow>;
      prd: Table<PrdRow>;
      release: Table<ReleaseRow>;
      training_package: Table<TrainingPackageRow>;
      metric: Table<MetricRow>;
      executive_value_report: Table<ExecutiveValueReportRow>;
      work_item: Table<WorkItemRow>;
    };
    Views: {
      opportunity_scored: View<OpportunityQuadrantRow>;
      opportunity_quadrant: View<OpportunityQuadrantRow>;
    };
    Functions: { [_ in never]: never };
    Enums: {
      stage_key: StageKey; stage_status: StageStatus; engagement_status: EngagementStatus;
      pain_level: PainLevel; automation_potential: AutomationPotential;
      roadmap_bucket: RoadmapBucket; quadrant: Quadrant; prd_status: PrdStatus;
      artifact_kind: ArtifactKind; stakeholder_role: StakeholderRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
