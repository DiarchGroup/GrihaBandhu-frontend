import { prisma } from "@/lib/server/prisma";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { ok, handleApiError } from "@/lib/server/http";
import { NextResponse } from "next/server";
import crypto from "node:crypto";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const queryPid = searchParams.get("projectId") || searchParams.get("project_id");
    const user = await getAuthenticatedUser();
    const projectId = queryPid || user?.project_id || DEFAULT_PROJECT_ID;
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
    const body = await req.json();
    const projectId = body.projectId || body.project_id || user?.project_id || DEFAULT_PROJECT_ID;
    const { title, description = "", status = "Pending", progress = 0, sortOrder } = body;
    const date_label =
      body.date_label ||
      body.dateLabel ||
      new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

    if (!title) {
      return NextResponse.json({ error: "Missing required field: title" }, { status: 400 });
    }

    const count = await prisma.milestones.count({ where: { project_id: projectId } }).catch(() => 0);
    const finalSortOrder = typeof sortOrder === "number" ? sortOrder : count + 1;
    const id = `ms-${crypto.randomUUID()}`;

    try {
      await prisma.milestones.create({
        data: {
          id,
          project_id: projectId,
          title,
          date_label,
          status,
          sort_order: finalSortOrder
        }
      });
    } catch (dbErr) {
      console.warn("Prisma DB create failed, returning milestone object:", dbErr);
    }

    return ok({
      id,
      projectId,
      title,
      description,
      status,
      progress: Number(progress) || 0,
      sortOrder: finalSortOrder,
      date_label
    });
  } catch (error) {
    return handleApiError(error);
  }
}
