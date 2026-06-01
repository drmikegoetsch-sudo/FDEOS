"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  renameEngagement, archiveEngagement, unarchiveEngagement,
  uploadEngagementLogo, removeEngagementLogo,
} from "@/actions/engagementSettings";

interface Props {
  engagementId: string;
  initialName: string;
  initialLogo: string | null;
  isArchived: boolean;
}

export function SettingsForm({ engagementId, initialName, initialLogo, isArchived }: Props) {
  const router = useRouter();
  const [, start] = useTransition();

  // Name
  const [name, setName] = useState(initialName);
  const [nameSaved, setNameSaved] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Logo
  const [logo, setLogo] = useState<string | null>(initialLogo);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Archive
  const [archiveConfirm, setArchiveConfirm] = useState(false);
  const [archiving, setArchiving] = useState(false);

  async function saveName() {
    if (name.trim() === initialName.trim()) return;
    const res = await renameEngagement(engagementId, name);
    if (res && "error" in res) { setNameError(res.error ?? null); return; }
    setNameError(null);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    setLogoError(null);
    const fd = new FormData();
    fd.append("logo", file);
    const res = await uploadEngagementLogo(engagementId, fd);
    if (res.error) { setLogoError(res.error); }
    else if (res.url) { setLogo(res.url); }
    setLogoUploading(false);
    e.target.value = "";
  }

  async function handleRemoveLogo() {
    start(async () => { await removeEngagementLogo(engagementId); });
    setLogo(null);
  }

  async function handleArchive() {
    setArchiving(true);
    await archiveEngagement(engagementId);
  }

  async function handleUnarchive() {
    start(async () => { await unarchiveEngagement(engagementId); });
    router.refresh();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

      {/* Logo */}
      <Section title="Engagement logo" subtitle="Displayed on the engagement card and header. PNG, JPG, or SVG up to 5 MB.">
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div style={{
            width: "72px", height: "72px", borderRadius: "var(--radius)",
            border: "1.5px solid var(--color-border)",
            background: "var(--color-bg)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overflow: "hidden", flexShrink: 0,
          }}>
            {logo
              ? <img src={logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              : <span style={{ fontSize: "1.75rem", opacity: 0.25 }}>🏢</span>
            }
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <input ref={logoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleLogoChange} />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={logoUploading}
              style={btnStyle("ghost")}
            >
              {logoUploading ? "Uploading…" : logo ? "Replace logo" : "Upload logo"}
            </button>
            {logo && (
              <button type="button" onClick={handleRemoveLogo} style={btnStyle("danger")}>
                Remove
              </button>
            )}
            {logoError && <span style={{ fontSize: "0.8rem", color: "var(--color-red, #e0614f)" }}>{logoError}</span>}
          </div>
        </div>
      </Section>

      {/* Name */}
      <Section title="Engagement name" subtitle="This is how the engagement appears across the app.">
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
          <div style={{ flex: 1, position: "relative" }}>
            <input
              value={name}
              onChange={e => { setName(e.target.value); setNameSaved(false); setNameError(null); }}
              onBlur={saveName}
              onKeyDown={e => { if (e.key === "Enter") { e.currentTarget.blur(); } }}
              style={{ paddingRight: nameSaved ? "4.5rem" : undefined }}
            />
            {nameSaved && (
              <span style={{
                position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
                fontSize: "0.75rem", fontWeight: 600, color: "var(--color-green)", pointerEvents: "none",
              }}>✓ Saved</span>
            )}
          </div>
          <button type="button" onClick={saveName} style={btnStyle("primary")}>Save</button>
        </div>
        {nameError && <p style={{ margin: "0.5rem 0 0", fontSize: "0.8rem", color: "var(--color-red, #e0614f)" }}>{nameError}</p>}
      </Section>

      {/* Archive */}
      <Section
        title={isArchived ? "Unarchive engagement" : "Archive engagement"}
        subtitle={isArchived
          ? "This engagement is currently archived. Unarchiving will make it active again."
          : "Archived engagements are hidden from the main list. You can unarchive at any time."
        }
        danger={!isArchived}
      >
        {isArchived ? (
          <button type="button" onClick={handleUnarchive} style={btnStyle("ghost")}>
            Unarchive engagement
          </button>
        ) : archiveConfirm ? (
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              Are you sure? This will hide the engagement from your list.
            </span>
            <button type="button" onClick={handleArchive} disabled={archiving} style={btnStyle("danger")}>
              {archiving ? "Archiving…" : "Yes, archive it"}
            </button>
            <button type="button" onClick={() => setArchiveConfirm(false)} style={btnStyle("ghost")}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setArchiveConfirm(true)} style={btnStyle("danger")}>
            Archive engagement
          </button>
        )}
      </Section>
    </div>
  );
}

function Section({ title, subtitle, children, danger }: {
  title: string; subtitle: string; children: React.ReactNode; danger?: boolean;
}) {
  return (
    <div style={{
      background: "var(--color-surface)",
      border: `1.5px solid ${danger ? "rgba(224,97,79,0.2)" : "var(--color-border)"}`,
      borderRadius: "var(--radius-lg)",
      padding: "1.375rem 1.5rem",
      boxShadow: "0 1px 6px var(--color-shadow)",
    }}>
      <div style={{ marginBottom: "1rem" }}>
        <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1rem", color: danger ? "#c0392b" : "var(--color-text)", marginBottom: "0.25rem" }}>
          {title}
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

type BtnVariant = "primary" | "ghost" | "danger";
function btnStyle(v: BtnVariant): React.CSSProperties {
  const base: React.CSSProperties = {
    padding: "0.55rem 1.125rem", borderRadius: "var(--radius-sm)",
    fontWeight: 600, fontSize: "0.875rem", cursor: "pointer",
    border: "1.5px solid transparent", whiteSpace: "nowrap",
    transition: "all 0.15s",
  };
  if (v === "primary") return { ...base, background: "var(--color-green)", color: "#fff", boxShadow: "0 2px 8px rgba(58,107,82,0.25)" };
  if (v === "danger")  return { ...base, background: "transparent", color: "#c0392b", borderColor: "rgba(192,57,43,0.3)" };
  return { ...base, background: "var(--color-bg)", color: "var(--color-text)", borderColor: "var(--color-border-strong)" };
}
