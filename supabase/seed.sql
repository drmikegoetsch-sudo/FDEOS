-- ============================================================================
-- Sterling Risk — seed engagement
-- Realistic insurance-agency discovery data so every screen has content.
-- Safe to re-run: clears Sterling Risk first.
-- ============================================================================

delete from client where name = 'Sterling Risk';

do $$
declare
  v_client uuid;
  v_eng uuid;
  -- objectives
  o_cost uuid; o_bpo uuid; o_hire uuid;
  -- departments
  d_cl uuid; d_pl uuid; d_acct uuid; d_claims uuid;
  -- workflows
  w_renewal uuid; w_certs uuid; w_endorse uuid; w_quote uuid; w_recon uuid; w_fnol uuid;
  -- opportunities
  op_certs uuid; op_renewal uuid; op_recon uuid; op_fnol uuid;
  -- roadmap
  r_certs uuid;
begin
  insert into client (name, industry, notes)
  values ('Sterling Risk', 'Insurance Brokerage',
          'Mid-market commercial-focused agency. Heavy AMS + carrier-portal workflows; growing BPO dependency.')
  returning id into v_client;

  insert into engagement (client_id, name, status, transformation_thesis, started_on, target_end)
  values (v_client, 'Sterling Risk Transformation 2026', 'active',
          'Sterling''s growth is throttled by manual, BPO-dependent servicing work. By instrumenting and automating the highest-volume commercial workflows, we can cut operating cost, reduce BPO spend, and avoid the next servicing-hire wave while improving turnaround for clients.',
          date '2026-04-15', date '2026-12-15')
  returning id into v_eng;

  -- Stages auto-created by trigger; set realistic statuses (currently mid Stage 3).
  update engagement_stage set status='complete', completed_at=now()
    where engagement_id=v_eng and stage in ('executive_alignment','intake_triage');
  update engagement_stage set status='in_progress'
    where engagement_id=v_eng and stage='workflow_discovery';
  update engagement_stage set
    checklist='[{"text":"Conduct onsite interviews with leads & SMEs","done":true},{"text":"Walk through priority workflows","done":true},{"text":"Capture exceptions and approval points","done":false},{"text":"Separate complaints from buildable opportunities","done":false},{"text":"Prepare executive feedback report","done":false}]'::jsonb,
    primary_output_ref='Department Workflow Notes (in progress)'
    where engagement_id=v_eng and stage='workflow_discovery';

  -- ---- Executive objectives -------------------------------------------------
  insert into executive_objective (engagement_id, title, description, exec_priority, sort_order, success_metrics)
  values (v_eng, 'Reduce operating cost', 'Cut servicing operating cost across commercial lines without degrading client SLAs.', 5, 1,
    '[{"metric":"Servicing operating cost","baseline":100,"target":50,"unit":"% of today"}]'::jsonb)
  returning id into o_cost;

  insert into executive_objective (engagement_id, title, description, exec_priority, sort_order, success_metrics)
  values (v_eng, 'Reduce BPO dependency', 'Bring high-volume, rules-based work back in-house via automation instead of offshore vendors.', 4, 2,
    '[{"metric":"Monthly BPO spend","baseline":48000,"target":20000,"unit":"USD/mo"}]'::jsonb)
  returning id into o_bpo;

  insert into executive_objective (engagement_id, title, description, exec_priority, sort_order, success_metrics)
  values (v_eng, 'Avoid future hiring', 'Absorb projected book growth without adding servicing headcount.', 4, 3,
    '[{"metric":"Planned servicing hires (FY26)","baseline":6,"target":1,"unit":"FTE"}]'::jsonb)
  returning id into o_hire;

  -- ---- Departments ----------------------------------------------------------
  insert into department (engagement_id, name, purpose, serves_clients, triage_tier, intake_summary, systems, bpo_involved, stage_status, sort_order)
  values (v_eng, 'Commercial Lines', 'Service commercial accounts and manage renewals, endorsements, and certificates.',
    'Owns the day-to-day relationship for commercial clients; renewals and COIs are the highest-touch moments.',
    1, 'Highest volume and highest BPO usage. Renewals and certs dominate the queue. Strong SME availability.',
    '["AMS (Applied Epic)","Outlook","Carrier portals","Excel","Certificate platform"]'::jsonb, true,
    'Intake complete, onsite complete', 1)
  returning id into d_cl;

  insert into department (engagement_id, name, purpose, serves_clients, triage_tier, intake_summary, systems, bpo_involved, stage_status, sort_order)
  values (v_eng, 'Personal Lines', 'Quote and service personal auto and home policies.',
    'Handles individual policyholders; high quote volume, lower complexity per item.',
    2, 'Quote intake is manual and re-keyed across carrier portals. Moderate BPO usage.',
    '["AMS (Applied Epic)","Carrier rating portals","Outlook"]'::jsonb, true, 'Intake complete, onsite scheduled', 2)
  returning id into d_pl;

  insert into department (engagement_id, name, purpose, serves_clients, triage_tier, intake_summary, systems, bpo_involved, stage_status, sort_order)
  values (v_eng, 'Accounting & Finance', 'Reconcile carrier statements, manage commissions, and handle agency billing.',
    'Internal function; accuracy directly affects revenue capture.',
    1, 'Carrier statement reconciliation is a major monthly time sink and error source. No BPO; done by senior staff.',
    '["AMS (Applied Epic)","Carrier statements (PDF/CSV)","Excel","QuickBooks"]'::jsonb, false, 'Intake complete, onsite complete', 3)
  returning id into d_acct;

  insert into department (engagement_id, name, purpose, serves_clients, triage_tier, intake_summary, systems, bpo_involved, stage_status, sort_order)
  values (v_eng, 'Claims & Servicing', 'Intake first notice of loss and shepherd claims to the carrier.',
    'Front line during the client''s worst moments; speed and accuracy matter most here.',
    3, 'Lower volume but high stakes. FNOL intake is manual and inconsistent across channels.',
    '["AMS (Applied Epic)","Email","Phone","Carrier claims portals"]'::jsonb, false, 'Intake complete', 4)
  returning id into d_claims;

  -- ---- Stakeholders ---------------------------------------------------------
  insert into stakeholder (engagement_id, department_id, name, title, role, email, availability) values
    (v_eng, null, 'Dana Whitfield', 'COO', 'executive_sponsor', 'dwhitfield@sterlingrisk.example', 'Biweekly steering'),
    (v_eng, d_cl, 'Jane Smith', 'Commercial Lines Lead', 'department_head', 'jsmith@sterlingrisk.example', 'High — onsite host'),
    (v_eng, d_cl, 'Marcus Lee', 'Senior CL Account Manager', 'sme', 'mlee@sterlingrisk.example', 'High'),
    (v_eng, d_acct, 'Priya Nair', 'Controller', 'department_head', 'pnair@sterlingrisk.example', 'Medium'),
    (v_eng, d_pl, 'Tom Alvarez', 'Personal Lines Lead', 'department_head', 'talvarez@sterlingrisk.example', 'Medium'),
    (v_eng, d_claims, 'Rachel Kim', 'Claims Manager', 'sme', 'rkim@sterlingrisk.example', 'Low — onsite pending');

  -- ---- Workflows ------------------------------------------------------------
  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, steps, handoffs, exceptions, approval_points, outputs, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, risks, sort_order)
  values (d_cl, o_cost, 'Commercial Renewal Preparation',
    'Prepare renewal submissions and proposals for expiring commercial accounts.',
    '90 days before policy expiration (AMS task auto-generated).',
    '["Expiring policy data","Loss runs","Updated exposures","Carrier appetite"]'::jsonb,
    '["AMS (Applied Epic)","Carrier portals","Excel","Outlook"]'::jsonb,
    '[{"n":1,"description":"Pull expiring policy + loss runs from AMS and carrier portals","system":"AMS/Carrier"},{"n":2,"description":"Re-key exposures into carrier submission forms","system":"Carrier portals"},{"n":3,"description":"Request quotes from 3-5 markets","system":"Email"},{"n":4,"description":"Assemble proposal comparison spreadsheet","system":"Excel"},{"n":5,"description":"Account manager reviews and finalizes proposal","system":"AMS"}]'::jsonb,
    '[{"from":"BPO","to":"Account Manager","what":"Draft proposal package for QA"}]'::jsonb,
    '["Non-standard risks need underwriter calls","Missing loss runs delay submission"]'::jsonb,
    '["Account manager sign-off before client delivery"]'::jsonb,
    '["Renewal proposal package","Bound renewal policy"]'::jsonb,
    'Commercial Lines AM (with BPO support)', 'Heavy — BPO drafts submissions and proposal comparisons',
    'per renewal; ~40/month', 6.0, 'high', 'high',
    '["Carrier portal variability","Data quality of exposures"]'::jsonb, 1)
  returning id into w_renewal;

  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, steps, handoffs, exceptions, approval_points, outputs, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, risks, sort_order)
  values (d_cl, o_bpo, 'Certificate of Insurance Issuance',
    'Issue certificates of insurance to clients and third parties on request.',
    'Inbound client/third-party email or portal request.',
    '["Policy in force","Holder details","Special wording requests"]'::jsonb,
    '["AMS (Applied Epic)","Certificate platform","Outlook"]'::jsonb,
    '[{"n":1,"description":"Receive COI request via email","system":"Outlook"},{"n":2,"description":"Locate policy + coverage in AMS","system":"AMS"},{"n":3,"description":"Generate certificate from template","system":"Certificate platform"},{"n":4,"description":"Apply any special wording / additional insured","system":"Certificate platform"},{"n":5,"description":"Send to requester and file in AMS","system":"Outlook/AMS"}]'::jsonb,
    '[{"from":"BPO","to":"AM","what":"Non-standard wording escalations"}]'::jsonb,
    '["Custom additional-insured wording","Expired or lapsed policies"]'::jsonb,
    '["AM review only for non-standard wording"]'::jsonb,
    '["Issued certificate PDF","AMS activity log"]'::jsonb,
    'BPO (first pass) + Commercial Lines AM', 'Very heavy — BPO handles standard COIs end to end',
    'per request; ~600/month', 0.4, 'critical', 'high',
    '["High volume","Wording errors create E&O exposure"]'::jsonb, 2)
  returning id into w_certs;

  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, sort_order)
  values (d_cl, o_cost, 'Policy Endorsement Processing',
    'Process mid-term policy changes (endorsements) requested by clients.',
    'Client request for coverage change.',
    '["Change request","Current policy","Carrier endorsement forms"]'::jsonb,
    '["AMS (Applied Epic)","Carrier portals","Outlook"]'::jsonb,
    'Commercial Lines AM', 'Moderate', 'per request; ~120/month', 1.2, 'medium', 'medium', 3)
  returning id into w_endorse;

  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, sort_order)
  values (d_pl, o_hire, 'Personal Lines New Business Quoting',
    'Quote new personal auto/home prospects across multiple carriers.',
    'Inbound lead or referral.',
    '["Applicant info","Prior carrier/coverage","Vehicle/property details"]'::jsonb,
    '["AMS (Applied Epic)","Carrier rating portals"]'::jsonb,
    'Personal Lines CSR', 'Moderate — re-keying into portals', 'per quote; ~300/month', 0.8, 'high', 'high', 4)
  returning id into w_quote;

  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, steps, exceptions, approval_points, outputs, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, risks, sort_order)
  values (d_acct, o_cost, 'Carrier Statement Reconciliation',
    'Reconcile monthly carrier commission statements against AMS expected commissions.',
    'Monthly carrier statements arrive (PDF/CSV).',
    '["Carrier commission statements","AMS expected-commission records"]'::jsonb,
    '["Carrier statements (PDF/CSV)","AMS (Applied Epic)","Excel","QuickBooks"]'::jsonb,
    '[{"n":1,"description":"Download statements from each carrier","system":"Carrier portals"},{"n":2,"description":"Normalize formats into Excel","system":"Excel"},{"n":3,"description":"Match line items to AMS expected commissions","system":"AMS/Excel"},{"n":4,"description":"Investigate discrepancies","system":"Excel"},{"n":5,"description":"Post reconciled commissions","system":"QuickBooks"}]'::jsonb,
    '["Carrier format changes","Missing or partial payments"]'::jsonb,
    '["Controller sign-off on discrepancies > $500"]'::jsonb,
    '["Reconciled commission ledger","Discrepancy report"]'::jsonb,
    'Controller + senior accountant', 'None — handled in-house by senior staff',
    'monthly; ~25 carriers', 36.0, 'high', 'medium',
    '["Revenue leakage from unmatched commissions","Format drift across carriers"]'::jsonb, 5)
  returning id into w_recon;

  insert into workflow (department_id, executive_objective_id, name, business_purpose, trigger, inputs, systems_touched, current_owner, bpo_involvement, frequency, est_time_spent_hours, pain_level, automation_potential, sort_order)
  values (d_claims, o_cost, 'First Notice of Loss Intake',
    'Capture and route first notice of loss to the appropriate carrier claims unit.',
    'Client reports a loss by phone or email.',
    '["Loss details","Policy in force","Photos/documents"]'::jsonb,
    '["AMS (Applied Epic)","Email","Carrier claims portals"]'::jsonb,
    'Claims CSR', 'None', 'per loss; ~80/month', 0.9, 'medium', 'medium', 6)
  returning id into w_fnol;

  -- ---- Opportunities (scored to land in distinct quadrants) ----------------
  -- Certs: high value (BPO + volume), high feasibility → quick_win
  insert into opportunity (workflow_id, title, hypothesis, status,
    bv_cost_reduction,bv_hours_saved,bv_avoided_hires,bv_bpo_spend_reduction,bv_risk_reduction,bv_exec_priority,bv_client_experience,
    fe_process_clarity,fe_data_availability,fe_system_access,fe_integration_complexity,fe_change_mgmt_difficulty,fe_compliance_risk,fe_sme_availability,fe_build_complexity, sort_order)
  values (w_certs, 'Automated COI issuance agent',
    'Auto-generate standard certificates from AMS data and route only non-standard wording to an AM, eliminating most BPO COI volume.',
    'scored', 5,5,4,5,3,5,4,  5,4,4,2,2,2,5,2, 1)
  returning id into op_certs;

  -- Renewal: high value, lower feasibility (complex) → strategic_bet
  insert into opportunity (workflow_id, title, hypothesis, status,
    bv_cost_reduction,bv_hours_saved,bv_avoided_hires,bv_bpo_spend_reduction,bv_risk_reduction,bv_exec_priority,bv_client_experience,
    fe_process_clarity,fe_data_availability,fe_system_access,fe_integration_complexity,fe_change_mgmt_difficulty,fe_compliance_risk,fe_sme_availability,fe_build_complexity, sort_order)
  values (w_renewal, 'Renewal submission assembler',
    'Pre-fill carrier submissions and assemble proposal comparisons from AMS + loss runs, leaving AMs to review and advise.',
    'scored', 5,5,4,4,3,5,4,  3,3,3,4,4,3,4,4, 2)
  returning id into op_renewal;

  -- Reconciliation: solid value, good feasibility but compliance-sensitive → quick_win/strategic
  insert into opportunity (workflow_id, title, hypothesis, status,
    bv_cost_reduction,bv_hours_saved,bv_avoided_hires,bv_bpo_spend_reduction,bv_risk_reduction,bv_exec_priority,bv_client_experience,
    fe_process_clarity,fe_data_availability,fe_system_access,fe_integration_complexity,fe_change_mgmt_difficulty,fe_compliance_risk,fe_sme_availability,fe_build_complexity, sort_order)
  values (w_recon, 'Commission reconciliation matcher',
    'Normalize carrier statements and auto-match to AMS expected commissions, surfacing only true discrepancies for the controller.',
    'scored', 4,5,2,0,4,4,1,  4,3,3,3,2,3,4,3, 3)
  returning id into op_recon;

  -- FNOL: lower value, decent feasibility → defer
  insert into opportunity (workflow_id, title, hypothesis, status,
    bv_cost_reduction,bv_hours_saved,bv_avoided_hires,bv_bpo_spend_reduction,bv_risk_reduction,bv_exec_priority,bv_client_experience,
    fe_process_clarity,fe_data_availability,fe_system_access,fe_integration_complexity,fe_change_mgmt_difficulty,fe_compliance_risk,fe_sme_availability,fe_build_complexity, sort_order)
  values (w_fnol, 'Guided FNOL intake form',
    'Standardize loss intake with a guided form that routes to the right carrier portal automatically.',
    'scored', 2,2,1,0,3,2,4,  4,4,3,2,2,2,3,2, 4)
  returning id into op_fnol;

  -- ---- One roadmap item already placed (the COI quick win) -----------------
  insert into roadmap_item (opportunity_id, engagement_id, bucket, quadrant_snapshot, what, why, expected_value, department_id, owner, dependencies, risks, complexity, release_plan, sort_order)
  values (op_certs, v_eng, '30', 'quick_win',
    'COI issuance agent that auto-generates standard certificates from AMS and escalates only non-standard wording.',
    'Highest-volume BPO task (~600/mo) with the clearest rules. Directly cuts BPO spend and E&O exposure.',
    '~$18k/mo BPO reduction + ~220 hours/mo returned',
    d_cl, 'FDE + Commercial Lines Lead',
    '["AMS API access","Certificate platform integration","Sign-off on standard-wording ruleset"]'::jsonb,
    '["Edge-case wording must reliably escalate","Carrier wording updates"]'::jsonb,
    'Medium', 'Pilot with top 3 COI-heavy accounts, then full Commercial Lines rollout via CSM.', 1)
  returning id into r_certs;

  -- a couple of artifacts on the certs workflow
  insert into artifact (engagement_id, department_id, workflow_id, kind, title, url, notes) values
    (v_eng, d_cl, w_certs, 'screenshot', 'Sample COI request email', null, 'Representative inbound request with additional-insured wording'),
    (v_eng, d_cl, w_certs, 'document', 'Standard COI wording ruleset (draft)', null, 'Captured during onsite with Jane Smith'),
    (v_eng, d_acct, w_recon, 'spreadsheet', 'Carrier statement format samples', null, '5 carriers, showing format drift');

end $$;
