import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/engagement/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  const supabase = await createClient();

  const { data: eng } = await supabase
    .from("engagement")
    .select("id, name, status, logo_url, archived_at, client:client(name)")
    .eq("id", engagementId)
    .maybeSingle();

  if (!eng) notFound();

  return (
    <div style={{ maxWidth: "640px", margin: "0 auto", padding: "2.5rem 1.5rem 6rem" }}>
      <div style={{ marginBottom: "2rem" }}>
        <Link
          href={`/e/${engagementId}`}
          style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", textDecoration: "none" }}
        >
          ← Back to engagement
        </Link>
        <h1 style={{
          fontFamily: "var(--font-serif)",
          fontSize: "1.5rem",
          fontWeight: 600,
          margin: "0.75rem 0 0.375rem",
          letterSpacing: "-0.02em",
        }}>
          Settings
        </h1>
        <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text-muted)" }}>
          {(eng.client as unknown as { name: string } | null)?.name} · {eng.name}
        </p>
      </div>

      <SettingsForm
        engagementId={engagementId}
        initialName={eng.name}
        initialLogo={eng.logo_url}
        isArchived={eng.status === "archived"}
      />
    </div>
  );
}
