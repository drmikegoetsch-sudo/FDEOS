# FDE OS

An internal app that operationalizes the **Soter FDE Process** — the seven-stage
agency-transformation method. It is *not* a task tracker. It encodes the method
as a derivation chain, and the whole app is built around walking it:

> **objective → department → workflow → opportunity → roadmap item → PRD → release → value**

An FDE runs an entire engagement from one place, and every stage produces the
artifacts, metrics, and decisions needed to move forward.

## What's in v0

Three screens built deeply, on a complete data model:

1. **Engagement Dashboard** — the cockpit: current stage, next decision, spine counts, top quick wins, roadmap snapshot, objectives.
2. **Workflow + Opportunity Workspace** — capture each workflow as a structured object, score derived opportunities on Business Value × Feasibility, watch them land in a live 2×2.
3. **Roadmap + PRD Builder** — promote scored opportunities into 30/60/90 buckets, then generate a build-ready **PRD with Claude** from the discovery data, and edit it section by section.

Departments is a light read-only profile view; Questionnaires and Value are honest stubs (the tables exist).

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase (Postgres) · Anthropic Claude API.

---

## Setup

### 1. Create a Supabase project
At [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. Once it's up, go to **Project Settings → API** and copy:
- Project URL
- `anon` / public key
- `service_role` key (secret)

### 2. Fill in `.env.local`
```
NEXT_PUBLIC_SUPABASE_URL=...          # Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=...     # anon / public key
SUPABASE_SERVICE_ROLE_KEY=...         # service_role key (server-only)
ANTHROPIC_API_KEY=...                 # console.anthropic.com/settings/keys
PRD_MODEL=claude-opus-4-8             # optional override
```

### 3. Apply the schema + seed
**Easiest — Supabase SQL editor:** open the project's **SQL Editor** and run, in order:
1. paste the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) → Run
2. paste the contents of [`supabase/seed.sql`](supabase/seed.sql) → Run

**Or via the Supabase CLI** (already installed):
```bash
supabase link --project-ref <your-project-ref>
supabase db push                      # applies the migration
# then run seed.sql through the SQL editor, or:
psql "$(supabase db url)" -f supabase/seed.sql
```

After the schema is live you can regenerate the typed client to stay in lockstep:
```bash
npm run gen:types
```

### 4. Run it
```bash
npm install
npm run dev          # http://localhost:3000
```

If credentials are missing or wrong, the app renders a **"Finish setup"** screen instead of crashing.

---

## Walk the spine (on the Sterling Risk seed)

1. **Dashboard** → see Sterling Risk mid Stage 3, with departments, workflows, and quick wins.
2. **Workflows** → open *Certificate of Insurance Issuance* → it carries full discovery fields → its opportunity *Automated COI issuance agent* sits in the **Quick win** quadrant. Adjust the score sliders and watch the 2×2 move.
3. **Roadmap** → the COI agent is already placed in the 30-day bucket. Promote another opportunity from the 2×2.
4. **PRD** → from a roadmap card, click **Build PRD → Generate** → Claude streams a 14-section PRD grounded in the workflow + scores + roadmap framing. Edit any section; it saves on blur.

## Architecture notes

- **The spine = foreign keys.** Every core table has a mandatory parent FK; an opportunity can't exist without a workflow, a PRD can't exist without a roadmap item. That constraint is the product. See [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
- **Scoring lives in SQL.** Two views (`opportunity_scored`, `opportunity_quadrant`) are the single source of truth for the 0–100 scores and the quadrant; [`src/lib/scoring.ts`](src/lib/scoring.ts) mirrors them for optimistic UI only.
- **PRD generation is server-only.** The route handler [`src/app/api/prd/generate/route.ts`](src/app/api/prd/generate/route.ts) loads the full chain with the service-role client, streams Claude, and persists the parsed sections + raw draft + input snapshot. The browser only ever sends a `roadmapItemId` — it never sees the prompt or any key.
- **Three Supabase clients, clear boundaries** — `server` (default), `client` (live interactivity), `admin` (server-only, `server-only` guarded).

### Deferred (by design)
RLS policies / real auth · realtime · file-upload UX (artifact links only) · value-report automation & metric ingestion · questionnaire engine · PRD diff viewer · PDF/docx export · multi-engagement analytics.
