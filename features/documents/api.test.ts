import { describe, it, expect } from "vitest";
import { documentDownloadPath, type ProjectDocument } from "./api";
describe("private document downloads", () => {
  const row = {
    id: "d",
    projectId: "p",
    downloadPath: "/api/v1/projects/p/documents/d/file",
  } as ProjectDocument;
  it("allows only the exact scoped same-origin attachment route", () => {
    expect(documentDownloadPath("p", row)).toBe(row.downloadPath);
    for (const downloadPath of [
      "https://example.test/file",
      "//example.test/file",
      "/api/v1/projects/other/documents/d/file",
      row.downloadPath + "?redirect=external",
    ])
      expect(documentDownloadPath("p", { ...row, downloadPath })).toBeNull();
    expect(documentDownloadPath("other", row)).toBeNull();
  });
});
