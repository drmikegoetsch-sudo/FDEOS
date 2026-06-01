import { redirect } from "next/navigation";

export default async function DashboardRedirect({
  params,
}: { params: Promise<{ engagementId: string }> }) {
  const { engagementId } = await params;
  redirect(`/e/${engagementId}`);
}
