"use client";

import { Home } from "lucide-react";
import { type ProjectModel } from "./data";
import { Card, InfoRow } from "./shared";

export default function OverviewTab({
  m,
}: {
  m: ProjectModel;
}) {
  return (
    <div className="h-full">
      <Card title="Project Information" icon={<Home className="size-4" strokeWidth={1.5} />}>
        <div>
          <InfoRow label="Project Name" value={m.name} strong />
          <InfoRow label="Customer" value={m.customer} strong />
          <InfoRow label="Location" value={m.location} strong />
          <InfoRow label="Status" value={m.status} strong />
          <InfoRow label="Latest Update" value={m.alert} wrap />
          <InfoRow label="Last Updated" value={m.lastUpdated} />
        </div>
      </Card>
    </div>
  );
}
