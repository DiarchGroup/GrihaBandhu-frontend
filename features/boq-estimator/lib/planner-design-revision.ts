// A compact, deterministic source revision for the idempotent estimator API.
// Drawing ids are source data, not UI text: concatenating them can exceed the
// API's 100-character input limit for multi-floor plans.
export async function plannerDesignRevision(
  sessionId: string,
  plan: { summary: string; drawings: Array<{ id: string }> },
): Promise<string> {
  const source = `${sessionId}:${plan.drawings.map(({ id }) => id).sort().join(":") || plan.summary}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  return `planner-${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
