import { prisma } from "@/lib/server/prisma";

const gstRate = 0.18;

export async function getBoq(projectId: string) {
  const lines = await prisma.boq_lines.findMany({
    where: { project_id: projectId },
    orderBy: { sort_order: "asc" },
    select: { id: true, material_id: true, label: true, category: true, quantity: true, unit_rate_inr: true, unit: true },
  });

  const mappedLines = lines.map((line) => ({
    id: line.id,
    materialId: line.material_id,
    label: line.label,
    category: line.category,
    quantity: line.quantity,
    unitRate: line.unit_rate_inr,
    unit: line.unit,
    total: line.quantity * line.unit_rate_inr,
  }));
  const subtotal = mappedLines.reduce((sum, line) => sum + line.total, 0);
  const gst = Math.round(subtotal * gstRate);

  return {
    lines: mappedLines,
    totals: {
      subtotal,
      gst,
      grandTotal: subtotal + gst,
      gstRate,
    },
  };
}

export async function updateBoqLineQuantity(projectId: string, id: string, quantity: number) {
  const result = await prisma.boq_lines.updateMany({
    where: { id, project_id: projectId },
    data: { quantity },
  });
  if (!result.count) throw new Error("BOQ line not found");
  return getBoq(projectId);
}
