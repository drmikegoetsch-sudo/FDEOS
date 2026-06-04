import Link from "next/link";
import { notFound } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/actions/auth";
import { SoterIcon, SoterLogo } from "@/app/engagements/page";

export const dynamic = "force-dynamic";

export default async function EngagementLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ engagementId: string }>;
}) {
  if (!isSupabaseConfigured) return <>{children}</>;

  const { engagementId } = await params;
  const supabase = await createClient();
  const { data: eng } = await supabase
    .from("engagement")
    .select("name, logo_url, client:client(name)")
    .eq("id", engagementId)
    .maybeSingle();

  if (!eng) notFound();
  const clientName = (eng.client as unknown as { name: string } | null)?.name;
  const logoUrl = (eng as unknown as { logo_url?: string | null }).logo_url;

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      <header style={{
        padding: "0 1.75rem",
        height: "56px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
        position: "sticky", top: 0, zIndex: 20,
      }}>
        {/* Left: logo + breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", minWidth: 0 }}>
          <Link href="/engagements" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "0.625rem", flexShrink: 0 }}>
            <SoterIcon size={24} />
            <SoterLogo height={18} variant="blk" />
          </Link>

          <span style={{ color: "var(--color-border-strong)", fontSize: "1rem", flexShrink: 0 }}>/</span>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", minWidth: 0, overflow: "hidden" }}>
            {logoUrl && (
              <div style={{ width: "22px", height: "22px", borderRadius: "4px", overflow: "hidden", flexShrink: 0, border: "1px solid var(--color-border)" }}>
                <img src={logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              </div>
            )}
            {clientName && (
              <span style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", whiteSpace: "nowrap", flexShrink: 0 }}>
                {clientName}
              </span>
            )}
            <span style={{
              fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.875rem",
              color: "var(--color-text)", whiteSpace: "nowrap",
              overflow: "hidden", textOverflow: "ellipsis",
              letterSpacing: "-0.01em",
            }}>
              {eng.name}
            </span>
          </div>
        </div>

        {/* Right: work items + settings + back + sign out */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexShrink: 0 }}>
          <Link href={`/e/${engagementId}/work-items`} style={{
            display: "flex", alignItems: "center", gap: "0.375rem",
            fontSize: "0.875rem", color: "var(--color-text-muted)", textDecoration: "none",
            fontWeight: 500,
          }}>
            <WorkItemsIcon />
            <span>Work Items</span>
          </Link>
          <Link href={`/e/${engagementId}/settings`} style={{
            display: "flex", alignItems: "center", gap: "0.375rem",
            fontSize: "0.875rem", color: "var(--color-text-muted)", textDecoration: "none",
            fontWeight: 500,
          }}>
            <SettingsIcon />
            <span>Settings</span>
          </Link>
          <Link href="/engagements" style={{
            fontSize: "0.8125rem", color: "var(--color-text-muted)", textDecoration: "none", fontWeight: 500,
          }}>
            ← All
          </Link>
          <form action={signOut}>
            <button type="submit" style={{
              background: "none", border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-sm)", padding: "0.3rem 0.75rem",
              fontSize: "0.8125rem", color: "var(--color-text-muted)",
              fontFamily: "var(--font-sans)", fontWeight: 500, cursor: "pointer",
            }}>
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}

function WorkItemsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <rect x="1" y="2" width="13" height="2.5" rx="1" fill="currentColor" opacity="0.9"/>
      <rect x="1" y="6.25" width="9" height="2.5" rx="1" fill="currentColor" opacity="0.7"/>
      <rect x="1" y="10.5" width="6" height="2.5" rx="1" fill="currentColor" opacity="0.5"/>
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <circle cx="7.5" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M7.5 1.5V3M7.5 12V13.5M13.5 7.5H12M3 7.5H1.5M11.7 3.3L10.6 4.4M4.4 10.6L3.3 11.7M11.7 11.7L10.6 10.6M4.4 4.4L3.3 3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}
