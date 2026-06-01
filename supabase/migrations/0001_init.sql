-- ============================================================================
-- FDE OS — initial schema
-- The spine: client → engagement → executive_objective → department → workflow
--            → opportunity → roadmap_item → prd → release → metric/value_report
-- Every core table carries a mandatory FK to its parent. That constraint IS
-- the product: discovery cannot become loose notes.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type stage_key as enum (
  'executive_alignment','intake_triage','workflow_discovery',
  'prioritization_roadmap','build_planning','release_adoption','value_realization'
);
create type stage_status as enum ('not_started','in_progress','blocked','complete');
create type engagement_status as enum ('active','paused','complete','archived');
create type pain_level as enum ('low','medium','high','critical');
create type automation_potential as enum ('none','low','medium','high');
create type roadmap_bucket as enum ('30','60','90','later','not_recommended');
create type quadrant as enum ('quick_win','strategic_bet','risky_important','defer','do_not_build');
create type prd_status as enum ('draft','in_review','approved','handed_off');
create type artifact_kind as enum ('document','screenshot','recording','spreadsheet','diagram','link','other');
create type stakeholder_role as enum ('executive_sponsor','department_head','sme','it','bpo_lead','other');

-- ---------------------------------------------------------------------------
-- 1. Client / Agency
-- ---------------------------------------------------------------------------
create table client (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Engagement
-- ---------------------------------------------------------------------------
create table engagement (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references client(id) on delete cascade,
  name text not null,
  status engagement_status not null default 'active',
  transformation_thesis text,
  started_on date,
  target_end date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on engagement (client_id);

-- Per-engagement stage tracker (exactly 7 rows per engagement, auto-seeded)
create table engagement_stage (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  stage stage_key not null,
  position smallint not null,
  status stage_status not null default 'not_started',
  checklist jsonb not null default '[]',     -- [{text, done}]
  exit_criteria jsonb not null default '[]',  -- [{text, met}]
  primary_output_ref text,
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (engagement_id, stage)
);
create index on engagement_stage (engagement_id);

-- Auto-create the 7 stages whenever an engagement is created. The methodology
-- is encoded in the DB, not left to application code to remember.
create or replace function seed_engagement_stages()
returns trigger language plpgsql as $$
begin
  insert into engagement_stage (engagement_id, stage, position) values
    (new.id, 'executive_alignment',     1),
    (new.id, 'intake_triage',           2),
    (new.id, 'workflow_discovery',      3),
    (new.id, 'prioritization_roadmap',  4),
    (new.id, 'build_planning',          5),
    (new.id, 'release_adoption',        6),
    (new.id, 'value_realization',       7);
  return new;
end;
$$;
create trigger trg_seed_stages after insert on engagement
  for each row execute function seed_engagement_stages();

-- ---------------------------------------------------------------------------
-- 3. Executive Objective
-- ---------------------------------------------------------------------------
create table executive_objective (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  title text not null,
  description text,
  exec_priority smallint check (exec_priority between 1 and 5),
  success_metrics jsonb not null default '[]', -- [{metric, baseline, target, unit}]
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on executive_objective (engagement_id);

-- ---------------------------------------------------------------------------
-- 4. Department
-- ---------------------------------------------------------------------------
create table department (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  name text not null,
  purpose text,
  serves_clients text,
  triage_tier smallint,                 -- 1 = highest priority for onsite
  intake_summary text,
  systems jsonb not null default '[]',  -- ["AMS","Outlook",...]
  bpo_involved boolean not null default false,
  stage_status text,                    -- free-text e.g. "Intake complete, onsite scheduled"
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on department (engagement_id);

-- ---------------------------------------------------------------------------
-- 5. Stakeholder / SME
-- ---------------------------------------------------------------------------
create table stakeholder (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  department_id uuid references department(id) on delete set null,
  name text not null,
  title text,
  role stakeholder_role not null default 'sme',
  email text,
  availability text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on stakeholder (engagement_id);
create index on stakeholder (department_id);

-- ---------------------------------------------------------------------------
-- 6. Questionnaire response
-- ---------------------------------------------------------------------------
create table questionnaire_response (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references department(id) on delete cascade,
  respondent_id uuid references stakeholder(id) on delete set null,
  answers jsonb not null default '{}',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on questionnaire_response (department_id);

-- ---------------------------------------------------------------------------
-- 7. Workflow (the richest object)
-- ---------------------------------------------------------------------------
create table workflow (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references department(id) on delete cascade,
  executive_objective_id uuid references executive_objective(id) on delete set null,
  name text not null,
  business_purpose text,
  trigger text,
  inputs jsonb not null default '[]',
  systems_touched jsonb not null default '[]',
  steps jsonb not null default '[]',          -- [{n, description, system, owner}]
  handoffs jsonb not null default '[]',
  exceptions jsonb not null default '[]',
  approval_points jsonb not null default '[]',
  outputs jsonb not null default '[]',
  current_owner text,
  bpo_involvement text,
  frequency text,
  est_time_spent_hours numeric,
  pain_level pain_level,
  automation_potential automation_potential,
  risks jsonb not null default '[]',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on workflow (department_id);
create index on workflow (executive_objective_id);

-- ---------------------------------------------------------------------------
-- 8. Artifact (polymorphic via nullable FKs)
-- ---------------------------------------------------------------------------
create table artifact (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  department_id uuid references department(id) on delete cascade,
  workflow_id uuid references workflow(id) on delete cascade,
  kind artifact_kind not null default 'document',
  title text not null,
  url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on artifact (engagement_id);
create index on artifact (workflow_id);

-- ---------------------------------------------------------------------------
-- 9. Opportunity (derived from a workflow; 7 BV + 8 feasibility inputs)
-- ---------------------------------------------------------------------------
create table opportunity (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references workflow(id) on delete cascade,
  title text not null,
  hypothesis text,
  status text not null default 'identified',

  -- Business Value inputs (0-5; higher = better)
  bv_cost_reduction      smallint check (bv_cost_reduction between 0 and 5),
  bv_hours_saved         smallint check (bv_hours_saved between 0 and 5),
  bv_avoided_hires       smallint check (bv_avoided_hires between 0 and 5),
  bv_bpo_spend_reduction smallint check (bv_bpo_spend_reduction between 0 and 5),
  bv_risk_reduction      smallint check (bv_risk_reduction between 0 and 5),
  bv_exec_priority       smallint check (bv_exec_priority between 0 and 5),
  bv_client_experience   smallint check (bv_client_experience between 0 and 5),

  -- Feasibility inputs (0-5). NOTE: integration_complexity, change_mgmt_difficulty,
  -- compliance_risk, build_complexity are "higher = WORSE" and get inverted in the view.
  fe_process_clarity        smallint check (fe_process_clarity between 0 and 5),
  fe_data_availability      smallint check (fe_data_availability between 0 and 5),
  fe_system_access          smallint check (fe_system_access between 0 and 5),
  fe_integration_complexity smallint check (fe_integration_complexity between 0 and 5),
  fe_change_mgmt_difficulty smallint check (fe_change_mgmt_difficulty between 0 and 5),
  fe_compliance_risk        smallint check (fe_compliance_risk between 0 and 5),
  fe_sme_availability       smallint check (fe_sme_availability between 0 and 5),
  fe_build_complexity       smallint check (fe_build_complexity between 0 and 5),

  score_weights jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on opportunity (workflow_id);

-- ---------------------------------------------------------------------------
-- Scoring views — the only "business logic" in the DB, centralized & tunable.
-- ---------------------------------------------------------------------------
create view opportunity_scored as
select o.*,
  round(
    (coalesce(bv_cost_reduction,0) + coalesce(bv_hours_saved,0)
   + coalesce(bv_avoided_hires,0) + coalesce(bv_bpo_spend_reduction,0)
   + coalesce(bv_risk_reduction,0) + coalesce(bv_exec_priority,0)
   + coalesce(bv_client_experience,0)) / 7.0 * 20
  )::int as business_value_score,
  round(
    (coalesce(fe_process_clarity,0) + coalesce(fe_data_availability,0)
   + coalesce(fe_system_access,0)
   + (5 - coalesce(fe_integration_complexity,5))
   + (5 - coalesce(fe_change_mgmt_difficulty,5))
   + (5 - coalesce(fe_compliance_risk,5))
   + coalesce(fe_sme_availability,0)
   + (5 - coalesce(fe_build_complexity,5))) / 8.0 * 20
  )::int as feasibility_score
from opportunity o;

create view opportunity_quadrant as
select s.*,
  (case
    when coalesce(fe_compliance_risk,0) >= 4 and business_value_score < 60 then 'do_not_build'
    when business_value_score >= 60 and feasibility_score >= 60 then 'quick_win'
    when business_value_score >= 60 and feasibility_score <  60 then 'strategic_bet'
    when business_value_score <  60 and feasibility_score >= 60 then 'defer'
    else 'risky_important'
  end)::quadrant as quadrant
from opportunity_scored s;

-- ---------------------------------------------------------------------------
-- 10. Roadmap item (derived from an opportunity)
-- ---------------------------------------------------------------------------
create table roadmap_item (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunity(id) on delete cascade,
  engagement_id uuid not null references engagement(id) on delete cascade, -- denormalized for board queries
  bucket roadmap_bucket not null default 'later',
  quadrant_snapshot quadrant,
  what text,
  why text,
  expected_value text,
  department_id uuid references department(id) on delete set null,
  owner text,
  dependencies jsonb not null default '[]',
  risks jsonb not null default '[]',
  complexity text,
  release_plan text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on roadmap_item (engagement_id);
create unique index on roadmap_item (opportunity_id);

-- ---------------------------------------------------------------------------
-- 11. PRD (derived from a roadmap item)
-- ---------------------------------------------------------------------------
create table prd (
  id uuid primary key default gen_random_uuid(),
  roadmap_item_id uuid not null references roadmap_item(id) on delete cascade,
  title text not null,
  status prd_status not null default 'draft',

  problem_statement text,
  current_state text,
  future_state text,
  target_users text,
  inputs text,
  outputs text,
  systems text,
  approval_points text,
  exception_paths text,
  mvp_scope text,
  acceptance_criteria text,
  success_metrics text,
  risks text,
  open_questions text,

  generated_by text,
  generation_input jsonb,
  raw_draft text,
  generated_at timestamptz,
  edited_by_human boolean not null default false,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on prd (roadmap_item_id);

-- ---------------------------------------------------------------------------
-- 12-15. Release, training, metric, value report
-- ---------------------------------------------------------------------------
create table release (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  prd_id uuid references prd(id) on delete set null,
  department_id uuid references department(id) on delete set null,
  name text not null,
  release_notes text,
  training_status text,
  adoption_status text,
  released_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on release (engagement_id);

create table training_package (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references release(id) on delete cascade,
  contents jsonb not null default '[]',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table metric (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  executive_objective_id uuid references executive_objective(id) on delete set null,
  roadmap_item_id uuid references roadmap_item(id) on delete set null,
  name text not null,
  unit text,
  baseline numeric,
  target numeric,
  current numeric,
  as_of date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on metric (engagement_id);

create table executive_value_report (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagement(id) on delete cascade,
  period_month date not null,
  summary text,
  metric_snapshot jsonb,
  generated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (engagement_id, period_month)
);
create index on executive_value_report (engagement_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers for every table that has the column
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'client','engagement','engagement_stage','executive_objective','department',
    'stakeholder','questionnaire_response','workflow','artifact','opportunity',
    'roadmap_item','prd','release','training_package','metric','executive_value_report'
  ] loop
    execute format(
      'create trigger trg_%1$s_updated before update on %1$s
         for each row execute function set_updated_at();', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS: enabled-but-permissive on every table. Real policies drop in later;
-- for now the single user works cleanly and nothing is accidentally public.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'client','engagement','engagement_stage','executive_objective','department',
    'stakeholder','questionnaire_response','workflow','artifact','opportunity',
    'roadmap_item','prd','release','training_package','metric','executive_value_report'
  ] loop
    execute format('alter table %I enable row level security;', t);
    execute format('create policy %I on %I for all using (true) with check (true);',
      'permissive_' || t, t);
  end loop;
end $$;
