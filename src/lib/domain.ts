/**
 * The methodology, encoded once. Every screen reads its vocabulary from here so
 * the app speaks Soter's language consistently: stages, scoring axes, quadrants.
 */
import type {
  StageKey, Quadrant, RoadmapBucket, StageStatus, PainLevel, AutomationPotential,
} from "@/lib/database.types";

// --- The seven stages ------------------------------------------------------
export interface StageDef {
  key: StageKey;
  position: number;
  shortLabel: string;
  label: string;
  goal: string;
  primaryOutput: string;
  exitCheck: string;
}

export const STAGES: StageDef[] = [
  {
    key: "executive_alignment", position: 1,
    shortLabel: "Align", label: "Executive Alignment",
    goal: "Confirm the business outcome and secure leadership agreement before discovery.",
    primaryOutput: "Executive Objective Document",
    exitCheck: "Soter and the client agree on success, scope, decision owners, and the outcomes the first phase must prove.",
  },
  {
    key: "intake_triage", position: 2,
    shortLabel: "Intake", label: "Agency Intake & Department Triage",
    goal: "Understand the shape of the agency well enough to prepare focused onsite discovery.",
    primaryOutput: "Business Operations Map",
    exitCheck: "We know who to interview onsite, what to cover, and which departments deserve attention first.",
  },
  {
    key: "workflow_discovery", position: 3,
    shortLabel: "Discover", label: "Onsite Workflow Discovery",
    goal: "Learn how the work actually happens from department leads and SMEs.",
    primaryOutput: "Department Workflow Notes",
    exitCheck: "We can explain how each priority workflow works today and where Soter could realistically improve it.",
  },
  {
    key: "prioritization_roadmap", position: 4,
    shortLabel: "Roadmap", label: "Documentation, Prioritization & Roadmap",
    goal: "Turn raw discovery into a usable transformation plan.",
    primaryOutput: "Transformation Roadmap",
    exitCheck: "Leadership can see what to build, why, expected value, order, and the risks and dependencies attached.",
  },
  {
    key: "build_planning", position: 5,
    shortLabel: "Spec", label: "Build Planning & Development Handoff",
    goal: "Turn priority opportunities into build-ready specs before development begins.",
    primaryOutput: "Product Requirements Documents",
    exitCheck: "The development team can build without rediscovering the workflow from scratch.",
  },
  {
    key: "release_adoption", position: 6,
    shortLabel: "Release", label: "Iterative Release, Training & Adoption",
    goal: "Release each completed work product with training and adoption support.",
    primaryOutput: "Department Release Package",
    exitCheck: "Released, users trained, adoption tracked, and feedback captured for improvement.",
  },
  {
    key: "value_realization", position: 7,
    shortLabel: "Value", label: "Value Realization & Expansion",
    goal: "Prove measurable business impact and decide where to expand next.",
    primaryOutput: "Monthly Executive Value Report",
    exitCheck: "Soter and the client can see value created, what's unproven, and what happens next.",
  },
];

export const STAGE_BY_KEY: Record<StageKey, StageDef> = Object.fromEntries(
  STAGES.map((s) => [s.key, s]),
) as Record<StageKey, StageDef>;

export const STAGE_STATUS_META: Record<StageStatus, { label: string; color: string }> = {
  not_started: { label: "Not started", color: "var(--color-ink-faint)" },
  in_progress: { label: "In progress", color: "var(--color-accent)" },
  blocked: { label: "Blocked", color: "var(--color-bad)" },
  complete: { label: "Complete", color: "var(--color-good)" },
};

// --- Scoring axes ----------------------------------------------------------
export interface ScoreInput {
  key: string;
  label: string;
  hint: string;
  /** When true, a HIGHER raw value is WORSE and is inverted (5 - x) at scoring. */
  invert?: boolean;
}

export const BUSINESS_VALUE_INPUTS: ScoreInput[] = [
  { key: "bv_cost_reduction", label: "Cost reduction", hint: "Direct operating-cost savings" },
  { key: "bv_hours_saved", label: "Hours saved", hint: "Internal labor hours returned" },
  { key: "bv_avoided_hires", label: "Avoided hires", hint: "Future headcount this prevents" },
  { key: "bv_bpo_spend_reduction", label: "BPO / vendor spend", hint: "Outsourcing spend reduced" },
  { key: "bv_risk_reduction", label: "Risk reduction", hint: "Compliance / E&O / operational risk" },
  { key: "bv_exec_priority", label: "Executive priority", hint: "Alignment to Stage-1 goals" },
  { key: "bv_client_experience", label: "Client experience", hint: "Impact on the client relationship" },
];

