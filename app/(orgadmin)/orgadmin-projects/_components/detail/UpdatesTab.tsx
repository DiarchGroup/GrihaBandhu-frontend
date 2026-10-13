import { MessageSquare } from "lucide-react";
import SiteLogFeed from "@/features/site-logs/site-log-feed";
import { TabSection } from "./shared";

export default function UpdatesTab({ projectId }: { projectId: string }) {
  return (
    <TabSection title="Site Updates" icon={<MessageSquare className="size-4" strokeWidth={1.75} />}>
      <SiteLogFeed projectId={projectId} />
    </TabSection>
  );
}
