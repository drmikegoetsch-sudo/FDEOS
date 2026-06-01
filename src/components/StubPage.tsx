import { PageHeader } from "@/components/shell/PageHeader";
import { Card } from "@/components/ui/primitives";

export function StubPage({
  eyebrow, title, description, planned,
}: { eyebrow: string; title: string; description: string; planned: string[] }) {
  return (
    <div className="px-8 py-8">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--color-surface-2)] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">v0 stub</span>
          <span className="text-sm text-[var(--color-ink-muted)]">The data model exists; this surface is intentionally minimal for v0.</span>
        </div>
        <div className="field-label mt-5 mb-2">Planned</div>
        <ul className="flex flex-col gap-1.5">
          {planned.map((p, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-ink-muted)]">
              <span className="mt-1.5 h-1 w-1 rounded-full bg-[var(--color-ink-faint)]" />
              {p}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
