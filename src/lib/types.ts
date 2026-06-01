/** Domain view-models composed from the raw DB rows. */
import type {
  WorkflowRow, DepartmentRow, OpportunityQuadrantRow, ArtifactRow,
  ExecutiveObjectiveRow, RoadmapItemRow, PrdRow, EngagementRow, ClientRow,
  EngagementStageRow,
} from "@/lib/database.types";

export type EngagementWithClient = EngagementRow & { client: Pick<ClientRow, "id" | "name" | "industry"> | null };

export type EngagementListItem = EngagementWithClient & {
  stages: Pick<EngagementStageRow, "stage" | "status">[];
};

export type WorkflowDetail = WorkflowRow & {
  department: Pick<DepartmentRow, "id" | "name" | "engagement_id"> | null;
  objective: Pick<ExecutiveObjectiveRow, "id" | "title"> | null;
  opportunities: (OpportunityQuadrantRow & { on_roadmap: boolean })[];
  artifacts: ArtifactRow[];
};

export type OpportunityWithContext = OpportunityQuadrantRow & {
  workflow_name: string;
  department_id: string;
  department_name: string;
  on_roadmap: boolean;
};

export type RoadmapItemDetail = RoadmapItemRow & {
  opportunity: OpportunityQuadrantRow | null;
  workflow: Pick<WorkflowRow, "id" | "name"> | null;
  department: Pick<DepartmentRow, "id" | "name"> | null;
  prd: PrdRow | null;
};

export type EngagementOverview = {
  departments: number;
  workflows: number;
  opportunities: number;
  scoredOpportunities: number;
  roadmapItems: number;
  prds: number;
  releases: number;
  estimatedValueNote: string | null;
};
