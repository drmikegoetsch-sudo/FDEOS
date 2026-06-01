import type { Json } from "@/lib/database.types";

/** Coerce a jsonb value into a string[] for newline-style editors. */
export function asStringList(v: Json | null | undefined): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (typeof x === "string" ? x : JSON.stringify(x)));
}

/** A workflow step / handoff shape used for read-only rendering. */
export function asObjectList(v: Json | null | undefined): Record<string, unknown>[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown[]).filter(
    (x): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x),
  );
}

export function linesToList(text: string): string[] {
  return text.split("\n").map((s) => s.trim()).filter(Boolean);
}
