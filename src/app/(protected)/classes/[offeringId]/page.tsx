import { redirect } from "next/navigation";
export default async function ClassPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  redirect(`/classes/${offeringId}/scores`);
}
