import { StubPage } from "@/components/StubPage";

export const dynamic = "force-dynamic";

export default function QuestionnairePage() {
  return (
    <StubPage
      eyebrow="Stage 2 · Agency Intake & Department Triage"
      title="Questionnaires"
      description="Pre-onsite questionnaires that get department leads thinking and surface obvious opportunities before discovery."
      planned={[
        "Send a short questionnaire to each department lead / SME",
        "Track responses and link them to department profiles",
        "Surface obvious opportunities ahead of the onsite",
        "Feed responses into the onsite agenda",
      ]}
    />
  );
}
