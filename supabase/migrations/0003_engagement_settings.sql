-- Add logo and archived_at to engagement
alter table engagement add column if not exists logo_url text;
alter table engagement add column if not exists archived_at timestamptz;
