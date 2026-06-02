"use client";

import { useState, useTransition } from "react";
import { saveRetrospectiveNotes } from "@/actions/engagement";

export function ProjectRetrospective({
  engagementId,
  initialNotes,
}: {
  engagementId: string;
  initialNotes: string;
}) {
  const [, start] = useTransition();
  const [local, setLocal] = useState(initialNotes);

  return (
    <div>
      {/* Separator */}
      <div style={{ height: "1px", background: "var(--color-border)", margin: "2rem 0 1.75rem" }} />

      {/* Card */}
      <div style={{
        background: "var(--color-surface)",
        border: "1.5px solid var(--color-border)",
        borderLeft: "4px solid rgba(38,16,255,0.35)",
        borderRadius: "var(--radius-lg)",
        padding: "1.5rem 1.625rem",
        boxShadow: "0 1px 6px var(--color-shadow)",
      }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem", marginBottom: "0.5rem" }}>
          <div>
            <h2 style={{
              margin: 0,
              fontFamily: "var(--font-sans)",
              fontSize: "1.125rem",
              fontWeight: 800,
              color: "var(--color-text)",
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
            }}>
              Project Retrospective
            </h2>
            <p style={{
              margin: "0.375rem 0 0",
              fontSize: "0.875rem",
              color: "var(--color-text-muted)",
              lineHeight: 1.6,
              maxWidth: "480px",
            }}>
              Complete this when the engagement wraps to capture what worked, what to reuse, and lessons for the next FDE.
            </p>
          </div>

          <a
            href="https://docs.google.com/document/d/1_coN7KoNAdvRn1F7LeMLgpNUhrgju4C4dNOMGy2QdHw/edit?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--color-electric-blue)",
              textDecoration: "none",
              padding: "0.25rem 0.625rem",
              background: "var(--color-blue-soft)",
              border: "1px solid var(--color-blue-mid)",
              borderRadius: "0.375rem",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            <DocIcon />
            Open document →
          </a>
        </div>

        {/* Helper text if empty */}
        {!local && (
          <p style={{
            margin: "0.875rem 0 0.375rem",
            fontSize: "0.8125rem",
            color: "var(--color-text-muted)",
            lineHeight: 1.5,
          }}>
            Fill out the retrospective template above, then paste your completed document link or notes below.
          </p>
        )}

        {/* Output box */}
        <div style={{
          marginTop: "0.875rem",
          background: "var(--color-bg)",
          border: "1.5px solid var(--color-border)",
          borderRadius: "var(--radius)",
          padding: "0.875rem 1rem",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.625rem" }}>
            <div style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: local ? "var(--color-electric-blue)" : "var(--color-border-strong)",
              flexShrink: 0,
            }} />
            <span style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--color-text-muted)",
            }}>
              Retrospective notes
            </span>
          </div>
          <textarea
            rows={local ? 4 : 2}
            value={local}
            placeholder="Paste the link to your completed retrospective document, or write key takeaways here…"
            onChange={e => setLocal(e.target.value)}
            onBlur={() => start(async () => { await saveRetrospectiveNotes(engagementId, local); })}
            style={{
              display: "block",
              background: "transparent",
              border: "none",
              width: "100%",
              resize: "none",
              fontSize: "0.875rem",
              color: "var(--color-text)",
              padding: "0",
              lineHeight: 1.6,
              outline: "none",
              boxShadow: "none",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function DocIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <rect x="1.5" y="0.5" width="7" height="9" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <path d="M3 3.5h4M3 5.5h4M3 7.5h2.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M8 8l1.5 1.5M9.5 8L8 9.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
