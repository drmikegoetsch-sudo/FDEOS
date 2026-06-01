"use client";

import { useState, useTransition } from "react";
import { Pill } from "@/components/ui/primitives";
import { PAIN_META, AUTOMATION_META } from "@/lib/domain";
import { asStringList, asObjectList, linesToList } from "@/lib/json";
import { updateWorkflow } from "@/actions/workflow";
import type { WorkflowRow, PainLevel, AutomationPotential } from "@/lib/database.types";

export function WorkflowFields({
  engagementId, workflow,
}: { engagementId: string; workflow: WorkflowRow }) {
  const [wf, setWf] = useState(workflow);
  const [, startTransition] = useTransition();

  function save(patch: Partial<WorkflowRow>) {
    startTransition(async () => {
      await updateWorkflow(engagementId, workflow.id, patch);
    });
  }
  function set<K extends keyof WorkflowRow>(key: K, value: WorkflowRow[K]) {
    setWf((p) => ({ ...p, [key]: value }));
  }

  const steps = asObjectList(wf.steps);
  const handoffs = asObjectList(wf.handoffs);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business purpose" full>
          <textarea className="input min-h-[60px]" value={wf.business_purpose ?? ""}
            onChange={(e) => set("business_purpose", e.target.value)} onBlur={(e) => save({ business_purpose: e.target.value })} />
        </Field>
        <Field label="Trigger">
          <textarea className="input min-h-[60px]" value={wf.trigger ?? ""}
            onChange={(e) => set("trigger", e.target.value)} onBlur={(e) => save({ trigger: e.target.value })} />
        </Field>
        <Field label="Current owner">
          <input className="input" value={wf.current_owner ?? ""}
            onChange={(e) => set("current_owner", e.target.value)} onBlur={(e) => save({ current_owner: e.target.value })} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Frequency">
          <input className="input" value={wf.frequency ?? ""}
            onChange={(e) => set("frequency", e.target.value)} onBlur={(e) => save({ frequency: e.target.value })} />
        </Field>
        <Field label="Hours / occurrence">
          <input className="input" type="number" step="0.1" value={wf.est_time_spent_hours ?? ""}
            onChange={(e) => set("est_time_spent_hours", e.target.value === "" ? null : Number(e.target.value))}
            onBlur={(e) => save({ est_time_spent_hours: e.target.value === "" ? null : Number(e.target.value) })} />
        </Field>
        <Field label="Pain level">
          <select className="input" value={wf.pain_level ?? ""}
            onChange={(e) => { const v = (e.target.value || null) as PainLevel | null; set("pain_level", v); save({ pain_level: v }); }}>
            <option value="">—</option>
            {Object.entries(PAIN_META).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
          </select>
        </Field>
        <Field label="Automation potential">
          <select className="input" value={wf.automation_potential ?? ""}
            onChange={(e) => { const v = (e.target.value || null) as AutomationPotential | null; set("automation_potential", v); save({ automation_potential: v }); }}>
            <option value="">—</option>
            {Object.entries(AUTOMATION_META).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
          </select>
        </Field>
      </div>

      <Field label="BPO involvement" full>
        <input className="input" value={wf.bpo_involvement ?? ""}
          onChange={(e) => set("bpo_involvement", e.target.value)} onBlur={(e) => save({ bpo_involvement: e.target.value })} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <ListField label="Inputs" value={wf.inputs} onSave={(v) => save({ inputs: v })} onSet={(v) => set("inputs", v)} />
        <ListField label="Systems touched" value={wf.systems_touched} onSave={(v) => save({ systems_touched: v })} onSet={(v) => set("systems_touched", v)} />
        <ListField label="Outputs" value={wf.outputs} onSave={(v) => save({ outputs: v })} onSet={(v) => set("outputs", v)} />
        <ListField label="Risks" value={wf.risks} onSave={(v) => save({ risks: v })} onSet={(v) => set("risks", v)} />
        <ListField label="Exceptions" value={wf.exceptions} onSave={(v) => save({ exceptions: v })} onSet={(v) => set("exceptions", v)} />
        <ListField label="Approval points" value={wf.approval_points} onSave={(v) => save({ approval_points: v })} onSet={(v) => set("approval_points", v)} />
      </div>

      {/* Structured fields captured during discovery — read-only for now */}
      {steps.length > 0 ? (
        <div>
          <div className="field-label mb-2">Steps <span className="text-[var(--color-ink-faint)]">(from onsite)</span></div>
          <ol className="flex flex-col gap-1.5">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm">
                <span className="font-mono text-xs text-[var(--color-ink-faint)]">{String(s.n ?? i + 1)}</span>
                <span className="flex-1">{String(s.description ?? "")}</span>
                {s.system ? <Pill>{String(s.system)}</Pill> : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {handoffs.length > 0 ? (
        <div>
          <div className="field-label mb-2">Handoffs</div>
          <div className="flex flex-wrap gap-2">
            {handoffs.map((h, i) => (
              <Pill key={i} title={String(h.what ?? "")}>{String(h.from ?? "?")} → {String(h.to ?? "?")}</Pill>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <div className="field-label mb-1">{label}</div>
      {children}
    </div>
  );
}

function ListField({
  label, value, onSet, onSave,
}: {
  label: string;
  value: WorkflowRow["inputs"];
  onSet: (v: string[]) => void;
  onSave: (v: string[]) => void;
}) {
  const [text, setText] = useState(asStringList(value).join("\n"));
  return (
    <div>
      <div className="field-label mb-1">{label} <span className="text-[var(--color-ink-faint)]">(one per line)</span></div>
      <textarea
        className="input min-h-[80px]"
        value={text}
        onChange={(e) => { setText(e.target.value); onSet(linesToList(e.target.value)); }}
        onBlur={(e) => onSave(linesToList(e.target.value))}
      />
    </div>
  );
}