export const FEASIBILITY_INPUTS: ScoreInput[] = [
  { key: "fe_process_clarity", label: "Process clarity", hint: "How well we understand the workflow" },
  { key: "fe_data_availability", label: "Data availability", hint: "Is the needed data accessible" },
  { key: "fe_system_access", label: "System access", hint: "Can we reach the systems involved" },
  { key: "fe_integration_complexity", label: "Integration complexity", hint: "Higher = harder", invert: true },
  { key: "fe_change_mgmt_difficulty", label: "Change-mgmt difficulty", hint: "Higher = harder", invert: true },
  { key: "fe_compliance_risk", label: "Compliance risk", hint: "Higher = riskier", invert: true },
  { key: "fe_sme_availability", label: "SME availability", hint: "Access to subject-matter experts" },
  { key: "fe_build_complexity", label: "Build complexity", hint: "Higher = harder", invert: true },
];

export const ALL_SCORE_INPUTS = [...BUSINESS_VALUE_INPUTS, ...FEASIBILITY_INPUTS];

// --- Quadrants -------------------------------------------------------------
export const QUADRANT_META: Record<Quadrant, { label: string; color: string; soft: string; blurb: string }> = {
  quick_win: { label: "Quick win", color: "var(--color-good)", soft: "var(--color-good-soft)", blurb: "High value, high feasibility — build now." },
  strategic_bet: { label: "Strategic bet", color: "var(--color-strategic)", soft: "var(--color-strategic-soft)", blurb: "High value, lower feasibility — worth the investment." },
  risky_important: { label: "Risky but important", color: "var(--color-warn)", soft: "var(--color-warn-soft)", blurb: "Matters, but feasibility or risk needs work first." },
  defer: { label: "Defer", color: "var(--color-ink-muted)", soft: "var(--color-surface-2)", blurb: "Feasible but lower value — later." },
  do_not_build: { label: "Do not build", color: "var(--color-bad)", soft: "var(--color-bad-soft)", blurb: "Low value with high compliance risk — pass." },
};

export const ROADMAP_BUCKETS: { key: RoadmapBucket; label: string; blurb: string }[] = [
  { key: "30", label: "30-day", blurb: "Build now" },
  { key: "60", label: "60-day", blurb: "Next" },
  { key: "90", label: "90-day", blurb: "Soon after" },
  { key: "later", label: "Later phase", blurb: "Backlog" },
  { key: "not_recommended", label: "Not recommended", blurb: "Won't build" },
];

export const PAIN_META: Record<PainLevel, { label: string; color: string }> = {
  low: { label: "Low", color: "var(--color-ink-muted)" },
  medium: { label: "Medium", color: "var(--color-warn)" },
  high: { label: "High", color: "var(--color-bad)" },
  critical: { label: "Critical", color: "var(--color-bad)" },
};

export const AUTOMATION_META: Record<AutomationPotential, { label: string }> = {
  none: { label: "None" }, low: { label: "Low" }, medium: { label: "Medium" }, high: { label: "High" },
};

// --- The 14 PRD sections (the generation + edit contract) ------------------
export const PRD_SECTIONS: { key: keyof PrdSectionMap; heading: string }[] = [
  { key: "problem_statement", heading: "Problem Statement" },
  { key: "current_state", heading: "Current-State Workflow" },
  { key: "future_state", heading: "Future-State Workflow" },
  { key: "target_users", heading: "Target Users" },
  { key: "inputs", heading: "Required Inputs" },
  { key: "outputs", heading: "Required Outputs" },
  { key: "systems", heading: "Systems Involved" },
  { key: "approval_points", heading: "Approval Points" },
  { key: "exception_paths", heading: "Exception Paths" },
  { key: "mvp_scope", heading: "MVP Scope" },
  { key: "acceptance_criteria", heading: "Acceptance Criteria" },
  { key: "success_metrics", heading: "Success Metrics" },
  { key: "risks", heading: "Risks" },
  { key: "open_questions", heading: "Open Questions" },
];

export type PrdSectionMap = {
  problem_statement: string; current_state: string; future_state: string;
  target_users: string; inputs: string; outputs: string; systems: string;
  approval_points: string; exception_paths: string; mvp_scope: string;
  acceptance_criteria: string; success_metrics: string; risks: string; open_questions: string;
};
