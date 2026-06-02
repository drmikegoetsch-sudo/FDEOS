"use client";

import { useState, useTransition, useRef } from "react";
import { mergeChecklistGrouped, STAGE_LABELS, type ChecklistItemState, type ChecklistFile, type MergedItem } from "@/lib/checklist";
import {
  toggleChecklistItem, saveItemNote, saveStageOutput,
  markStageComplete, reopenStage,
  uploadChecklistFile, removeChecklistFile,
} from "@/actions/engagement";
import type { StageKey, StageStatus } from "@/lib/database.types";

export interface StageData {
  stage: StageKey;
  status: StageStatus;
  checklist: ChecklistItemState[];
  primary_output_ref: string | null;
  notes: string | null;
  completed_at: string | null;
}

const ORDER: StageKey[] = [
  "executive_alignment","intake_triage","workflow_discovery",
  "prioritization_roadmap","build_planning","release_adoption","value_realization",
];

export function StageAccordion({ engagementId, stages }: { engagementId: string; stages: StageData[] }) {
  const sorted = ORDER.map(k => stages.find(s => s.stage === k)!).filter(Boolean);
  const defaultOpen = sorted.find(s => s.status === "in_progress" || s.status === "blocked")?.stage
    ?? sorted.find(s => s.status !== "complete")?.stage ?? null;
  const [open, setOpen] = useState<StageKey | null>(defaultOpen);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
      {sorted.map(s => (
        <StageCard
          key={s.stage}
          engagementId={engagementId}
          data={s}
          isOpen={open === s.stage}
          onToggle={() => setOpen(open === s.stage ? null : s.stage)}
        />
      ))}
    </div>
  );
}

