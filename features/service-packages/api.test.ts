import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  packagePageSchema,
  packageRequest,
  priceLabel,
  publishedPackageSchema,
} from "./api";
beforeEach(() => vi.restoreAllMocks());
afterEach(() => vi.unstubAllGlobals());
it("keeps public catalog reads anonymous and rejects unconfirmed published data", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue(
      new Response(
        JSON.stringify({ items: [{ id: "private-draft" }], nextCursor: null }),
      ),
    );
  vi.stubGlobal("fetch", fetcher);
  await expect(
    packageRequest(
      "",
      packagePageSchema(publishedPackageSchema),
      undefined,
      undefined,
      true,
    ),
  ).rejects.toThrow("incomplete package data");
  expect(fetcher).toHaveBeenCalledWith(
    "/api/v1/service-packages",
    expect.objectContaining({ credentials: "omit", cache: "no-store" }),
  );
});
it("does not imply checkout for quote-only or recorded-price packages", () => {
  expect(priceLabel(null)).toBe("Quote required");
  expect(priceLabel(125000)).toContain("1,25,000");
  expect(priceLabel(0)).toContain("Recorded price");
});
