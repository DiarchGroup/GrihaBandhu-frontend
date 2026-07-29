import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/server/prisma";

import { nowIso } from "./shared";

export async function getDesigns(projectId: string) {
  const [documentRows, revisionCount] = await Promise.all([
    prisma.design_documents.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
      select: { id: true, title: true, status: true, description: true, file_type: true, version: true, file_url: true },
    }),
    prisma.design_revisions.count({ where: { project_id: projectId } }),
  ]);

  const documents = documentRows.map((doc) => ({
    id: doc.id,
    title: doc.title,
    status: doc.status,
    description: doc.description,
    fileType: doc.file_type,
    version: doc.version,
    fileUrl: doc.file_url,
  }));

  return {
    documents,
    revisions: {
      freeLimit: 3,
      used: revisionCount,
      remaining: Math.max(0, 3 - revisionCount),
    },
  };
}

export async function createDesignRevision(projectId: string, input: { drawingType: string; details: string }) {
  const revisionState = (await getDesigns(projectId)).revisions;
  if (revisionState.remaining <= 0) throw new Error("Free revision limit reached");
  const id = `rev-${randomUUID()}`;
  await prisma.design_revisions.create({
    data: {
      id,
      project_id: projectId,
      drawing_type: input.drawingType,
      details: input.details,
      status: "Submitted",
      created_at: nowIso(),
    },
  });

  return { id, ...(await getDesigns(projectId)).revisions };
}
