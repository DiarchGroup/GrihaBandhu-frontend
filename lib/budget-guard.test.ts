import { describe, it, expect } from "vitest";
import { isBudgetExceededError, budgetGuardField } from "./budget-guard";

describe("isBudgetExceededError", () => {
  // The two messages the backend actually sends.
  it("matches the create/patch wording", () => {
    expect(isBudgetExceededError(new Error("Amount paid cannot exceed the total budget"))).toBe(true);
  });

  it("matches the confirm-intent wording", () => {
    expect(isBudgetExceededError(new Error("This payment would exceed the project total budget"))).toBe(true);
  });

  it("accepts a bare string as well as an Error", () => {
    expect(isBudgetExceededError("Amount paid cannot exceed the total budget")).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(isBudgetExceededError(new Error("AMOUNT PAID CANNOT EXCEED THE TOTAL BUDGET"))).toBe(true);
  });

  it("ignores unrelated failures", () => {
    expect(isBudgetExceededError(new Error("Update failed (500)"))).toBe(false);
    expect(isBudgetExceededError(new Error("Your session expired. Redirecting you to sign in again…"))).toBe(false);
    expect(isBudgetExceededError(new Error("totalBudgetInr must be a positive number"))).toBe(false);
    expect(isBudgetExceededError(null)).toBe(false);
    expect(isBudgetExceededError(undefined)).toBe(false);
    expect(isBudgetExceededError({})).toBe(false);
  });

  // A budget error that isn't THIS guard must not be swallowed by it.
  it("does not match an unrelated budget message", () => {
    expect(isBudgetExceededError(new Error("Total budget is required"))).toBe(false);
  });
});

describe("budgetGuardField", () => {
  it("points at the amount paid field for the guard", () => {
    expect(budgetGuardField(new Error("Amount paid cannot exceed the total budget"))).toBe("amountPaidInr");
  });

  it("returns null for anything else", () => {
    expect(budgetGuardField(new Error("Create failed (400)"))).toBeNull();
  });
});
