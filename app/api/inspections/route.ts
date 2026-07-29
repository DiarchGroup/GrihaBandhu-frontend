import { prisma } from "@/lib/server/prisma";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { ok, handleApiError } from "@/lib/server/http";
import { NextResponse } from "next/server";
import crypto from "node:crypto";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    const projectId = user?.project_id || DEFAULT_PROJECT_ID;
    const logs = await prisma.site_activity_logs.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "desc" }
    });
    return ok(logs);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    const projectId = user?.project_id || DEFAULT_PROJECT_ID;
    const { description, badge, color_key } = await req.json();

    if (!description || !badge || !color_key) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const time_label = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit"
    });

    const count = await prisma.site_activity_logs.count({ where: { project_id: projectId } });
    const log = await prisma.site_activity_logs.create({
      data: {
        id: `log-${crypto.randomUUID()}`,
        project_id: projectId,
        time_label,
        description,
        badge,
        color_key,
        sort_order: count + 1
      }
    });

    return ok(log);
  } catch (error) {
    return handleApiError(error);
  }
}
