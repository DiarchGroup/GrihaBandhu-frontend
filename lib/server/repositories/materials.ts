import { prisma } from "@/lib/server/prisma";

export async function getMaterials(category = "all") {
  const rows = await prisma.materials.findMany({
    where: category === "all" ? undefined : { category },
    orderBy: category === "all" ? [{ category: "asc" }, { name: "asc" }] : { name: "asc" },
    select: { id: true, name: true, category: true, unit: true, rate_inr: true, selected: true, description: true },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.id === "tmt-fe550" ? "TMT Fe 550 Steel" : row.name,
    category: row.category,
    unit: row.unit,
    rateInr: row.rate_inr,
    selected: Boolean(row.selected),
    description: row.description,
  }));
}
