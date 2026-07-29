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
    const milestones = await prisma.milestones.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" }
    });
    return ok(milestones);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    const projectId = user?.project_id || DEFAULT_PROJECT_ID;
    const { title, date_label, status } = await req.json();

    if (!title || !date_label || !status) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const count = await prisma.milestones.count({ where: { project_id: projectId } });
    const milestone = await prisma.milestones.create({
      data: {
        id: `ms-${crypto.randomUUID()}`,
        project_id: projectId,
        title,
        date_label,
        status,
        sort_order: count + 1
      }
    });

    return ok(milestone);
  } catch (error) {
    return handleApiError(error);
  }
}
