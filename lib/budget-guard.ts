// The backend 400s any write pushing amount_paid_inr past total_budget_inr. It's
// a validation the user can act on, so callers surface it inline on the field.

// Matches either backend wording without depending on the exact sentence.
const BUDGET_GUARD = /exceed(?:s|ed)?\s+(?:the\s+)?(?:project\s+)?total\s+budget/i;

export function isBudgetExceededError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return BUDGET_GUARD.test(message);
}

// Which field the user should change. "Amount paid" is the one the create/patch
// forms expose; the confirm flow has no editable amount, so it reads null and
// the caller shows the message on the row.
export function budgetGuardField(err: unknown): "amountPaidInr" | null {
  return isBudgetExceededError(err) ? "amountPaidInr" : null;
}
