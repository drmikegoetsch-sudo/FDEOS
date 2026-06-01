import { signIn } from "@/actions/auth";
import { SoterIcon, SoterLogo } from "@/app/engagements/page";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--color-bg)",
      display: "flex",
      flexDirection: "column",
    }}>
      <header style={{
        padding: "0 2rem",
        height: "56px",
        display: "flex",
        alignItems: "center",
        gap: "0.625rem",
        background: "var(--color-surface)",
        borderBottom: "1px solid var(--color-border)",
      }}>
        <SoterIcon size={28} />
        <span style={{
          fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1rem",
          color: "var(--color-text)", letterSpacing: "-0.02em",
        }}>
          FDE OS
        </span>
      </header>

      <main style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
      }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>
          <div style={{ marginBottom: "2rem", textAlign: "center" }}>
            <SoterLogo height={28} variant="main" />
          </div>

          <div style={{
            background: "var(--color-surface)",
            border: "1.5px solid var(--color-border)",
            borderRadius: "var(--radius-lg)",
            padding: "2rem",
            boxShadow: "0 1px 6px var(--color-shadow)",
          }}>
            <h1 style={{
              fontFamily: "var(--font-sans)",
              fontSize: "1.375rem",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: "var(--color-text)",
              margin: "0 0 0.25rem",
            }}>
              Sign in
            </h1>
            <p style={{
              color: "var(--color-text-muted)",
              fontSize: "0.875rem",
              margin: "0 0 1.75rem",
            }}>
              Use your SoterAI account to continue.
            </p>

            {error && (
              <div style={{
                background: "var(--color-bad-soft)",
                border: "1px solid var(--color-bad)",
                borderRadius: "var(--radius-sm)",
                padding: "0.625rem 0.875rem",
                marginBottom: "1.25rem",
                fontSize: "0.875rem",
                color: "var(--color-bad)",
              }}>
                {error}
              </div>
            )}

            <form action={signIn} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                <label style={{
                  fontSize: "0.8125rem", fontWeight: 600,
                  color: "var(--color-text-muted)", letterSpacing: "0.01em",
                }}>
                  Email
                </label>
                <input
                  name="email"
                  type="email"
                  placeholder="you@soteranalytics.com"
                  required
                  autoComplete="email"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                <label style={{
                  fontSize: "0.8125rem", fontWeight: 600,
                  color: "var(--color-text-muted)", letterSpacing: "0.01em",
                }}>
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
              </div>

              <button
                type="submit"
                style={{
                  marginTop: "0.25rem",
                  padding: "0.7rem 1.375rem",
                  background: "var(--color-electric-blue)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  fontFamily: "var(--font-sans)",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  cursor: "pointer",
                  letterSpacing: "-0.01em",
                  width: "100%",
                }}
              >
                Sign in →
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
