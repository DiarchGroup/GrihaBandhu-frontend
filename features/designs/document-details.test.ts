import { describe, expect, it } from "vitest";
import { recordedDrawingDetails } from "./document-details";
describe("recorded drawing details", () => {
  it("never invents reviewer, approval date, revision, ID or file size for catalog rows", () => {
    const details = recordedDrawingDetails(
      {
        id: "actual-db-id",
        source: "catalog",
        status: "Approved",
        fileType: "pdf",
      },
      "Floor",
    );
    const raw = JSON.stringify(details);
    expect(raw).toContain("actual-db-id");
    expect(raw).toContain("Not recorded");
    for (const fabricated of [
      "Studio Axis",
      "PM Ranjan",
      "Rev 4.2",
      "32 MB",
      "DWG-2026-A01",
      "Approval date",
    ])
      expect(raw).not.toContain(fabricated);
  });
  it("uses actual AI artifact metadata", () => {
    const details = recordedDrawingDetails(
      {
        id: "image-id",
        source: "ai-planner",
        bytes: 2048,
        createdAt: "2026-10-29T12:00:00Z",
        version: "AI",
        floor: "Ground floor",
      },
      "AI Studio",
    );
    expect(JSON.stringify(details)).toContain("2.0 KiB");
    expect(JSON.stringify(details)).toContain("Ground floor");
    expect(details[2].rows[0].label).toBe("Generated");
  });
});
