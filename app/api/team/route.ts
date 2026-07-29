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
    const team = await prisma.project_team.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" }
    });
    return ok(team);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    const projectId = user?.project_id || DEFAULT_PROJECT_ID;
    const { name, role, phone } = await req.json();

    if (!name || !role) {
      return NextResponse.json({ error: "Name and role are required" }, { status: 400 });
    }

    const initials = name
      .trim()
      .split(/\s+/)
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    const count = await prisma.project_team.count({ where: { project_id: projectId } });
    const member = await prisma.project_team.create({
      data: {
        id: `team-${crypto.randomUUID()}`,
        project_id: projectId,
        initials,
        name,
        role,
        phone: phone || null,
        sort_order: count + 1
      }
    });

    return ok(member);
  } catch (error) {
    return handleApiError(error);
  }
}
