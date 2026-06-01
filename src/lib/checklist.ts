import type { StageKey } from "@/lib/database.types";

export interface ChecklistFile {
  name: string;
  url: string;
  size?: number;
  type?: string;
  uploadedAt?: string;
}

export interface ChecklistItemState {
  id: string;
  done: boolean;
  notes?: string;
  files?: ChecklistFile[];
}

export interface ChecklistItemDef {
  id: string;
  text: string;
}

export interface ChecklistGroup {
  label: string;
  items: ChecklistItemDef[];
}

// ---------------------------------------------------------------------------
// Stage metadata
// ---------------------------------------------------------------------------
export const STAGE_LABELS: Record<StageKey, {
  number: number; shortLabel: string; name: string; goal: string; output: string;
}> = {
  executive_alignment:    { number: 1, shortLabel: "Align",    name: "Executive Alignment",                     goal: "Agree on what success looks like before discovery begins.",             output: "Executive Objective Document" },
  intake_triage:          { number: 2, shortLabel: "Intake",   name: "Agency Intake & Department Triage",       goal: "Understand the agency structure and prepare focused onsite discovery.",  output: "Business Operations Map" },
  workflow_discovery:     { number: 3, shortLabel: "Discover", name: "Onsite Workflow Discovery",               goal: "Learn how the work actually happens from department leads and SMEs.",    output: "Department Workflow Notes" },
  prioritization_roadmap: { number: 4, shortLabel: "Roadmap",  name: "Documentation, Prioritization & Roadmap", goal: "Turn raw discovery into a usable transformation plan.",                 output: "Transformation Roadmap" },
  build_planning:         { number: 5, shortLabel: "Spec",     name: "Build Planning & Development Handoff",    goal: "Turn priority opportunities into build-ready specs.",                   output: "Product Requirements Documents" },
  release_adoption:       { number: 6, shortLabel: "Release",  name: "Iterative Release, Training & Adoption",  goal: "Release each workflow with training and adoption support.",             output: "Department Release Package" },
  value_realization:      { number: 7, shortLabel: "Value",    name: "Value Realization & Expansion",           goal: "Prove measurable business impact and decide where to expand next.",     output: "Monthly Executive Value Report" },
};

// ---------------------------------------------------------------------------
// Grouped checklists — 19 items across 7 stages (2–3 per stage)
// ---------------------------------------------------------------------------
export const STAGE_CHECKLISTS_GROUPED: Record<StageKey, ChecklistGroup[]> = {
  executive_alignment: [
    {
      label: "Steps",
      items: [
        { id: "ea-1", text: "Define success: confirm the sponsor, translate goals into measurable outcomes, and document the transformation thesis" },
        { id: "ea-2", text: "Confirm scope: which departments, workflows, and functions are in — and what constraints exist" },
        { id: "ea-3", text: "Lock governance: who owns prioritization, who approves the roadmap, and what the timeline looks like" },
      ],
    },
  ],

  intake_triage: [
    {
      label: "Steps",
      items: [
        { id: "it-1", text: "Map the agency: org chart, department responsibilities, systems used, and which departments connect to Stage 1 goals" },
        { id: "it-2", text: "Prepare for onsite: send the questionnaire, review responses, triage which departments need deeper discovery, and build the agenda" },
      ],
    },
  ],

  workflow_discovery: [
    {
      label: "Steps",
      items: [
        { id: "wd-1", text: "Conduct onsite interviews: walk each priority workflow end to end and collect real examples — screenshots, forms, SOPs, AMS records" },
        { id: "wd-2", text: "Surface opportunities: capture what each department wants improved and filter surface complaints from buildable, goal-aligned opportunities" },
        { id: "wd-3", text: "Synthesize findings and prepare the initial executive feedback report" },
      ],
    },
  ],

  prioritization_roadmap: [
    {
      label: "Steps",
      items: [
        { id: "pr-1", text: "Document and score: convert discovery notes into structured docs, score each opportunity on value and feasibility, note dependencies and risks" },
        { id: "pr-2", text: "Build the roadmap: sequence what to build first and estimate expected value or ROI for each item" },
        { id: "pr-3", text: "Review and lock the roadmap with the appropriate decision-makers" },
      ],
    },
  ],

  build_planning: [
    {
      label: "Steps",
      items: [
        { id: "bp-1", text: "Select priority workflows for the first build cycle and write a PRD for each: current state, future state, users, inputs, outputs, approval points, and acceptance criteria" },
        { id: "bp-2", text: "Review each PRD with all stakeholders, confirm agreement, and hold the internal dev handoff meeting" },
      ],
    },
  ],

  release_adoption: [
    {
      label: "Steps",
      items: [
        { id: "ra-1", text: "Confirm the workflow is ready for release and identify the target department and users" },
        { id: "ra-2", text: "Prepare training materials and release notes, coordinate the release with the CSM team, and train users" },
        { id: "ra-3", text: "Track adoption and usage, collect feedback, and refine based on what the department reports" },
      ],
    },
  ],

  value_realization: [
    {
      label: "Steps",
      items: [
        { id: "vr-1", text: "Hold monthly executive check-ins: review measurable business impact, ROI, BPO spend reduction, and adoption against the original goals" },
        { id: "vr-2", text: "Identify what needs improvement or expansion and adjust the roadmap if the ROI hypothesis was wrong" },
        { id: "vr-3", text: "Document lessons learned" },
      ],
    },
  ],
};

// Flat list derived from groups — used for compatibility with existing merge logic
export const STAGE_CHECKLISTS: Record<StageKey, ChecklistItemDef[]> = Object.fromEntries(
  Object.entries(STAGE_CHECKLISTS_GROUPED).map(([key, groups]) => [
    key,
    groups.flatMap((g) => g.items),
  ]),
) as Record<StageKey, ChecklistItemDef[]>;

// ---------------------------------------------------------------------------
// Merge DB state with hardcoded definitions
// ---------------------------------------------------------------------------
export type MergedItem = ChecklistItemDef & Required<ChecklistItemState>;

export function mergeChecklist(
  stage: StageKey,
  dbState: ChecklistItemState[],
): MergedItem[] {
  const stateById = new Map(dbState.map((s) => [s.id, s]));
  return STAGE_CHECKLISTS[stage].map((def) => {
    const s = stateById.get(def.id);
    return { ...def, done: s?.done ?? false, notes: s?.notes ?? "", files: s?.files ?? [] };
  });
}

/** Returns the grouped structure with DB state merged in. */
export function mergeChecklistGrouped(
  stage: StageKey,
  dbState: ChecklistItemState[],
): Array<{ label: string; items: MergedItem[] }> {
  const stateById = new Map(dbState.map((s) => [s.id, s]));
  return STAGE_CHECKLISTS_GROUPED[stage].map((group) => ({
    label: group.label,
    items: group.items.map((def) => {
      const s = stateById.get(def.id);
      return { ...def, done: s?.done ?? false, notes: s?.notes ?? "", files: s?.files ?? [] };
    }),
  }));
}
