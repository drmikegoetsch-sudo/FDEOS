import { PRD_SECTIONS, type PrdSectionMap } from "@/lib/domain";

/**
 * Parse a generated PRD markdown document into the 14 section columns.
 * Contract: the model emits each section under `## <Heading>` exactly matching
 * PRD_SECTIONS. We split on those headings; anything before the first known
 * heading is ignored (e.g. a title line). Robust to extra prose and reordering.
 */
export function parsePrdMarkdown(markdown: string): Partial<PrdSectionMap> {
  const result: Partial<PrdSectionMap> = {};
  // Map normalized heading text -> section key.
  const headingToKey = new Map(
    PRD_SECTIONS.map((s) => [normalize(s.heading), s.key]),
  );

  const lines = markdown.split(/\r?\n/);
  let currentKey: keyof PrdSectionMap | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (currentKey) result[currentKey] = buffer.join("\n").trim();
    buffer = [];
  };

  for (const line of lines) {
    const h = line.match(/^#{1,4}\s+(.*\S)\s*$/);
    if (h) {
      const key = headingToKey.get(normalize(h[1]));
      if (key) {
        flush();
        currentKey = key;
        continue;
      }
    }
    if (currentKey) buffer.push(line);
  }
  flush();
  return result;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
