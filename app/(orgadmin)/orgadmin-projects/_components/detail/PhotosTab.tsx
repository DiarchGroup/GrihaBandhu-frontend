import { Camera } from "lucide-react";
import SiteLogFeed from "@/features/site-logs/site-log-feed";
import { TabSection } from "./shared";

export default function PhotosTab({ projectId }: { projectId: string }) {
  return (
    <TabSection title="Photos submitted by Site Team" icon={<Camera className="size-4" strokeWidth={1.75} />}>
      <SiteLogFeed projectId={projectId} photosOnly />
    </TabSection>
  );
}
