import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createEngagement } from "@/actions/engagement";
import { signOut } from "@/actions/auth";
import { STAGE_LABELS } from "@/lib/checklist";
import type { StageKey, StageStatus } from "@/lib/database.types";

export const dynamic = "force-dynamic";

const ORDER: StageKey[] = [
  "executive_alignment","intake_triage","workflow_discovery",
  "prioritization_roadmap","build_planning","release_adoption","value_realization",
];

export default async function EngagementsPage() {
  if (!isSupabaseConfigured) {
    return (
      <Shell email={null}>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
          Add Supabase credentials to <code>.env.local</code> and restart.
        </p>
      </Shell>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: engagements } = await supabase
    .from("engagement")
    .select("id, name, status, logo_url, client:client(name), stages:engagement_stage(stage, status)")
    .neq("status", "archived")
    .order("created_at", { ascending: false });

  return (
    <Shell email={user?.email ?? null}>
      {/* Hero ─────────────────────────────────────────────── */}
      <div style={{ marginBottom: "2.5rem" }}>
        <div style={{ marginBottom: "1.375rem" }}>
          <SoterLogo height={32} variant="main" />
        </div>
        <h1 style={{
          fontFamily: "var(--font-sans)",
          fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
          fontWeight: 800,
          lineHeight: 1.1,
          color: "var(--color-text)",
          margin: "0 0 0.875rem",
          letterSpacing: "-0.03em",
        }}>
          FDE
          <br />
          <span style={{ color: "var(--color-electric-blue)" }}>Engagement Playbook</span>
        </h1>
        <p style={{
          color: "var(--color-text-muted)",
          maxWidth: "480px",
          fontSize: "0.9375rem",
          lineHeight: 1.65,
          margin: 0,
        }}>
          Run each client engagement through Soter&apos;s seven-stage transformation method — from executive alignment through value realization.
        </p>
      </div>

      {/* Stage track illustration */}
      <div style={{ marginBottom: "2.25rem" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: "6px",
          padding: "1rem 1.25rem",
          background: "var(--color-surface)",
          border: "1.5px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "0 1px 4px var(--color-shadow)",
        }}>
          {ORDER.map((k, i) => (
            <div key={k} style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
              <div style={{
                width: "28px", height: "28px", borderRadius: "50%",
                background: i === 0 || i === 1 ? "var(--color-electric-blue)" : "var(--color-border)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "0.6875rem", fontWeight: 700,
                color: i === 0 || i === 1 ? "#fff" : "var(--color-text-faint)",
              }}>
                {i === 0 || i === 1 ? "✓" : i + 1}
              </div>
              <div style={{
                fontSize: "0.6rem", fontWeight: 600, textAlign: "center",
                color: i === 0 || i === 1 ? "var(--color-electric-blue)" : "var(--color-text-faint)",
                letterSpacing: "0.02em", lineHeight: 1.2,
              }}>
                {STAGE_LABELS[k].shortLabel ?? STAGE_LABELS[k].name.split(" ")[0]}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Engagement list */}
      {engagements && engagements.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.75rem" }}>
          {engagements.map((e) => {
            const stages = (e.stages as unknown as { stage: StageKey; status: StageStatus }[]) ?? [];
            const ordered = ORDER.map(k => stages.find(s => s.stage === k)).filter(Boolean) as { stage: StageKey; status: StageStatus }[];
            const completed = ordered.filter(s => s.status === "complete").length;
            const current = ordered.find(s => s.status === "in_progress" || s.status === "blocked") ?? ordered.find(s => s.status !== "complete");

            return (
              <Link key={e.id} href={`/e/${e.id}`} style={{ textDecoration: "none" }}>
                <div style={{
                  background: "var(--color-surface)",
                  border: "1.5px solid var(--color-border)",
                  borderRadius: "var(--radius-lg)",
                  padding: "1.125rem 1.375rem",
                  boxShadow: "0 1px 6px var(--color-shadow)",
                  borderLeft: `4px solid var(--color-electric-blue)`,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
                    <div style={{
                      width: "40px", height: "40px", borderRadius: "0.5rem",
                      border: "1.5px solid var(--color-border)",
                      background: "var(--color-bg)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      overflow: "hidden", flexShrink: 0,
                    }}>
                      {(e as { logo_url?: string | null }).logo_url
                        ? <img src={(e as { logo_url: string }).logo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                        : <span style={{ fontSize: "1.125rem", opacity: 0.2 }}>🏢</span>
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontFamily: "var(--font-sans)",
                        fontWeight: 700,
                        fontSize: "1rem",
                        color: "var(--color-text)",
                        lineHeight: 1.25,
                        letterSpacing: "-0.01em",
                      }}>
                        {e.name}
                      </div>
                    </div>
                    <div style={{
                      fontSize: "0.75rem", fontWeight: 700, flexShrink: 0,
                      padding: "0.25rem 0.7rem", borderRadius: "999px",
                      color: "var(--color-electric-blue)",
                      background: "var(--color-blue-soft)",
                      border: "1px solid var(--color-blue-mid)",
                    }}>
                      {completed === 7 ? "✓ Complete" : `Stage ${completed + 1} of 7`}
                    </div>
                  </div>

                  <div style={{ marginTop: "0.875rem" }}>
                    <div style={{ display: "flex", gap: "3px", marginBottom: "0.4rem" }}>
                      {ordered.map(s => (
                        <div key={s.stage} style={{
                          flex: 1, height: "4px", borderRadius: "2px",
                          background: s.status === "complete" ? "var(--color-electric-blue)" :
                                      s.status === "in_progress" ? "rgba(38,16,255,0.35)" :
                                      "var(--color-border)",
                        }} />
                      ))}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                      <span>{Math.round((completed / 7) * 100)}% complete</span>
                      {current && (
                        <span style={{ color: "var(--color-electric-blue)", fontWeight: 600 }}>
                          → {STAGE_LABELS[current.stage].name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* New engagement form */}
      <div style={{
        background: "var(--color-surface)",
        border: "1.5px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "1.5rem",
        boxShadow: "0 1px 6px var(--color-shadow)",
      }}>
        <div style={{
          fontFamily: "var(--font-sans)",
          fontWeight: 700, fontSize: "1rem",
          letterSpacing: "-0.01em", marginBottom: "0.375rem",
        }}>
          Start a new engagement
        </div>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem", marginBottom: "1rem", margin: "0 0 1rem" }}>
          Enter the client name to create a new engagement with all seven stages ready.
        </p>
        <form action={createEngagement} style={{ display: "flex", gap: "0.625rem" }}>
          <input name="company" placeholder="Agency or company name" required autoComplete="off" style={{ flex: 1 }} />
          <button type="submit" style={{
            padding: "0.6rem 1.375rem",
            background: "var(--color-electric-blue)",
            color: "#fff", border: "none",
            borderRadius: "var(--radius-sm)",
            fontFamily: "var(--font-sans)",
            fontWeight: 700, fontSize: "0.9375rem",
            cursor: "pointer", whiteSpace: "nowrap",
            letterSpacing: "-0.01em",
          }}>
            Start →
          </button>
        </form>
      </div>
    </Shell>
  );
}

function Shell({ children, email }: { children: React.ReactNode; email: string | null }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      <header style={{
        padding: "0 2rem",
        height: "56px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
          <SoterIcon size={28} />
          <span style={{
            fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1rem",
            color: "var(--color-text)", letterSpacing: "-0.02em",
          }}>
            FDE OS
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {email && (
            <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", fontWeight: 500 }}>
              {email}
            </span>
          )}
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
      <main style={{ maxWidth: "620px", margin: "0 auto", padding: "3rem 1.5rem 6rem" }}>
        {children}
      </main>
    </div>
  );
}

/** Soter icon — three descending bars. Variant: "main" (blue), "blk" (black), "wht" (white). */
export function SoterIcon({ size = 28, variant = "main" }: { size?: number; variant?: "main" | "blk" | "wht" }) {
  const src = `/Soter_Icon-${variant === "main" ? "Main" : variant === "blk" ? "Blk" : "Wht"}.png`;
  return <img src={src} alt="Soter" style={{ display: "block", width: `${size}px`, height: `${size}px`, objectFit: "contain" }} />;
}

/** Full Soter wordmark. Variant: "main" (blue) or "blk" (black). */
export function SoterLogo({ height = 22, variant = "main" }: { height?: number; variant?: "main" | "blk" }) {
  const src = `/Soter_Logo-${variant === "main" ? "Main" : "Blk"}.png`;
  return <img src={src} alt="Soter" style={{ display: "block", height: `${height}px`, width: "auto", objectFit: "contain" }} />;
}
