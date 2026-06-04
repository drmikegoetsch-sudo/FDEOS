"use client";

import { useState, useTransition } from "react";
import { calculateCosts, formatCurrency, formatMinutes, LOADED_FACTOR } from "@/lib/economics";
import { createWorkItem, updateWorkItem, deleteWorkItem } from "@/actions/workItems";
import type { LaborType, WorkItemRow } from "@/lib/database.types";

const LABOR_TYPES: { value: LaborType; label: string }[] = [
  { value: "internal",   label: "Internal" },
  { value: "outsourced", label: "Outsourced (BPO/vendor)" },
  { value: "mixed",      label: "Mixed" },
];

const EMPTY: Partial<WorkItemRow> = {
  name: "", department_name: "", labor_type: "internal",
  volume_per_month: null, time_per_item_minutes: null,
  annual_salary: null, outsourced_cost_per_item: null, notes: "",
};

export function WorkItemsManager({
  engagementId, initialItems,
}: { engagementId: string; initialItems: WorkItemRow[] }) {
  const [items, setItems] = useState<WorkItemRow[]>(initialItems);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Partial<WorkItemRow>>(EMPTY);
  const [, start] = useTransition();

  const totals = items.reduce(
    (acc, item) => {
      const c = calculateCosts(item);
      return {
        monthly: acc.monthly + (c.total_monthly ?? 0),
        annual:  acc.annual  + (c.total_annual  ?? 0),
      };
    },
    { monthly: 0, annual: 0 },
  );

  function startNew() {
    setDraft({ ...EMPTY });
    setEditingId("new");
  }

  function startEdit(item: WorkItemRow) {
    setDraft({ ...item });
    setEditingId(item.id);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(EMPTY);
  }

  function patch(key: keyof WorkItemRow, value: unknown) {
    setDraft(d => ({ ...d, [key]: value }));
  }

  function numericPatch(key: keyof WorkItemRow, raw: string) {
    patch(key, raw === "" ? null : Number(raw));
  }

  async function save() {
    if (!draft.name?.trim()) return;
    if (editingId === "new") {
      const res = await createWorkItem(engagementId, {
        name: draft.name ?? "",
        department_name: draft.department_name || null,
        labor_type: (draft.labor_type as LaborType) ?? "internal",
        volume_per_month: draft.volume_per_month ?? null,
        time_per_item_minutes: draft.time_per_item_minutes ?? null,
        annual_salary: draft.annual_salary ?? null,
        outsourced_cost_per_item: draft.outsourced_cost_per_item ?? null,
        notes: draft.notes || null,
      });
      if ("id" in res && res.id) {
        const newItem: WorkItemRow = {
          id: res.id as string, engagement_id: engagementId,
          name: draft.name ?? "", department_name: draft.department_name || null,
          labor_type: (draft.labor_type as LaborType) ?? "internal",
          volume_per_month: draft.volume_per_month ?? null,
          time_per_item_minutes: draft.time_per_item_minutes ?? null,
          annual_salary: draft.annual_salary ?? null,
          outsourced_cost_per_item: draft.outsourced_cost_per_item ?? null,
          notes: draft.notes || null, sort_order: 0,
          created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        };
        setItems(prev => [...prev, newItem]);
      }
    } else if (editingId) {
      const updates = {
        name: draft.name ?? "", department_name: draft.department_name || null,
        labor_type: draft.labor_type as LaborType,
        volume_per_month: draft.volume_per_month ?? null,
        time_per_item_minutes: draft.time_per_item_minutes ?? null,
        annual_salary: draft.annual_salary ?? null,
        outsourced_cost_per_item: draft.outsourced_cost_per_item ?? null,
        notes: draft.notes || null,
      };
      start(async () => { await updateWorkItem(engagementId, editingId, updates); });
      setItems(prev => prev.map(i => i.id === editingId ? { ...i, ...updates } : i));
    }
    cancelEdit();
  }

  function remove(id: string) {
    start(async () => { await deleteWorkItem(engagementId, id); });
    setItems(prev => prev.filter(i => i.id !== id));
  }

  const liveCosts = calculateCosts({
    labor_type: (draft.labor_type as LaborType) ?? "internal",
    volume_per_month: draft.volume_per_month ?? null,
    time_per_item_minutes: draft.time_per_item_minutes ?? null,
    annual_salary: draft.annual_salary ?? null,
    outsourced_cost_per_item: draft.outsourced_cost_per_item ?? null,
  });

  const showInternal = draft.labor_type === "internal" || draft.labor_type === "mixed";
  const showOutsourced = draft.labor_type === "outsourced" || draft.labor_type === "mixed";

  return (
    <div>
      {/* Summary bar */}
      {items.length > 0 && (
        <div style={{
          display: "flex", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap",
        }}>
          {[
            { label: "Work items", value: items.length.toString(), unit: "" },
            { label: "Total monthly cost", value: formatCurrency(totals.monthly), unit: "", accent: true },
            { label: "Total annual cost", value: formatCurrency(totals.annual), unit: "", accent: true },
          ].map(stat => (
            <div key={stat.label} style={{
              flex: 1, minWidth: "150px",
              background: "var(--color-surface)",
              border: "1.5px solid var(--color-border)",
              borderRadius: "var(--radius)",
              padding: "0.875rem 1rem",
              boxShadow: "0 1px 4px var(--color-shadow)",
            }}>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--color-text-faint)", marginBottom: "0.3rem" }}>{stat.label}</div>
              <div style={{ fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1.375rem", letterSpacing: "-0.02em", color: stat.accent ? "var(--color-electric-blue)" : "var(--color-text)" }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Item list */}
      {items.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
          {items.map(item => {
            const costs = calculateCosts(item);
            const isEditing = editingId === item.id;
            return (
              <div key={item.id} style={{
                background: "var(--color-surface)",
                border: `1.5px solid ${isEditing ? "var(--color-electric-blue)" : "var(--color-border)"}`,
                borderRadius: "var(--radius-lg)",
                padding: "1rem 1.25rem",
                boxShadow: "0 1px 4px var(--color-shadow)",
              }}>
                {!isEditing ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: "160px" }}>
                      <div style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.9375rem", letterSpacing: "-0.01em" }}>{item.name}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "0.15rem" }}>
                        {item.department_name && <span>{item.department_name} · </span>}
                        <span style={{ textTransform: "capitalize" }}>{item.labor_type}</span>
                        {item.volume_per_month && <span> · {item.volume_per_month}/mo</span>}
                        {item.time_per_item_minutes && <span> · {formatMinutes(item.time_per_item_minutes)}</span>}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-end" }}>
                      {costs.total_monthly != null && (
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "0.7rem", color: "var(--color-text-faint)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Monthly</div>
                          <div style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "1.0625rem", color: "var(--color-text)", letterSpacing: "-0.01em" }}>
                            {formatCurrency(costs.total_monthly)}
                          </div>
                        </div>
                      )}
                      {costs.total_annual != null && (
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "0.7rem", color: "var(--color-text-faint)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Annual</div>
                          <div style={{ fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1.125rem", color: "var(--color-electric-blue)", letterSpacing: "-0.02em" }}>
                            {formatCurrency(costs.total_annual)}
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
                      <button type="button" onClick={() => startEdit(item)} style={ghostBtn}>Edit</button>
                      <button type="button" onClick={() => remove(item.id)} style={dangerBtn}>Delete</button>
                    </div>
                  </div>
                ) : (
                  <WorkItemForm
                    draft={draft} liveCosts={liveCosts}
                    showInternal={showInternal} showOutsourced={showOutsourced}
                    patch={patch} numericPatch={numericPatch}
                    onSave={save} onCancel={cancelEdit}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New item form */}
      {editingId === "new" ? (
        <div style={{
          background: "var(--color-surface)",
          border: "1.5px solid var(--color-electric-blue)",
          borderRadius: "var(--radius-lg)",
          padding: "1.25rem",
          boxShadow: "0 2px 12px rgba(38,16,255,0.08)",
        }}>
          <div style={{ fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: "0.9rem", marginBottom: "1rem", letterSpacing: "-0.01em" }}>New work item</div>
          <WorkItemForm
            draft={draft} liveCosts={liveCosts}
            showInternal={showInternal} showOutsourced={showOutsourced}
            patch={patch} numericPatch={numericPatch}
            onSave={save} onCancel={cancelEdit}
          />
        </div>
      ) : (
        <button type="button" onClick={startNew} style={{
          width: "100%", padding: "0.875rem",
          background: "var(--color-surface)",
          border: "1.5px dashed var(--color-border-strong)",
          borderRadius: "var(--radius-lg)",
          fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: "0.9rem",
          color: "var(--color-text-muted)", cursor: "pointer",
          transition: "border-color 0.15s, color 0.15s",
        }}>
          + Add work item
        </button>
      )}

      {/* Formula note */}
      <p style={{ marginTop: "1.25rem", fontSize: "0.75rem", color: "var(--color-text-faint)", lineHeight: 1.6 }}>
        Internal cost = <code style={{ background: "var(--color-bg)", padding: "0 3px", borderRadius: "3px" }}>annual salary × {LOADED_FACTOR} ÷ 2,080 hrs × (minutes ÷ 60) × volume</code>.
        The {LOADED_FACTOR}× factor covers benefits, payroll taxes, and overhead.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared form
// ---------------------------------------------------------------------------

function WorkItemForm({
  draft, liveCosts, showInternal, showOutsourced,
  patch, numericPatch, onSave, onCancel,
}: {
  draft: Partial<WorkItemRow>;
  liveCosts: ReturnType<typeof calculateCosts>;
  showInternal: boolean;
  showOutsourced: boolean;
  patch: (key: keyof WorkItemRow, value: unknown) => void;
  numericPatch: (key: keyof WorkItemRow, raw: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.875rem", marginBottom: "0.875rem" }}>
        <div style={{ gridColumn: "1 / -1" }}>
          <FieldLabel>Work item name *</FieldLabel>
          <input value={draft.name ?? ""} onChange={e => patch("name", e.target.value)} placeholder="e.g. Certificate of Insurance Issuance" autoFocus />
        </div>
        <div>
          <FieldLabel>Department</FieldLabel>
          <input value={draft.department_name ?? ""} onChange={e => patch("department_name", e.target.value)} placeholder="e.g. Commercial Lines" />
        </div>
        <div>
          <FieldLabel>Labor type</FieldLabel>
          <select value={draft.labor_type ?? "internal"} onChange={e => patch("labor_type", e.target.value)} style={{ width: "100%" }}>
            {LABOR_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Volume per month</FieldLabel>
          <input type="number" min="0" value={draft.volume_per_month ?? ""} onChange={e => numericPatch("volume_per_month", e.target.value)} placeholder="e.g. 600" />
        </div>
        <div>
          <FieldLabel>Time per item (minutes)</FieldLabel>
          <input type="number" min="0" value={draft.time_per_item_minutes ?? ""} onChange={e => numericPatch("time_per_item_minutes", e.target.value)} placeholder="e.g. 24" />
        </div>
        {showInternal && (
          <div>
            <FieldLabel>Annual salary (person doing the work)</FieldLabel>
            <input type="number" min="0" value={draft.annual_salary ?? ""} onChange={e => numericPatch("annual_salary", e.target.value)} placeholder="e.g. 55000" />
          </div>
        )}
        {showOutsourced && (
          <div>
            <FieldLabel>Outsourced cost per item ($)</FieldLabel>
            <input type="number" min="0" step="0.01" value={draft.outsourced_cost_per_item ?? ""} onChange={e => numericPatch("outsourced_cost_per_item", e.target.value)} placeholder="e.g. 1.50" />
          </div>
        )}
        <div style={{ gridColumn: "1 / -1" }}>
          <FieldLabel>Notes</FieldLabel>
          <input value={draft.notes ?? ""} onChange={e => patch("notes", e.target.value)} placeholder="BPO vendor, process context, etc." />
        </div>
      </div>

      {/* Live cost preview */}
      {liveCosts.total_monthly != null && (
        <div style={{
          display: "flex", gap: "1.5rem", padding: "0.875rem 1rem",
          background: "var(--color-blue-soft)",
          border: "1px solid var(--color-blue-mid)",
          borderRadius: "var(--radius)",
          marginBottom: "1rem", flexWrap: "wrap",
        }}>
          {showInternal && liveCosts.internal_hourly_rate != null && (
            <CostChip label="Hourly rate (loaded)" value={formatCurrency(liveCosts.internal_hourly_rate, 2)} />
          )}
          {showInternal && liveCosts.internal_cost_per_item != null && (
            <CostChip label="Internal cost / item" value={formatCurrency(liveCosts.internal_cost_per_item, 2)} />
          )}
          {showOutsourced && liveCosts.outsourced_monthly != null && (
            <CostChip label="Outsourced / month" value={formatCurrency(liveCosts.outsourced_monthly)} />
          )}
          <CostChip label="Total / month" value={formatCurrency(liveCosts.total_monthly)} accent />
          <CostChip label="Total / year" value={formatCurrency(liveCosts.total_annual)} accent />
        </div>
      )}

      <div style={{ display: "flex", gap: "0.625rem" }}>
        <button type="button" onClick={onSave} disabled={!draft.name?.trim()} style={primaryBtn}>Save</button>
        <button type="button" onClick={onCancel} style={ghostBtn}>Cancel</button>
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--color-text-muted)", marginBottom: "0.3rem" }}>
      {children}
    </div>
  );
}

function CostChip({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--color-text-faint)", marginBottom: "0.15rem" }}>{label}</div>
      <div style={{ fontFamily: "var(--font-sans)", fontWeight: 800, fontSize: "1rem", letterSpacing: "-0.02em", color: accent ? "var(--color-electric-blue)" : "var(--color-text)" }}>{value}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Button styles
// ---------------------------------------------------------------------------
const base = { cursor: "pointer", borderRadius: "var(--radius-sm)", fontWeight: 600, fontSize: "0.875rem", padding: "0.5rem 1rem", transition: "all 0.15s" } as const;
const primaryBtn = { ...base, background: "var(--color-electric-blue)", color: "#fff", border: "none", boxShadow: "0 2px 8px rgba(38,16,255,0.25)" } as const;
const ghostBtn   = { ...base, background: "var(--color-bg)", color: "var(--color-text-muted)", border: "1.5px solid var(--color-border-strong)" } as const;
const dangerBtn  = { ...base, background: "transparent", color: "#c0392b", border: "1.5px solid rgba(192,57,43,0.25)" } as const;
