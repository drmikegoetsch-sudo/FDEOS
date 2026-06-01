import { StubPage } from "@/components/StubPage";

export const dynamic = "force-dynamic";

export default function ValuePage() {
  return (
    <StubPage
      eyebrow="Stage 6–7 · Release, Adoption & Value Realization"
      title="Value"
      description="Release tracking and the Monthly Executive Value Report — proving measurable business impact and deciding where to expand next."
      planned={[
        "Release tracker: department, training, usage, adoption status",
        "Realized vs. estimated value, hours saved, BPO spend reduced, avoided hires",
        "Monthly Executive Value Report generation",
        "Expansion roadmap and lessons learned",
      ]}
    />
  );
}
