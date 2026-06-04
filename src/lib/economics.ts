/**
 * Unit economics calculations for work items.
 * Internal cost uses a 1.4× loaded factor (benefits, overhead, payroll taxes).
 */

export const LOADED_FACTOR = 1.4;
export const WORK_HOURS_PER_YEAR = 2_080; // 52 weeks × 40 hours

export interface WorkItemInputs {
  labor_type: "internal" | "outsourced" | "mixed";
  volume_per_month: number | null;
  time_per_item_minutes: number | null;
  annual_salary: number | null;
  outsourced_cost_per_item: number | null;
}

export interface WorkItemCosts {
  internal_hourly_rate: number | null;
  internal_cost_per_item: number | null;
  outsourced_monthly: number | null;
  internal_monthly: number | null;
  total_monthly: number | null;
  total_annual: number | null;
}

export function calculateCosts(item: WorkItemInputs): WorkItemCosts {
  const vol = item.volume_per_month ?? 0;
  const mins = item.time_per_item_minutes ?? 0;

  // Internal
  let internalHourly: number | null = null;
  let internalPerItem: number | null = null;
  let internalMonthly: number | null = null;
  if (item.annual_salary != null && item.annual_salary > 0) {
    internalHourly = (item.annual_salary * LOADED_FACTOR) / WORK_HOURS_PER_YEAR;
    internalPerItem = internalHourly * (mins / 60);
    internalMonthly = internalPerItem * vol;
  }

  // Outsourced
  let outsourcedMonthly: number | null = null;
  if (item.outsourced_cost_per_item != null && item.outsourced_cost_per_item >= 0) {
    outsourcedMonthly = item.outsourced_cost_per_item * vol;
  }

  // Total depends on labor type
  let totalMonthly: number | null = null;
  if (item.labor_type === "internal" && internalMonthly != null) {
    totalMonthly = internalMonthly;
  } else if (item.labor_type === "outsourced" && outsourcedMonthly != null) {
    totalMonthly = outsourcedMonthly;
  } else if (item.labor_type === "mixed") {
    totalMonthly = (internalMonthly ?? 0) + (outsourcedMonthly ?? 0);
    if (internalMonthly == null && outsourcedMonthly == null) totalMonthly = null;
  }

  return {
    internal_hourly_rate: internalHourly,
    internal_cost_per_item: internalPerItem,
    outsourced_monthly: outsourcedMonthly,
    internal_monthly: internalMonthly,
    total_monthly: totalMonthly,
    total_annual: totalMonthly != null ? totalMonthly * 12 : null,
  };
}

export function formatCurrency(n: number | null, digits = 0): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(n);
}

export function formatMinutes(mins: number | null): string {
  if (mins == null) return "—";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
