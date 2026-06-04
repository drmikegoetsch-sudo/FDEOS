-- Work items: unit economics per workflow/task discovered during engagement.
-- Feeds Stage 4 ROI scoring and Stage 7 value tracking.
create table work_item (
  id                       uuid primary key default gen_random_uuid(),
  engagement_id            uuid not null references engagement(id) on delete cascade,
  name                     text not null,
  department_name          text,
  labor_type               text not null default 'internal'
                             check (labor_type in ('internal','outsourced','mixed')),

  -- Volume
  volume_per_month         numeric,                  -- occurrences per month

  -- Time
  time_per_item_minutes    numeric,                  -- minutes per single occurrence

  -- Internal cost inputs
  annual_salary            numeric,                  -- fully-loaded via × 1.4 factor

  -- Outsourced cost inputs
  outsourced_cost_per_item numeric,                  -- vendor rate per occurrence

  notes                    text,
  sort_order               int not null default 0,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create index on work_item (engagement_id);

-- updated_at trigger
create trigger trg_work_item_updated before update on work_item
  for each row execute function set_updated_at();

-- RLS: permissive (same pattern as other tables)
alter table work_item enable row level security;
create policy permissive_work_item on work_item for all using (true) with check (true);

-- Grants
grant all privileges on table work_item to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
