import { z } from "zod";
import { fetchWithSessionRetry } from "./projects";

const convertedProject = z.object({
  id: z.string(),
  project_type: z.literal("REGULAR"),
});

// A lost response can have committed: don't change browser flags or retry the
// mutation automatically. Refreshing the project reconciles the server state.
export async function convertProjectToRegular(
  projectId: string,
): Promise<void> {
  const response = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/convert-to-regular`,
    { method: "POST", credentials: "include" },
  );
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
        error: z.string().optional(),
      })
      .safeParse(body);
    const message = failure.success
      ? (failure.data.message ?? failure.data.error)
      : null;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : message ||
            `Couldn't convert this project (${response.status}). Refresh to check its status.`,
    );
  }
  const parsed = convertedProject.safeParse(body);
  if (!parsed.success || parsed.data.id !== projectId) {
    throw new Error(
      "Conversion wasn't confirmed. Refresh to check the project's status before trying again.",
    );
  }
}
