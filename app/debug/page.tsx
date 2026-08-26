import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveProjectId } from "@/lib/server/current-project";

export const dynamic = "force-dynamic";

export default async function DebugPage() {
  const user = await getAuthenticatedUser();
  const projectId = await resolveProjectId();
  
  return (
    <pre>
      {JSON.stringify({ user, projectId }, null, 2)}
    </pre>
  );
}
