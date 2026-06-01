"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { seg: "dashboard", label: "Dashboard", icon: "◧" },
  { seg: "workflows", label: "Workflows & Opportunities", icon: "⛯" },
  { seg: "roadmap", label: "Roadmap & PRDs", icon: "◳" },
  { seg: "departments", label: "Departments", icon: "▦", stub: true },
  { seg: "questionnaire", label: "Questionnaires", icon: "▤", stub: true },
  { seg: "value", label: "Value", icon: "▲", stub: true },
];

export function SideNav({ engagementId }: { engagementId: string }) {
  const pathname = usePathname();
  const base = `/e/${engagementId}`;
  return (
    <nav className="flex flex-col gap-0.5">
      {ITEMS.map((it) => {
        const href = `${base}/${it.seg}`;
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={it.seg}
            href={href}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors"
            style={{
              background: active ? "var(--color-accent-soft)" : "transparent",
              color: active ? "var(--color-accent-ink)" : "var(--color-ink-muted)",
            }}
          >
            <span className="w-4 text-center opacity-70">{it.icon}</span>
            <span className="flex-1">{it.label}</span>
            {it.stub ? <span className="text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">stub</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
