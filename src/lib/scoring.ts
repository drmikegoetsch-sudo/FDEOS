/**
 * Mirror of the SQL scoring views (opportunity_scored / opportunity_quadrant)
 * for OPTIMISTIC UI ONLY — live slider preview before a write round-trips.
 * The database views are canonical; always reconcile against a refetch.
 *
 * Keep these thresholds in sync with supabase/migrations/0001_init.sql.
 */
import type { OpportunityRow, Quadrant } from "@/lib/database.types";

export const QUADRANT_THRESHOLD = 60;

const BV_KEYS = [
  "bv_cost_reduction", "bv_hours_saved", "bv_avoided_hires", "bv_bpo_spend_reduction",
  "bv_risk_reduction", "bv_exec_priority", "bv_client_experience",
] as const;

// Feasibility inputs that are "higher = worse" and get inverted.
const FE_DIRECT = ["fe_process_clarity", "fe_data_availability", "fe_system_access", "fe_sme_availability"] as const;
const FE_INVERTED = ["fe_integration_complexity", "fe_change_mgmt_difficulty", "fe_compliance_risk", "fe_build_complexity"] as const;

type ScoreInputs = Partial<Record<
  (typeof BV_KEYS)[number] | (typeof FE_DIRECT)[number] | (typeof FE_INVERTED)[number],
  number | null
>>;

export function businessValueScore(o: ScoreInputs): number {
  const sum = BV_KEYS.reduce((acc, k) => acc + (o[k] ?? 0), 0);
  return Math.round((sum / BV_KEYS.length) * 20);
}

export function feasibilityScore(o: ScoreInputs): number {
  const direct = FE_DIRECT.reduce((acc, k) => acc + (o[k] ?? 0), 0);
  // Missing inverted inputs default to 5 (worst) so feasibility isn't inflated by blanks.
  const inverted = FE_INVERTED.reduce((acc, k) => acc + (5 - (o[k] ?? 5)), 0);
  const count = FE_DIRECT.length + FE_INVERTED.length;
  return Math.round(((direct + inverted) / count) * 20);
}

export function deriveQuadrant(o: ScoreInputs): Quadrant {
  const bv = businessValueScore(o);
  const fe = feasibilityScore(o);
  const compliance = o.fe_compliance_risk ?? 0;
  if (compliance >= 4 && bv < QUADRANT_THRESHOLD) return "do_not_build";
  if (bv >= QUADRANT_THRESHOLD && fe >= QUADRANT_THRESHOLD) return "quick_win";
  if (bv >= QUADRANT_THRESHOLD && fe < QUADRANT_THRESHOLD) return "strategic_bet";
  if (bv < QUADRANT_THRESHOLD && fe >= QUADRANT_THRESHOLD) return "defer";
  return "risky_important";
}

export function scoreOpportunity(o: ScoreInputs) {
  return {
    business_value_score: businessValueScore(o),
    feasibility_score: feasibilityScore(o),
    quadrant: deriveQuadrant(o),
  };
}

/** How many of the 15 scoring inputs have been set — drives "needs scoring" UI. */
export function scoredInputCount(o: OpportunityRow): number {
  return [...BV_KEYS, ...FE_DIRECT, ...FE_INVERTED].filter(
    (k) => o[k] !== null && o[k] !== undefined,
  ).length;
}
