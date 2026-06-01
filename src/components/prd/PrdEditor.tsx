"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Pill } from "@/components/ui/primitives";
import { PRD_SECTIONS, type PrdSectionMap } from "@/lib/domain";
import { updatePrdSection, updatePrdMeta } from "@/actions/prd";
import type { PrdRow, PrdStatus } from "@/lib/database.types";

const PRD_STATUSES: PrdStatus[] = ["draft", "in_review", "approved", "handed_off"];

export function PrdEditor({
  engagementId, roadmapItemId, prd, defaultTitle,
}: {
  engagementId: string;
  roadmapItemId: string;
  prd: PrdRow | null;
  defaultTitle: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [generating, setGenerating] = useState(false);
  const [stream, setStream] = useState("");
  const streamRef = useRef<HTMLDivElement>(null);

  async function generate() {
    setGenerating(true);
    setStream("");
    try {
      const res = await fetch("/api/prd/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ engagementId, roadmapItemId }),
      });
      if (!res.ok || !res.body) {
        const txt = await res.text();
        setStream(`Generation failed: ${txt}`);
        setGenerating(false);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setStream((s) => s + decoder.decode(value, { stream: true }));
        streamRef.current?.scrollTo({ top: streamRef.current.scrollHeight });
      }
      // Server persisted + parsed the PRD; pull the saved sections in.
      router.refresh();
    } catch (e) {
      setStream(`Generation error: ${e instanceof Error ? e.message : e}`);
    } finally {
      setGenerating(false);
    }
  }

  // ---- No PRD yet ----
  if (!prd) {
    return (
      <div className="card p-6">
        {generating || stream ? (
          <StreamView streamRef={streamRef} text={stream} generating={generating} />
        ) : (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="text-sm font-medium">No PRD yet</div>
            <p className="max-w-md text-sm text-[var(--color-ink-muted)]">
              Generate a build-ready PRD from this opportunity&apos;s discovery data. Claude drafts all 14 sections grounded in the workflow, scores, and roadmap framing — you edit from there.
            </p>
            <Button variant="primary" onClick={generate} disabled={generating}>Generate PRD draft</Button>
          </div>
        )}
      </div>
    );
  }

  // ---- PRD exists ----
  return (
    <div className="flex flex-col gap-5">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <input
            className="input max-w-md !text-base font-semibold"
            defaultValue={prd.title || defaultTitle}
            onBlur={(e) => start(async () => { await updatePrdMeta(engagementId, roadmapItemId, prd.id, { title: e.target.value }); })}
          />
        </div>
        <div className="flex items-center gap-3">
          {prd.generated_by ? (
            <span className="text-[11px] text-[var(--color-ink-faint)]">
              {prd.edited_by_human ? "edited · " : ""}v{prd.version} · {prd.generated_by}
            </span>
          ) : null}
          <select
            className="input !py-1.5 !text-xs"
            defaultValue={prd.status}
            onChange={(e) => start(async () => { await updatePrdMeta(engagementId, roadmapItemId, prd.id, { status: e.target.value as PrdStatus }); })}
          >
            {PRD_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
          <Button size="sm" variant="ghost" onClick={generate} disabled={generating}>
            {generating ? "Regenerating…" : "Regenerate"}
          </Button>
        </div>
      </div>

      {(generating || stream) ? (
        <div className="card p-4">
          <div className="field-label mb-2">Regenerating…</div>
          <StreamView streamRef={streamRef} text={stream} generating={generating} />
        </div>
      ) : null}

      <div className="grid gap-4">
        {PRD_SECTIONS.map((sec) => (
          <PrdSection
            key={sec.key}
            heading={sec.heading}
            value={(prd[sec.key] as string | null) ?? ""}
            onSave={(v) => start(async () => { await updatePrdSection(engagementId, roadmapItemId, prd.id, sec.key as keyof PrdSectionMap, v); })}
          />
        ))}
      </div>
    </div>
  );
}

function PrdSection({ heading, value, onSave }: { heading: string; value: string; onSave: (v: string) => void }) {
  return (
    <div className="card p-4">
      <div className="field-label mb-2">{heading}</div>
      <textarea
        className="input min-h-[90px] font-[450] leading-relaxed"
        defaultValue={value}
        onBlur={(e) => { if (e.target.value !== value) onSave(e.target.value); }}
        placeholder="—"
      />
    </div>
  );
}

function StreamView({ streamRef, text, generating }: { streamRef: React.RefObject<HTMLDivElement | null>; text: string; generating: boolean }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {generating ? <Pill color="var(--color-accent)" soft="var(--color-accent-soft)">● drafting</Pill> : null}
      </div>
      <div ref={streamRef} className="max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-lg bg-[var(--color-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--color-ink)]">
        {text || "Connecting…"}
        {generating ? <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-[var(--color-accent)] align-middle" /> : null}
      </div>
    </div>
  );
}
