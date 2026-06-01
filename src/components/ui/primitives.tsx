import Link from "next/link";
import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="field-label mb-2">{children}</div>;
}

export function Pill({
  children, color, soft, title,
}: { children: ReactNode; color?: string; soft?: string; title?: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        color: color ?? "var(--color-ink-muted)",
        background: soft ?? "var(--color-surface-2)",
        border: `1px solid ${color ? color + "33" : "var(--color-border)"}`,
      }}
    >
      {children}
    </span>
  );
}

export function Dot({ color }: { color: string }) {
  return <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />;
}

/** Horizontal score bar 0-100 with a label. */
export function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="field-label">{label}</span>
        <span className="font-mono text-sm tabular-nums" style={{ color }}>{value}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--color-surface-2)" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: ReactNode; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card p-4">
      <div className="field-label">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--color-ink)]">{value}</div>
      {hint ? <div className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{hint}</div> : null}
    </div>
  );
}

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "ghost" | "danger";
  size?: "sm" | "md";
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

const BTN_BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

function btnVariant(v: ButtonProps["variant"]) {
  switch (v) {
    case "primary":
      return "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent)]/90";
    case "danger":
      return "bg-transparent text-[var(--color-bad)] border border-[var(--color-bad)]/40 hover:bg-[var(--color-bad-soft)]";
    default:
      return "bg-[var(--color-surface-2)] text-[var(--color-ink)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)]";
  }
}

export function Button({
  children, variant = "ghost", size = "md", type = "button", disabled, onClick, className = "",
}: ButtonProps) {
  const sz = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm";
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${BTN_BASE} ${btnVariant(variant)} ${sz} ${className}`}>
      {children}
    </button>
  );
}

export function LinkButton({
  href, children, variant = "ghost", size = "md", className = "",
}: { href: string; children: ReactNode; variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; className?: string }) {
  const sz = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm";
  return (
    <Link href={href} className={`${BTN_BASE} ${btnVariant(variant)} ${sz} ${className}`}>
      {children}
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 p-10 text-center">
      <div className="text-sm font-medium text-[var(--color-ink)]">{title}</div>
      {children ? <div className="max-w-md text-sm text-[var(--color-ink-muted)]">{children}</div> : null}
    </div>
  );
}