function StageCard({ engagementId, data, isOpen, onToggle }: {
  engagementId: string; data: StageData; isOpen: boolean; onToggle: () => void;
}) {
  const [, start] = useTransition();
  const meta = STAGE_LABELS[data.stage];
  const groups = mergeChecklistGrouped(data.stage, data.checklist);
  const allItems: MergedItem[] = groups.flatMap(g => g.items);
  const doneCount = allItems.filter(i => i.done).length;
  const total = allItems.length;
  const allDone = doneCount === total;
  const isComplete = data.status === "complete";
  const isActive = data.status === "in_progress" || data.status === "blocked";

  return (
    <div style={{
      background: "var(--color-surface)",
      border: `1.5px solid ${isOpen ? "var(--color-electric-blue)" : isComplete ? "rgba(58,107,82,0.2)" : "var(--color-border)"}`,
      borderRadius: "var(--radius-lg)",
      boxShadow: isOpen
        ? "0 4px 20px rgba(38,16,255,0.08), 0 1px 4px var(--color-shadow)"
        : "0 1px 6px var(--color-shadow)",
      overflow: "hidden",
      transition: "border-color 0.2s, box-shadow 0.2s",
    }}>
      {/* Header */}
      <button type="button" onClick={onToggle} style={{
        width: "100%", textAlign: "left", padding: "1.125rem 1.375rem",
        background: "transparent", border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", gap: "1rem",
      }}>
        <div style={{
          width: "36px", height: "36px", borderRadius: "50%", flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: isComplete ? "var(--color-electric-blue)" : isActive ? "var(--color-blue-soft)" : "var(--color-bg)",
          border: isComplete ? "none" : isActive ? "2px solid var(--color-electric-blue)" : "1.5px solid var(--color-border-strong)",
        }}>
          {isComplete ? <CheckSVG /> : (
            <span style={{ fontSize: "0.875rem", fontWeight: 700, color: isActive ? "var(--color-electric-blue)" : "var(--color-text-faint)" }}>
              {meta.number}
            </span>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexWrap: "wrap" }}>
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1rem", color: isComplete ? "var(--color-text-muted)" : "var(--color-text)", letterSpacing: "-0.01em" }}>
              {meta.name}
            </span>
            <StatusBadge status={data.status} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.2rem" }}>
            {doneCount > 0 && <MiniBar done={doneCount} total={total} />}
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-faint)" }}>{doneCount}/{total} · {meta.output}</span>
          </div>
        </div>
        <span style={{ color: "var(--color-text-faint)", fontSize: "1.125rem", flexShrink: 0, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.25s", lineHeight: 1 }}>▾</span>
      </button>

      {/* Body */}
      {isOpen && (
        <div style={{ borderTop: "1px solid var(--color-surface-2)", padding: "1.25rem 1.375rem 1.5rem" }}>
          <p style={{ margin: "0 0 1.375rem", fontSize: "0.9rem", color: "var(--color-text-muted)", lineHeight: 1.65 }}>
            {meta.goal}
          </p>

          {/* Stage 3 repeatable templates */}
          {data.stage === "workflow_discovery" && (
            <div style={{ marginBottom: "1.375rem" }}>
              <div style={{
                fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em",
                textTransform: "uppercase", color: "var(--color-text-faint)",
                marginBottom: "0.625rem", paddingLeft: "0.125rem",
              }}>
                Templates
              </div>
              <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap" }}>
                {WORKFLOW_DISCOVERY_TEMPLATES.map(t => (
                  <a
                    key={t.url}
                    href={t.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex", flexDirection: "column", gap: "0.2rem",
                      padding: "0.625rem 0.875rem",
                      background: "var(--color-blue-soft)",
                      border: "1px solid var(--color-blue-mid)",
                      borderRadius: "0.625rem",
                      textDecoration: "none",
                      minWidth: "160px",
                      flex: "1 1 160px",
                      maxWidth: "260px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <DocIcon />
                      <span style={{
                        fontSize: "0.8125rem", fontWeight: 700,
                        color: "var(--color-electric-blue)",
                        letterSpacing: "-0.01em",
                      }}>
                        {t.label} →
                      </span>
                    </div>
                    <span style={{
                      fontSize: "0.75rem",
                      color: "var(--color-text-muted)",
                      lineHeight: 1.4,
                    }}>
                      {t.hint}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Progress */}
          <div style={{ marginBottom: "1.375rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: 500, color: allDone ? "var(--color-electric-blue)" : "var(--color-text-muted)", marginBottom: "0.4rem" }}>
              <span>Checklist</span>
              <span>{doneCount} of {total} complete</span>
            </div>
            <div style={{ height: "6px", background: "var(--color-surface-2)", borderRadius: "3px", overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: "3px",
                width: `${total > 0 ? (doneCount / total) * 100 : 0}%`,
                background: allDone ? "var(--color-electric-blue)" : "linear-gradient(90deg, var(--color-electric-blue), rgba(38,16,255,0.35))",
                transition: "width 0.4s cubic-bezier(0.4,0,0.2,1)",
              }} />
            </div>
          </div>

          {/* Grouped items */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.625rem" }}>
            {groups.map((group, gi) => (
              <div key={gi}>
                {/* Only show group label when there are multiple groups */}
                {groups.length > 1 && (
                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em",
                    textTransform: "uppercase", color: "var(--color-text-faint)",
                    marginBottom: "0.5rem", paddingLeft: "0.125rem",
                  }}>
                    {group.label}
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                  {group.items.map(item => (
                    <CheckItem
                      key={item.id}
                      engagementId={engagementId}
                      stage={data.stage}
                      id={item.id}
                      text={item.text}
                      done={item.done}
                      notes={item.notes ?? ""}
                      files={item.files ?? []}
                      onToggle={done => start(async () => { await toggleChecklistItem(engagementId, data.stage, item.id, done); })}
                      onNote={notes => start(async () => { await saveItemNote(engagementId, data.stage, item.id, notes); })}
                      onUpload={async (fd) => uploadChecklistFile(engagementId, data.stage, item.id, fd)}
                      onRemoveFile={url => start(async () => { await removeChecklistFile(engagementId, data.stage, item.id, url); })}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Primary output */}
          <PrimaryOutput engagementId={engagementId} stage={data.stage} label={meta.output} value={data.primary_output_ref ?? ""} />

          {/* Actions */}
          <div style={{ marginTop: "1.125rem", display: "flex", alignItems: "center", gap: "0.875rem" }}>
            {!isComplete ? (
              <button type="button" onClick={() => start(async () => { await markStageComplete(engagementId, data.stage); })} style={{
                padding: "0.6rem 1.25rem",
                background: allDone ? "var(--color-electric-blue)" : "var(--color-surface)",
                color: allDone ? "#fff" : "var(--color-text-muted)",
                border: `1.5px solid ${allDone ? "var(--color-electric-blue)" : "var(--color-border-strong)"}`,
                borderRadius: "var(--radius-sm)", fontWeight: 600, fontSize: "0.875rem", cursor: "pointer",
                boxShadow: allDone ? "0 2px 8px rgba(38,16,255,0.25)" : "none", transition: "all 0.2s",
              }}>
                {allDone ? "✓ Mark stage complete" : "Mark stage complete"}
              </button>
            ) : (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div style={{ background: "var(--color-electric-blue)", color: "#fff", width: "20px", height: "20px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px" }}>✓</div>
                  <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-electric-blue)" }}>Stage complete</span>
                  {data.completed_at && (
                    <span style={{ fontSize: "0.8125rem", color: "var(--color-text-faint)" }}>
                      · {new Date(data.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  )}
                </div>
                <button type="button" onClick={() => start(async () => { await reopenStage(engagementId, data.stage); })} style={{
                  padding: "0.4rem 0.875rem", background: "transparent", color: "var(--color-text-faint)",
                  border: "1.5px solid var(--color-border-strong)", borderRadius: "var(--radius-sm)", fontSize: "0.8125rem", cursor: "pointer",
                }}>
                  Reopen
                </button>
              </>
            )}
            {!allDone && !isComplete && doneCount > 0 && (
              <span style={{ fontSize: "0.8125rem", color: "var(--color-text-faint)" }}>{total - doneCount} remaining</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CheckItem — checkbox + notes + file upload
// ---------------------------------------------------------------------------

function CheckItem({
  engagementId, stage, id, text, done, notes, files,
  onToggle, onNote, onUpload, onRemoveFile,
}: {
  engagementId: string; stage: StageKey; id: string; text: string;
  done: boolean; notes: string; files: ChecklistFile[];
  onToggle: (done: boolean) => void;
  onNote: (notes: string) => void;
  onUpload: (fd: FormData) => Promise<{ error?: string; file?: ChecklistFile }>;
  onRemoveFile: (url: string) => void;
}) {
  const [localDone, setLocalDone] = useState(done);
  const [localNote, setLocalNote] = useState(notes);
  const [localFiles, setLocalFiles] = useState<ChecklistFile[]>(files);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);
  const noteSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function toggle() {
    const next = !localDone;
    setLocalDone(next);
    onToggle(next);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);

    const fd = new FormData();
    fd.append("file", file);
    const result = await onUpload(fd);

    if (result.error) {
      setUploadError(result.error);
    } else if (result.file) {
      setLocalFiles(prev => [...prev, result.file!]);
    }
    setUploading(false);
    // Reset so same file can be re-uploaded if needed
    e.target.value = "";
  }

  function removeFile(url: string) {
    setLocalFiles(prev => prev.filter(f => f.url !== url));
    onRemoveFile(url);
  }

  return (
    <div style={{
      borderRadius: "0.75rem",
      background: localDone ? "rgba(58,107,82,0.05)" : "transparent",
      padding: "0.625rem 0.75rem",
      transition: "background 0.2s",
      border: "1.5px solid transparent",
    }}>
      {/* Row: checkbox + text */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
        <button type="button" onClick={toggle} aria-label={localDone ? "Uncheck" : "Check"} style={{
          width: "20px", height: "20px", flexShrink: 0, marginTop: "2px",
          borderRadius: "5px",
          border: `2px solid ${localDone ? "var(--color-electric-blue)" : "var(--color-border-strong)"}`,
          background: localDone ? "var(--color-electric-blue)" : "var(--color-surface)",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.18s",
          boxShadow: localDone ? "0 1px 4px rgba(38,16,255,0.25)" : "none",
        }}>
          {localDone && (
            <svg width="11" height="8" viewBox="0 0 11 8" fill="none">
              <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>

        <span style={{
          flex: 1, fontSize: "0.9375rem",
          color: localDone ? "var(--color-text-muted)" : "var(--color-text)",
          textDecoration: localDone ? "line-through" : "none", lineHeight: 1.5,
        }}>
          {text}
        </span>
      </div>

      {/* Notes + files — always shown below the item row */}
      <div style={{ marginTop: "0.625rem", marginLeft: "calc(20px + 0.75rem)" }}>
        {/* Notes textarea */}
        <div style={{ position: "relative" }}>
          <textarea
            value={localNote}
            onChange={e => { setLocalNote(e.target.value); setNoteSaved(false); }}
            onBlur={() => {
              onNote(localNote);
              if (noteSaveTimer.current) clearTimeout(noteSaveTimer.current);
              setNoteSaved(true);
              noteSaveTimer.current = setTimeout(() => setNoteSaved(false), 2000);
            }}
            placeholder="Add a note…"
            rows={localNote ? 3 : 1}
            onFocus={e => { if (!localNote) e.currentTarget.rows = 3; }}
            style={{
              display: "block", width: "100%",
              background: "var(--color-bg)",
              border: "1.5px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "0.45rem 0.625rem",
              fontSize: "0.8125rem",
              color: "var(--color-text)",
              lineHeight: 1.55,
              resize: "none",
              outline: "none",
              transition: "border-color 0.15s",
            }}
          />
          {noteSaved && (
            <span style={{
              position: "absolute", bottom: "0.35rem", right: "0.5rem",
              fontSize: "0.7rem", fontWeight: 600,
              color: "var(--color-electric-blue)", opacity: 1,
              pointerEvents: "none",
            }}>
              ✓ Saved
            </span>
          )}
        </div>

        {/* File list */}
        {localFiles.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.5rem" }}>
            {localFiles.map((f, i) => (
              <FileChip key={i} file={f} onRemove={() => removeFile(f.url)} />
            ))}
          </div>
        )}

        {/* Upload button + error */}
        <div style={{ marginTop: "0.5rem", display: "flex", alignItems: "center", gap: "0.625rem" }}>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: "none" }}
            onChange={handleFileChange}
            accept="*/*"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.35rem",
              padding: "0.3rem 0.7rem",
              background: "transparent",
              border: "1.5px solid var(--color-border)",
              borderRadius: "999px",
              fontSize: "0.78rem", fontWeight: 600,
              color: "var(--color-text-muted)",
              cursor: uploading ? "wait" : "pointer",
              transition: "border-color 0.15s, color 0.15s",
            }}
          >
            <PaperclipSVG />
            {uploading ? "Uploading…" : "Attach file"}
          </button>
          {uploadError && (
            <span style={{ fontSize: "0.75rem", color: "var(--color-red, #e0614f)" }}>{uploadError}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FileChip
// ---------------------------------------------------------------------------

function FileChip({ file, onRemove }: { file: ChecklistFile; onRemove: () => void }) {
  const icon = fileIcon(file.type ?? "", file.name);
  const size = file.size ? formatSize(file.size) : null;

  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: "0.375rem",
      padding: "0.3rem 0.5rem 0.3rem 0.625rem",
      background: "var(--color-bg)",
      border: "1.5px solid var(--color-border)",
      borderRadius: "0.5rem",
      maxWidth: "220px",
    }}>
      <span style={{ fontSize: "0.875rem", flexShrink: 0 }}>{icon}</span>
      <a
        href={file.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          fontSize: "0.78rem", fontWeight: 500,
          color: "var(--color-electric-blue)",
          textDecoration: "none",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          flex: 1, minWidth: 0,
        }}
        title={file.name}
      >
        {file.name}
      </a>
      {size && <span style={{ fontSize: "0.7rem", color: "var(--color-text-faint)", flexShrink: 0 }}>{size}</span>}
      <button
        type="button"
        onClick={onRemove}
        title="Remove file"
        style={{
          background: "none", border: "none", cursor: "pointer",
          color: "var(--color-text-faint)", padding: "0 0 0 0.125rem",
          fontSize: "0.875rem", lineHeight: 1, flexShrink: 0,
          display: "flex", alignItems: "center",
        }}
      >
        ×
      </button>
    </div>
  );
}

function fileIcon(type: string, name: string): string {
  const t = type.toLowerCase();
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (t.includes("image") || ["png","jpg","jpeg","gif","webp","svg"].includes(ext)) return "🖼️";
  if (t.includes("pdf") || ext === "pdf") return "📄";
  if (t.includes("spreadsheet") || ["xlsx","csv","xls"].includes(ext)) return "📊";
  if (t.includes("presentation") || ["pptx","ppt"].includes(ext)) return "📋";
  if (t.includes("word") || ["docx","doc"].includes(ext)) return "📝";
  if (t.includes("video") || ["mp4","mov","avi"].includes(ext)) return "🎥";
  if (t.includes("audio") || ["mp3","wav","m4a"].includes(ext)) return "🎵";
  if (t.includes("zip") || ["zip","tar","gz"].includes(ext)) return "🗜️";
  return "📎";
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

// ---------------------------------------------------------------------------
// Primary output
// ---------------------------------------------------------------------------

// Stage-specific document templates
const STAGE_DOC_URLS: Partial<Record<StageKey, { url: string; label: string }>> = {
  executive_alignment: {
    url: "https://docs.google.com/document/d/1HUBiKyAwItZxV2YEwTF9XpfPbGIHepBDBr9utsRhFmM/edit?usp=sharing",
    label: "Executive Objective Document template",
  },
};

// Stage 3 repeatable templates (shown in body, not primary output)
const WORKFLOW_DISCOVERY_TEMPLATES: { url: string; label: string; hint: string }[] = [
  {
    url: "https://docs.google.com/document/d/1zQBKWjtX619KK4vdhag1DAQWI3Pjv2BrhGc454pCUC0/edit?usp=sharing",
    label: "Department Interview",
    hint: "Use for each department onsite session",
  },
  {
    url: "https://docs.google.com/document/d/1blVq-Vv4lPsl7KbNHh5BOyJ0FSHnqN-y78E5QbgsFxg/edit?usp=sharing",
    label: "Workflow Notes",
    hint: "Use for each workflow documented",
  },
];

function PrimaryOutput({ engagementId, stage, label, value }: {
  engagementId: string; stage: StageKey; label: string; value: string;
}) {
  const [, start] = useTransition();
  const [local, setLocal] = useState(value);
  const docTemplate = STAGE_DOC_URLS[stage];

  return (
    <div style={{
      background: "var(--color-bg)",
      border: "1.5px solid var(--color-border)",
      borderRadius: "var(--radius)",
      padding: "0.875rem 1rem",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "0.625rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: local ? "var(--color-electric-blue)" : "var(--color-border-strong)", flexShrink: 0 }} />
          <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--color-text-muted)" }}>
            Primary output: {label}
          </span>
        </div>
        {docTemplate && (
          <a
            href={docTemplate.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.3rem",
              fontSize: "0.75rem", fontWeight: 700,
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
        )}
      </div>

      {docTemplate && !local && (
        <p style={{ margin: "0 0 0.5rem", fontSize: "0.8125rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
          Fill out the template above, then paste your completed document link or notes below.
        </p>
      )}

      <textarea
        rows={local ? 3 : 2} value={local}
        placeholder={docTemplate ? "Paste the link to your completed document…" : "Paste a document link, summarize what was produced, or note where to find it…"}
        onChange={e => setLocal(e.target.value)}
        onBlur={() => start(async () => { await saveStageOutput(engagementId, stage, local); })}
        style={{
          display: "block", background: "transparent", border: "none",
          width: "100%", resize: "none",
          fontSize: "0.875rem", color: "var(--color-text)", padding: "0", lineHeight: 1.6,
          outline: "none", boxShadow: "none",
        }}
      />
    </div>
  );
}

function DocIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <rect x="1.5" y="0.5" width="7" height="9" rx="1" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M3 3.5h4M3 5.5h4M3 7.5h2.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
      <path d="M8 8l1.5 1.5M9.5 8L8 9.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Small reusable pieces
// ---------------------------------------------------------------------------

function MiniBar({ done, total }: { done: number; total: number }) {
  return (
    <div style={{ width: "36px", height: "4px", background: "var(--color-surface-2)", borderRadius: "2px", overflow: "hidden" }}>
      <div style={{ height: "100%", borderRadius: "2px", width: `${(done / total) * 100}%`, background: done === total ? "var(--color-electric-blue)" : "rgba(38,16,255,0.35)" }} />
    </div>
  );
}

function StatusBadge({ status }: { status: StageStatus }) {
  const map: Record<StageStatus, { label: string; color: string; bg: string }> = {
    not_started: { label: "Not started", color: "var(--color-text-faint)",   bg: "var(--color-bg)" },
    in_progress: { label: "In progress", color: "var(--color-electric-blue)",    bg: "var(--color-blue-soft)" },
    blocked:     { label: "Blocked",     color: "#b45309",                   bg: "#fef3c7" },
    complete:    { label: "Complete",    color: "var(--color-electric-blue)",        bg: "var(--color-blue-soft)" },
  };
  const m = map[status];
  return (
    <span style={{
      fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
      padding: "0.2rem 0.55rem", borderRadius: "999px",
      color: m.color, background: m.bg,
      border: `1px solid ${m.color}28`,
    }}>
      {m.label}
    </span>
  );
}

function CheckSVG() {
  return (
    <svg width="14" height="11" viewBox="0 0 14 11" fill="none">
      <path d="M1.5 5.5L5.5 9.5L12.5 1.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function PaperclipSVG() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M11.5 6L6.5 11C5.4 12.1 3.6 12.1 2.5 11C1.4 9.9 1.4 8.1 2.5 7L7.5 2C8.2 1.3 9.3 1.3 10 2C10.7 2.7 10.7 3.8 10 4.5L5.2 9.3C4.8 9.7 4.2 9.7 3.8 9.3C3.4 8.9 3.4 8.3 3.8 7.9L8 3.7"
        stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}
