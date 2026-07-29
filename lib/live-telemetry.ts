import { connection } from "next/server";

import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { getLiveMonitor } from "@/lib/server/repositories";

export type LiveTelemetry = {
  activeCameras: number;
  laborPresent: number;
  lastSyncedAt: string;
};

export async function getLiveTelemetry(): Promise<LiveTelemetry> {
  await connection();
  const monitor = await getLiveMonitor(DEFAULT_PROJECT_ID);

  return {
    activeCameras: monitor.stats.activeCameras,
    laborPresent: monitor.stats.workersToday,
    lastSyncedAt: new Date().toISOString(),
  };
}
