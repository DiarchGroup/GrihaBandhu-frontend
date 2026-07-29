import { beforeAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/server/prisma";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import {
  confirmMockPayment,
  createDesignRevision,
  createPaymentIntent,
  getBoq,
  getDesigns,
  getProjectSummary,
  updateBoqLineQuantity,
} from "@/lib/server/repositories";
import { boqPatchSchema, contactSchema } from "@/lib/server/validation";

beforeAll(async () => {
  await prisma.receipts.deleteMany({});
  await prisma.payment_intents.deleteMany({});
  await prisma.design_revisions.deleteMany({});
  await prisma.payment_milestones.updateMany({ where: { id: "pay-slab" }, data: { status: "Due" } });
  await prisma.boq_lines.updateMany({ where: { id: "boq-opc-53" }, data: { quantity: 120 } });
});

describe("server repositories", () => {
  it("initializes the demo database and calculates BOQ totals", async () => {
    const summary = await getProjectSummary(DEFAULT_PROJECT_ID);
    const boq = await getBoq(DEFAULT_PROJECT_ID);

    expect(summary.project.id).toBe("GRB-2026-0412");
    expect(boq.lines.length).toBeGreaterThan(0);
    expect(boq.totals.grandTotal).toBe(boq.totals.subtotal + boq.totals.gst);
  });

  it("persists BOQ quantity updates", async () => {
    await updateBoqLineQuantity(DEFAULT_PROJECT_ID, "boq-opc-53", 11);

    expect((await getBoq(DEFAULT_PROJECT_ID)).lines.find((line) => line.id === "boq-opc-53")?.quantity).toBe(11);
  });

  it("creates and confirms a mock payment receipt", async () => {
    const intent = await createPaymentIntent(DEFAULT_PROJECT_ID, { method: "upi" });
    const confirmed = await confirmMockPayment(DEFAULT_PROJECT_ID, { paymentIntentId: intent.id });

    expect(confirmed.intent.status).toBe("Paid");
    expect(confirmed.receipt).toMatchObject({ amountInr: intent.amountInr });
  });

  it("decrements free design revisions", async () => {
    const before = (await getDesigns(DEFAULT_PROJECT_ID)).revisions.remaining;

    await createDesignRevision(DEFAULT_PROJECT_ID, { drawingType: "2D floor plan", details: "Move master bedroom wall by 2ft" });

    expect((await getDesigns(DEFAULT_PROJECT_ID)).revisions.remaining).toBe(before - 1);
  });
});

describe("server validation", () => {
  it("rejects invalid BOQ and contact payloads", () => {
    expect(() => boqPatchSchema.parse({ id: "boq-opc-53", quantity: -1 })).toThrow();
    expect(() => contactSchema.parse({ name: "", phone: "1", helpType: "" })).toThrow();
  });
});

describe("api routes", () => {
  it("filters materials by category", async () => {
    const { GET } = await import("@/app/api/materials/route");
    const response = await GET(new Request("http://localhost/api/materials?category=cement"));
    const payload = await response.json();

    expect(payload.materials.every((material: { category: string }) => material.category === "cement")).toBe(true);
  });

  it("updates BOQ quantities through the route", async () => {
    const { PATCH } = await import("@/app/api/boq/route");
    const response = await PATCH(
      new Request("http://localhost/api/boq", {
        method: "PATCH",
        body: JSON.stringify({ id: "boq-opc-53", quantity: 9 }),
      }),
    );
    const payload = await response.json();

    expect(payload.lines.find((line: { id: string }) => line.id === "boq-opc-53")?.quantity).toBe(9);
  });

  it("returns a clear AI error when OpenAI is not configured", async () => {
    delete process.env.OPENAI_API_KEY;
    const { POST } = await import("@/app/api/ai-planner/chat/route");
    const response = await POST(
      new Request("http://localhost/api/ai-planner/chat", {
        method: "POST",
        body: JSON.stringify({ message: "Suggest room sizes" }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error).toContain("OPENAI_API_KEY");
  });
});
