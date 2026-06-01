import { Card } from "@/components/ui/primitives";

/** Shown when Supabase env isn't configured yet, or a connection fails. */
export function SetupNotice({ detail }: { detail?: string }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <Card className="p-8">
        <h1 className="text-lg font-semibold">Finish setup</h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          FDE OS can&apos;t reach its database yet. Add your credentials to{" "}
          <code className="rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 text-xs">.env.local</code>{" "}
          and restart <code className="rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 text-xs">npm run dev</code>.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-[var(--color-ink)]">
          <li>Create a Supabase project, then copy its URL + anon + service-role keys.</li>
          <li>Apply the schema (<code className="text-xs">supabase/migrations/0001_init.sql</code>) and seed (<code className="text-xs">supabase/seed.sql</code>).</li>
          <li>Add your <code className="text-xs">ANTHROPIC_API_KEY</code> for PRD generation.</li>
        </ol>
        <p className="mt-4 text-xs text-[var(--color-ink-faint)]">See README.md for the exact commands.</p>
        {detail ? (
          <pre className="mt-4 overflow-auto rounded-lg bg-[var(--color-bg)] p-3 text-xs text-[var(--color-bad)]">{detail}</pre>
        ) : null}
      </Card>
    </div>
  );
}
