import { afterEach, describe, expect, it, vi } from "vitest";
import { convertProjectToRegular } from "./convert-project";
import { fetchWithSessionRetry } from "./projects";

vi.mock("./projects", () => ({ fetchWithSessionRetry: vi.fn() }));
afterEach(() => vi.clearAllMocks());

describe("confirmed project conversion", () => {
  it("accepts only the intended project's confirmed regular state", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json({ id: "p1", project_type: "REGULAR" }),
    );
    await expect(convertProjectToRegular("p1")).resolves.toBeUndefined();
  });
  it.each([
    { success: true },
    { id: "p2", project_type: "REGULAR" },
    { id: "p1", project_type: "DEMO" },
  ])("rejects an unconfirmed success: %j", async (body) => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(Response.json(body));
    await expect(convertProjectToRegular("p1")).rejects.toThrow(
      "wasn't confirmed",
    );
  });
  it("surfaces permission denial without changing browser markers", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(
      Response.json(
        { message: "Requires organization admin" },
        { status: 403 },
      ),
    );
    await expect(convertProjectToRegular("p1")).rejects.toThrow(
      "Requires organization admin",
    );
    expect(localStorage.getItem("grb_details_filled_p1")).toBeNull();
  });
  it("does not replay after a lost response", async () => {
    vi.mocked(fetchWithSessionRetry).mockRejectedValueOnce(
      new TypeError("Connection lost"),
    );
    await expect(convertProjectToRegular("p1")).rejects.toThrow(
      "Connection lost",
    );
    expect(fetchWithSessionRetry).toHaveBeenCalledTimes(1);
  });
});
