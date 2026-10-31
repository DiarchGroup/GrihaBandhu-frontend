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

it("encodes history filters and cursor separately without carrying a stale page into changed filters", async () => {
  const { documentPageSuffix } = await import("./api");
  expect(
    documentPageSuffix(
      { search: "site & plan", status: "Pending", groupId: "g" },
      "cursor",
    ),
  ).toBe(
    "?limit=20&search=site+%26+plan&status=Pending&groupId=g&before=cursor",
  );
  expect(
    documentPageSuffix({ search: "", status: "Approved", groupId: "" }),
  ).toBe("?limit=20&status=Approved");
});
