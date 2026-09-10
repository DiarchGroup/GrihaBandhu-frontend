import { describe, expect, it } from "vitest";
import { inrInWords } from "./format-inr-words";

describe("inrInWords", () => {
  it("formats zero", () => {
    expect(inrInWords(0)).toBe("Zero");
  });

  it("formats figures under 100", () => {
    expect(inrInWords(50)).toBe("Fifty");
  });

  it("formats hundred figures", () => {
    expect(inrInWords(100)).toBe("One Hundred");
    expect(inrInWords(550)).toBe("Five Hundred Fifty");
  });

  it("formats thousand figures", () => {
    expect(inrInWords(1000)).toBe("One Thousand");
    expect(inrInWords(25000)).toBe("Twenty Five Thousand");
  });

  it("formats lakh figures", () => {
    expect(inrInWords(100000)).toBe("One Lakh");
    expect(inrInWords(1500000)).toBe("Fifteen Lakh");
  });

  it("formats crore figures", () => {
    expect(inrInWords(10000000)).toBe("One Crore");
    expect(inrInWords(25000000)).toBe("Two Crore Fifty Lakh");
  });

  it("handles negative numbers", () => {
    expect(inrInWords(-100)).toBe("Minus One Hundred");
  });

  it("handles invalid inputs gracefully", () => {
    expect(inrInWords(null)).toBeNull();
    expect(inrInWords(undefined)).toBeNull();
    expect(inrInWords(NaN)).toBeNull();
  });
});
