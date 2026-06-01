/**
 * Sterling Risk seed — runs via Node with the service-role key.
 * Usage: node scripts/seed.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

// Load .env.local manually
const __dir = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dir, "..", ".env.local");
const env = {};
for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}

const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !KEY) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"); process.exit(1); }

const db = createClient(URL, KEY, { auth: { persistSession: false } });

async function run() {
  // Wipe any existing Sterling Risk data
  console.log("Clearing existing Sterling Risk data…");
  const { data: existing } = await db.from("client").select("id").eq("name", "Sterling Risk");
  if (existing?.length) {
    await db.from("client").delete().eq("name", "Sterling Risk");
  }

  // 1 — Client
  console.log("Inserting client…");
  const { data: client, error: ce } = await db.from("client").insert({
    name: "Sterling Risk",
    industry: "Insurance Brokerage",
    notes: "Mid-market commercial-focused agency. Heavy AMS + carrier-portal workflows; growing BPO dependency.",
  }).select("id").single();
  if (ce) throw ce;
  const clientId = client.id;

  // 2 — Engagement
  console.log("Inserting engagement…");
  const { data: eng, error: ee } = await db.from("engagement").insert({
    client_id: clientId,
    name: "Sterling Risk Transformation 2026",
    status: "active",
    transformation_thesis: "Sterling's growth is throttled by manual, BPO-dependent servicing work. By instrumenting and automating the highest-volume commercial workflows, we can cut operating cost, reduce BPO spend, and avoid the next servicing-hire wave while improving turnaround for clients.",
    started_on: "2026-04-15",
    target_end: "2026-12-15",
  }).select("id").single();
  if (ee) throw ee;
  const engId = eng.id;

  // Update stage statuses. Checklists start empty — items are checked off in the UI.
  console.log("Updating stage statuses…");
  await db.from("engagement_stage").update({
    status: "complete", completed_at: new Date().toISOString(), checklist: [],
    primary_output_ref: "Completed — see engagement notes",
  }).eq("engagement_id", engId).in("stage", ["executive_alignment", "intake_triage"]);
  await db.from("engagement_stage").update({
    status: "in_progress",
    checklist: [
      { id: "wd-1", done: true, notes: "" },
      { id: "wd-2", done: true, notes: "" },
    ],
    primary_output_ref: "Department Workflow Notes (in progress)",
  }).eq("engagement_id", engId).eq("stage", "workflow_discovery");

  // 3 — Objectives
  console.log("Inserting objectives…");
  const { data: objCost } = await db.from("executive_objective").insert({
    engagement_id: engId, title: "Reduce operating cost",
    description: "Cut servicing operating cost across commercial lines without degrading client SLAs.",
    exec_priority: 5, sort_order: 1,
    success_metrics: [{ metric: "Servicing operating cost", baseline: 100, target: 50, unit: "% of today" }],
  }).select("id").single();
  const { data: objBpo } = await db.from("executive_objective").insert({
    engagement_id: engId, title: "Reduce BPO dependency",
    description: "Bring high-volume, rules-based work back in-house via automation instead of offshore vendors.",
    exec_priority: 4, sort_order: 2,
    success_metrics: [{ metric: "Monthly BPO spend", baseline: 48000, target: 20000, unit: "USD/mo" }],
  }).select("id").single();
  const { data: objHire } = await db.from("executive_objective").insert({
    engagement_id: engId, title: "Avoid future hiring",
    description: "Absorb projected book growth without adding servicing headcount.",
    exec_priority: 4, sort_order: 3,
    success_metrics: [{ metric: "Planned servicing hires (FY26)", baseline: 6, target: 1, unit: "FTE" }],
  }).select("id").single();

  // 4 — Departments
  console.log("Inserting departments…");
  const { data: dCl } = await db.from("department").insert({
    engagement_id: engId, name: "Commercial Lines", triage_tier: 1, bpo_involved: true,
    purpose: "Service commercial accounts and manage renewals, endorsements, and certificates.",
    serves_clients: "Owns the day-to-day relationship for commercial clients; renewals and COIs are the highest-touch moments.",
    intake_summary: "Highest volume and highest BPO usage. Renewals and certs dominate the queue. Strong SME availability.",
    systems: ["AMS (Applied Epic)", "Outlook", "Carrier portals", "Excel", "Certificate platform"],
    stage_status: "Intake complete, onsite complete", sort_order: 1,
  }).select("id").single();
  const { data: dPl } = await db.from("department").insert({
    engagement_id: engId, name: "Personal Lines", triage_tier: 2, bpo_involved: true,
    purpose: "Quote and service personal auto and home policies.",
    serves_clients: "Handles individual policyholders; high quote volume, lower complexity per item.",
    intake_summary: "Quote intake is manual and re-keyed across carrier portals. Moderate BPO usage.",
    systems: ["AMS (Applied Epic)", "Carrier rating portals", "Outlook"],
    stage_status: "Intake complete, onsite scheduled", sort_order: 2,
  }).select("id").single();
  const { data: dAcct } = await db.from("department").insert({
    engagement_id: engId, name: "Accounting & Finance", triage_tier: 1, bpo_involved: false,
    purpose: "Reconcile carrier statements, manage commissions, and handle agency billing.",
    serves_clients: "Internal function; accuracy directly affects revenue capture.",
    intake_summary: "Carrier statement reconciliation is a major monthly time sink and error source. No BPO; done by senior staff.",
    systems: ["AMS (Applied Epic)", "Carrier statements (PDF/CSV)", "Excel", "QuickBooks"],
    stage_status: "Intake complete, onsite complete", sort_order: 3,
  }).select("id").single();
  const { data: dClaims } = await db.from("department").insert({
    engagement_id: engId, name: "Claims & Servicing", triage_tier: 3, bpo_involved: false,
    purpose: "Intake first notice of loss and shepherd claims to the carrier.",
    serves_clients: "Front line during the client's worst moments; speed and accuracy matter most here.",
    intake_summary: "Lower volume but high stakes. FNOL intake is manual and inconsistent across channels.",
    systems: ["AMS (Applied Epic)", "Email", "Phone", "Carrier claims portals"],
    stage_status: "Intake complete", sort_order: 4,
  }).select("id").single();

  // 5 — Stakeholders
  console.log("Inserting stakeholders…");
  await db.from("stakeholder").insert([
    { engagement_id: engId, name: "Dana Whitfield", title: "COO", role: "executive_sponsor", email: "dwhitfield@sterlingrisk.example", availability: "Biweekly steering" },
    { engagement_id: engId, department_id: dCl.id, name: "Jane Smith", title: "Commercial Lines Lead", role: "department_head", email: "jsmith@sterlingrisk.example", availability: "High — onsite host" },
    { engagement_id: engId, department_id: dCl.id, name: "Marcus Lee", title: "Senior CL Account Manager", role: "sme", email: "mlee@sterlingrisk.example", availability: "High" },
    { engagement_id: engId, department_id: dAcct.id, name: "Priya Nair", title: "Controller", role: "department_head", email: "pnair@sterlingrisk.example", availability: "Medium" },
    { engagement_id: engId, department_id: dPl.id, name: "Tom Alvarez", title: "Personal Lines Lead", role: "department_head", email: "talvarez@sterlingrisk.example", availability: "Medium" },
    { engagement_id: engId, department_id: dClaims.id, name: "Rachel Kim", title: "Claims Manager", role: "sme", email: "rkim@sterlingrisk.example", availability: "Low — onsite pending" },
  ]);

  // 6 — Workflows
  console.log("Inserting workflows…");
  const { data: wRenewal } = await db.from("workflow").insert({
    department_id: dCl.id, executive_objective_id: objCost.id,
    name: "Commercial Renewal Preparation",
    business_purpose: "Prepare renewal submissions and proposals for expiring commercial accounts.",
    trigger: "90 days before policy expiration (AMS task auto-generated).",
    inputs: ["Expiring policy data", "Loss runs", "Updated exposures", "Carrier appetite"],
    systems_touched: ["AMS (Applied Epic)", "Carrier portals", "Excel", "Outlook"],
    steps: [
      { n: 1, description: "Pull expiring policy + loss runs from AMS and carrier portals", system: "AMS/Carrier" },
      { n: 2, description: "Re-key exposures into carrier submission forms", system: "Carrier portals" },
      { n: 3, description: "Request quotes from 3-5 markets", system: "Email" },
      { n: 4, description: "Assemble proposal comparison spreadsheet", system: "Excel" },
      { n: 5, description: "Account manager reviews and finalizes proposal", system: "AMS" },
    ],
    handoffs: [{ from: "BPO", to: "Account Manager", what: "Draft proposal package for QA" }],
    exceptions: ["Non-standard risks need underwriter calls", "Missing loss runs delay submission"],
    approval_points: ["Account manager sign-off before client delivery"],
    outputs: ["Renewal proposal package", "Bound renewal policy"],
    current_owner: "Commercial Lines AM (with BPO support)",
    bpo_involvement: "Heavy — BPO drafts submissions and proposal comparisons",
    frequency: "per renewal; ~40/month",
    est_time_spent_hours: 6.0,
    pain_level: "high", automation_potential: "high",
    risks: ["Carrier portal variability", "Data quality of exposures"],
    sort_order: 1,
  }).select("id").single();

  const { data: wCerts } = await db.from("workflow").insert({
    department_id: dCl.id, executive_objective_id: objBpo.id,
    name: "Certificate of Insurance Issuance",
    business_purpose: "Issue certificates of insurance to clients and third parties on request.",
    trigger: "Inbound client/third-party email or portal request.",
    inputs: ["Policy in force", "Holder details", "Special wording requests"],
    systems_touched: ["AMS (Applied Epic)", "Certificate platform", "Outlook"],
    steps: [
      { n: 1, description: "Receive COI request via email", system: "Outlook" },
      { n: 2, description: "Locate policy + coverage in AMS", system: "AMS" },
      { n: 3, description: "Generate certificate from template", system: "Certificate platform" },
      { n: 4, description: "Apply any special wording / additional insured", system: "Certificate platform" },
      { n: 5, description: "Send to requester and file in AMS", system: "Outlook/AMS" },
    ],
    handoffs: [{ from: "BPO", to: "AM", what: "Non-standard wording escalations" }],
    exceptions: ["Custom additional-insured wording", "Expired or lapsed policies"],
    approval_points: ["AM review only for non-standard wording"],
    outputs: ["Issued certificate PDF", "AMS activity log"],
    current_owner: "BPO (first pass) + Commercial Lines AM",
    bpo_involvement: "Very heavy — BPO handles standard COIs end to end",
    frequency: "per request; ~600/month",
    est_time_spent_hours: 0.4,
    pain_level: "critical", automation_potential: "high",
    risks: ["High volume", "Wording errors create E&O exposure"],
    sort_order: 2,
  }).select("id").single();

  const { data: wRecon } = await db.from("workflow").insert({
    department_id: dAcct.id, executive_objective_id: objCost.id,
    name: "Carrier Statement Reconciliation",
    business_purpose: "Reconcile monthly carrier commission statements against AMS expected commissions.",
    trigger: "Monthly carrier statements arrive (PDF/CSV).",
    inputs: ["Carrier commission statements", "AMS expected-commission records"],
    systems_touched: ["Carrier statements (PDF/CSV)", "AMS (Applied Epic)", "Excel", "QuickBooks"],
    steps: [
      { n: 1, description: "Download statements from each carrier", system: "Carrier portals" },
      { n: 2, description: "Normalize formats into Excel", system: "Excel" },
      { n: 3, description: "Match line items to AMS expected commissions", system: "AMS/Excel" },
      { n: 4, description: "Investigate discrepancies", system: "Excel" },
      { n: 5, description: "Post reconciled commissions", system: "QuickBooks" },
    ],
    handoffs: [],
    exceptions: ["Carrier format changes", "Missing or partial payments"],
    approval_points: ["Controller sign-off on discrepancies > $500"],
    outputs: ["Reconciled commission ledger", "Discrepancy report"],
    current_owner: "Controller + senior accountant",
    bpo_involvement: "None — handled in-house by senior staff",
    frequency: "monthly; ~25 carriers",
    est_time_spent_hours: 36.0,
    pain_level: "high", automation_potential: "medium",
    risks: ["Revenue leakage from unmatched commissions", "Format drift across carriers"],
    sort_order: 5,
  }).select("id").single();

  const { data: wFnol } = await db.from("workflow").insert({
    department_id: dClaims.id, executive_objective_id: objCost.id,
    name: "First Notice of Loss Intake",
    business_purpose: "Capture and route first notice of loss to the appropriate carrier claims unit.",
    trigger: "Client reports a loss by phone or email.",
    inputs: ["Loss details", "Policy in force", "Photos/documents"],
    systems_touched: ["AMS (Applied Epic)", "Email", "Carrier claims portals"],
    steps: [], handoffs: [], exceptions: [], approval_points: [], outputs: [],
    current_owner: "Claims CSR",
    bpo_involvement: "None",
    frequency: "per loss; ~80/month",
    est_time_spent_hours: 0.9,
    pain_level: "medium", automation_potential: "medium",
    risks: [],
    sort_order: 6,
  }).select("id").single();

  // Also insert endorsement + quoting workflows (lighter)
  await db.from("workflow").insert([
    {
      department_id: dCl.id, executive_objective_id: objCost.id,
      name: "Policy Endorsement Processing",
      business_purpose: "Process mid-term policy changes (endorsements) requested by clients.",
      trigger: "Client request for coverage change.",
      inputs: ["Change request", "Current policy", "Carrier endorsement forms"],
      systems_touched: ["AMS (Applied Epic)", "Carrier portals", "Outlook"],
      steps: [], handoffs: [], exceptions: [], approval_points: [], outputs: [],
      current_owner: "Commercial Lines AM",
      bpo_involvement: "Moderate",
      frequency: "per request; ~120/month",
      est_time_spent_hours: 1.2,
      pain_level: "medium", automation_potential: "medium",
      risks: [],
      sort_order: 3,
    },
    {
      department_id: dPl.id, executive_objective_id: objHire.id,
      name: "Personal Lines New Business Quoting",
      business_purpose: "Quote new personal auto/home prospects across multiple carriers.",
      trigger: "Inbound lead or referral.",
      inputs: ["Applicant info", "Prior carrier/coverage", "Vehicle/property details"],
      systems_touched: ["AMS (Applied Epic)", "Carrier rating portals"],
      steps: [], handoffs: [], exceptions: [], approval_points: [], outputs: [],
      current_owner: "Personal Lines CSR",
      bpo_involvement: "Moderate — re-keying into portals",
      frequency: "per quote; ~300/month",
      est_time_spent_hours: 0.8,
      pain_level: "high", automation_potential: "high",
      risks: [],
      sort_order: 4,
    },
  ]);

  // 7 — Opportunities
  console.log("Inserting opportunities…");
  // COI: quick_win (BV=89, Feas=75)
  const { data: opCerts } = await db.from("opportunity").insert({
    workflow_id: wCerts.id, title: "Automated COI issuance agent", status: "scored",
    hypothesis: "Auto-generate standard certificates from AMS data and route only non-standard wording to an AM, eliminating most BPO COI volume.",
    bv_cost_reduction: 5, bv_hours_saved: 5, bv_avoided_hires: 4, bv_bpo_spend_reduction: 5, bv_risk_reduction: 3, bv_exec_priority: 5, bv_client_experience: 4,
    fe_process_clarity: 5, fe_data_availability: 4, fe_system_access: 4, fe_integration_complexity: 2, fe_change_mgmt_difficulty: 2, fe_compliance_risk: 2, fe_sme_availability: 5, fe_build_complexity: 2,
    sort_order: 1,
  }).select("id").single();
  // Renewal: strategic_bet (BV=86, Feas=45)
  const { data: opRenewal } = await db.from("opportunity").insert({
    workflow_id: wRenewal.id, title: "Renewal submission assembler", status: "scored",
    hypothesis: "Pre-fill carrier submissions and assemble proposal comparisons from AMS + loss runs, leaving AMs to review and advise.",
    bv_cost_reduction: 5, bv_hours_saved: 5, bv_avoided_hires: 4, bv_bpo_spend_reduction: 4, bv_risk_reduction: 3, bv_exec_priority: 5, bv_client_experience: 4,
    fe_process_clarity: 3, fe_data_availability: 3, fe_system_access: 3, fe_integration_complexity: 4, fe_change_mgmt_difficulty: 4, fe_compliance_risk: 3, fe_sme_availability: 4, fe_build_complexity: 4,
    sort_order: 2,
  }).select("id").single();
  // Recon: risky_important (BV=57, Feas=58)
  const { data: opRecon } = await db.from("opportunity").insert({
    workflow_id: wRecon.id, title: "Commission reconciliation matcher", status: "scored",
    hypothesis: "Normalize carrier statements and auto-match to AMS expected commissions, surfacing only true discrepancies for the controller.",
    bv_cost_reduction: 4, bv_hours_saved: 5, bv_avoided_hires: 2, bv_bpo_spend_reduction: 0, bv_risk_reduction: 4, bv_exec_priority: 4, bv_client_experience: 1,
    fe_process_clarity: 4, fe_data_availability: 3, fe_system_access: 3, fe_integration_complexity: 3, fe_change_mgmt_difficulty: 2, fe_compliance_risk: 3, fe_sme_availability: 4, fe_build_complexity: 3,
    sort_order: 3,
  }).select("id").single();
  // FNOL: defer (BV=40, Feas=65)
  await db.from("opportunity").insert({
    workflow_id: wFnol.id, title: "Guided FNOL intake form", status: "scored",
    hypothesis: "Standardize loss intake with a guided form that routes to the right carrier portal automatically.",
    bv_cost_reduction: 2, bv_hours_saved: 2, bv_avoided_hires: 1, bv_bpo_spend_reduction: 0, bv_risk_reduction: 3, bv_exec_priority: 2, bv_client_experience: 4,
    fe_process_clarity: 4, fe_data_availability: 4, fe_system_access: 3, fe_integration_complexity: 2, fe_change_mgmt_difficulty: 2, fe_compliance_risk: 2, fe_sme_availability: 3, fe_build_complexity: 2,
    sort_order: 4,
  });

  // 8 — One roadmap item (COI quick win already placed in 30-day)
  console.log("Inserting roadmap item…");
  await db.from("roadmap_item").insert({
    opportunity_id: opCerts.id,
    engagement_id: engId,
    bucket: "30",
    quadrant_snapshot: "quick_win",
    what: "COI issuance agent that auto-generates standard certificates from AMS and escalates only non-standard wording.",
    why: "Highest-volume BPO task (~600/mo) with the clearest rules. Directly cuts BPO spend and E&O exposure.",
    expected_value: "~$18k/mo BPO reduction + ~220 hours/mo returned",
    department_id: dCl.id,
    owner: "FDE + Commercial Lines Lead",
    dependencies: ["AMS API access", "Certificate platform integration", "Sign-off on standard-wording ruleset"],
    risks: ["Edge-case wording must reliably escalate", "Carrier wording updates"],
    complexity: "Medium",
    release_plan: "Pilot with top 3 COI-heavy accounts, then full Commercial Lines rollout via CSM.",
    sort_order: 1,
  });

  // 9 — A couple of artifacts
  await db.from("artifact").insert([
    { engagement_id: engId, department_id: dCl.id, workflow_id: wCerts.id, kind: "screenshot", title: "Sample COI request email", notes: "Representative inbound request with additional-insured wording" },
    { engagement_id: engId, department_id: dCl.id, workflow_id: wCerts.id, kind: "document", title: "Standard COI wording ruleset (draft)", notes: "Captured during onsite with Jane Smith" },
    { engagement_id: engId, department_id: dAcct.id, workflow_id: wRecon.id, kind: "spreadsheet", title: "Carrier statement format samples", notes: "5 carriers, showing format drift" },
  ]);

  console.log("✓ Sterling Risk seed complete!");
  console.log(`  Client: ${clientId}`);
  console.log(`  Engagement: ${engId}`);
}

run().catch((e) => { console.error("Seed failed:", e); process.exit(1); });
