import { afterEach, describe, expect, it, vi } from "vitest";
import { organizationSettings } from "./organization-settings";
import { fetchWithSessionRetry } from "@/lib/projects";

vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: vi.fn() }));
afterEach(() => vi.clearAllMocks());

describe("organization settings contract", () => {
  it("sends only the trimmed registered state to the caller's own organization", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json({ id: "org1", name: "Fixture", state: "Bihar" }),
    );
    await organizationSettings(" Bihar ");
    expect(fetchWithSessionRetry).toHaveBeenCalledWith(
      "/api/v1/organizations/me",
      expect.objectContaining({ method: "PATCH", body: '{"state":"Bihar"}' }),
    );
  });
  it("accepts an organization with no configured state", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json({ id: "org1", name: "Fixture", state: null }),
    );
    expect((await organizationSettings()).state).toBeNull();
  });
  it("rejects malformed success rather than pretending a save persisted", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json({ success: true }),
    );
    await expect(organizationSettings("Bihar")).rejects.toThrow(
      "incomplete organization settings",
    );
  });
  it("surfaces backend validation details", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json({ message: ["state must not be empty"] }, { status: 400 }),
    );
    await expect(organizationSettings(" ")).rejects.toThrow(
      "state must not be empty",
    );
  });
});
