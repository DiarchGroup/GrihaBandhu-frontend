import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/server/prisma";

import { nowIso } from "./shared";

export async function savePlannerSession(projectId: string, preferences: unknown, result: unknown) {
  const id = `planner_${randomUUID()}`;
  await prisma.planner_sessions.create({
    data: {
      id,
      project_id: projectId,
      preferences_json: JSON.stringify(preferences),
      result_json: JSON.stringify(result),
      created_at: nowIso(),
    },
  });
  return id;
}

export async function savePlannerMessage(sessionId: string, sender: "user" | "bot", message: string) {
  const id = `msg_${randomUUID()}`;
  await prisma.planner_messages.create({
    data: { id, session_id: sessionId, sender, message, created_at: nowIso() },
  });
  return id;
}

export async function getPlannerMessages(sessionId: string) {
  const rows = await prisma.planner_messages.findMany({
    where: { session_id: sessionId },
    orderBy: { created_at: "desc" },
    take: 8,
    select: { sender: true, message: true },
  });

  return rows.reverse() as Array<{ sender: "user" | "bot"; message: string }>;
}
