import { PRD_SECTIONS } from "@/lib/domain";

/** The full structured derivation chain assembled server-side for generation. */
export interface PrdGenerationInput {
  engagement: { name: string; thesis: string | null };
  objective: { title: string; description: string | null } | null;
  department: { name: string; purpose: string | null } | null;
  workflow: {
    name: string; business_purpose: string | null; trigger: string | null;
    inputs: unknown; systems_touched: unknown; steps: unknown; handoffs: unknown;
    exceptions: unknown; approval_points: unknown; outputs: unknown;
    current_owner: string | null; bpo_involvement: string | null; frequency: string | null;
    est_time_spent_hours: number | null; pain_level: string | null; automation_potential: string | null;
    risks: unknown;
  };
  opportunity: {
    title: string; hypothesis: string | null;
    business_value_score: number; feasibility_score: number; quadrant: string;
  };
  roadmapItem: {
    bucket: string; what: string | null; why: string | null; expected_value: string | null;
    dependencies: unknown; risks: unknown; complexity: string | null; release_plan: string | null;
  };
}

const HEADINGS = PRD_SECTIONS.map((s) => `## ${s.heading}`).join("\n");

export const PRD_SYSTEM_PROMPT = `You are a Forward Deployed Engineer (FDE) at SoterAI writing a build-ready Product Requirements Document (PRD).

SoterAI runs agency transformations. This PRD is the bridge between field discovery and the development team — engineering must be able to build from it WITHOUT rediscovering the workflow. Precision beats prose.

Write the PRD using EXACTLY these section headings, in this order, each as a level-2 markdown heading, and nothing else at the top level:

${HEADINGS}

Rules:
- Ground every claim in the structured discovery data provided. Do not invent systems, steps, or metrics that aren't supported by the data.
- Where the data is silent on something a builder would need, do NOT guess — write it as an explicit bullet under "Open Questions".
- "MVP Scope" must be a tight, shippable first slice — name what is explicitly OUT of the MVP.
- "Acceptance Criteria" must be concrete and testable (Given/When/Then or checklist form).
- "Success Metrics" should tie back to the opportunity's value hypothesis and the executive objective.
- Be specific and concise. Use bullets and short paragraphs. No preamble, no closing summary.`;

export function buildPrdUserMessage(input: PrdGenerationInput): string {
  const j = (v: unknown) => JSON.stringify(v ?? null, null, 0);
  const wf = input.workflow;
  return [
    `# Engagement\n${input.engagement.name}\nThesis: ${input.engagement.thesis ?? "—"}`,
    input.objective
      ? `# Related Executive Objective\n${input.objective.title}\n${input.objective.description ?? ""}`
      : `# Related Executive Objective\n(none linked)`,
    input.department
      ? `# Department\n${input.department.name} — ${input.department.purpose ?? ""}`
      : "",
    `# Workflow (current state, from onsite discovery)
Name: ${wf.name}
Business purpose: ${wf.business_purpose ?? "—"}
Trigger: ${wf.trigger ?? "—"}
Inputs: ${j(wf.inputs)}
Systems touched: ${j(wf.systems_touched)}
Steps: ${j(wf.steps)}
Handoffs: ${j(wf.handoffs)}
Exceptions: ${j(wf.exceptions)}
Approval points: ${j(wf.approval_points)}
Outputs: ${j(wf.outputs)}
Current owner: ${wf.current_owner ?? "—"}
BPO involvement: ${wf.bpo_involvement ?? "—"}
Frequency: ${wf.frequency ?? "—"}
Estimated time per occurrence (hrs): ${wf.est_time_spent_hours ?? "—"}
Pain level: ${wf.pain_level ?? "—"}
Automation potential: ${wf.automation_potential ?? "—"}
Known risks: ${j(wf.risks)}`,
    `# Opportunity (the thing we propose to build)
Title: ${input.opportunity.title}
Hypothesis: ${input.opportunity.hypothesis ?? "—"}
Business value score: ${input.opportunity.business_value_score}/100
Feasibility score: ${input.opportunity.feasibility_score}/100
Prioritization quadrant: ${input.opportunity.quadrant}`,
    `# Roadmap framing
Bucket: ${input.roadmapItem.bucket}
What: ${input.roadmapItem.what ?? "—"}
Why: ${input.roadmapItem.why ?? "—"}
Expected value: ${input.roadmapItem.expected_value ?? "—"}
Dependencies: ${j(input.roadmapItem.dependencies)}
Risks: ${j(input.roadmapItem.risks)}
Complexity: ${input.roadmapItem.complexity ?? "—"}
Release plan: ${input.roadmapItem.release_plan ?? "—"}`,
    `Now write the PRD. Use only the headings specified, in order.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
