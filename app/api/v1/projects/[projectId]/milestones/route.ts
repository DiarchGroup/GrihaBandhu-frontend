import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { projectId } = await params;
  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }

  try {
    const dbMilestones = await prisma.milestones.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
    });

    const items = dbMilestones.map((m) => ({
      id: m.id,
      projectId: m.project_id,
      title: m.title,
      description: "",
      status: m.status,
      progress:
        m.status.toLowerCase().includes("complete") || m.status.toLowerCase().includes("done")
          ? 100
          : m.status.toLowerCase().includes("progress")
          ? 50
          : 0,
      sortOrder: m.sort_order,
      dateLabel: m.date_label,
    }));

    return NextResponse.json(items);
  } catch {
    return NextResponse.json([]);
  }
}

export async function POST(req: Request, { params }: Params) {
  const { projectId: routePid } = await params;
  try {
    const body = await req.json();
    const projectId = body.projectId || routePid;
    const { title, description = "", status = "Pending", progress = 0, sortOrder } = body;

    if (!title || !projectId) {
      return NextResponse.json({ error: "projectId and title are required" }, { status: 400 });
    }

    const id = `ms-${crypto.randomUUID()}`;
    const finalSortOrder = typeof sortOrder === "number" ? sortOrder : 1;
    const dateLabel = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    try {
      await prisma.milestones.create({
        data: {
          id,
          project_id: projectId,
          title,
          date_label: dateLabel,
          status,
          sort_order: finalSortOrder,
        },
      });
    } catch (dbErr) {
      console.warn("Could not save to local prisma DB, continuing with mock response:", dbErr);
    }

    return NextResponse.json(
      {
        id,
        projectId,
        title,
        description,
        status,
        progress: Number(progress) || 0,
        sortOrder: finalSortOrder,
        dateLabel,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to create milestone" }, { status: 500 });
  }
}
