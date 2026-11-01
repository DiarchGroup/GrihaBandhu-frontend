import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGstRates, createGstRate } from "./gst-data";
import { fetchWithSessionRetry } from "@/lib/projects";
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: vi.fn() }));
afterEach(() => vi.clearAllMocks());
describe("GST response boundary", () => {
  it("rejects malformed rates instead of displaying a fabricated zero", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(Response.json([{ id: "r1", hsn_sac_code: "2523", rate_percent: null }]));
    await expect(fetchGstRates()).rejects.toThrow("incomplete GST rate");
  });
  it("rejects an unconfirmed or wrong-rate success", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(Response.json({ success: true }));
    await expect(createGstRate({ hsnSacCode: "2523", ratePercent: 18 })).rejects.toThrow("wasn't confirmed");
  });
  it("allows zero rates and strips unsupported fields from submissions", async () => {
    vi.mocked(fetchWithSessionRetry).mockResolvedValueOnce(Response.json({ id: "r1", hsn_sac_code: "2523", rate_percent: 0 }));
    const payload = { hsnSacCode: "2523", ratePercent: 0, organizationId: "foreign", effectiveFrom: "2027-01-01" };
    expect((await createGstRate(payload))?.ratePercent).toBe(0);
    expect(fetchWithSessionRetry).toHaveBeenCalledWith("/api/v1/gst-rates", expect.objectContaining({ body: '{"hsnSacCode":"2523","ratePercent":0}' }));
  });
});
