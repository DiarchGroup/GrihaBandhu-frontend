import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdminUser } from "@/lib/roles";
import WorkInProgress from "../../../_components/WorkInProgress";
import MemberDetailLoader from "../../_components/MemberDetailLoader";

export const dynamic = "force-dynamic";

export default async function TeamMemberPage({
  params,
}: {
  params: Promise<{ projectId: string; memberId: string }>;
}) {
  const { projectId, memberId } = await params;
  // Matches the sibling detail routes: the platform-wide view isn't built out.
  const user = await getAuthenticatedUser();
  if (isPlatformAdminUser(user)) return <WorkInProgress title="Team" />;

  return <MemberDetailLoader projectId={projectId} memberId={memberId} />;
}
