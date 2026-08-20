
export const PROJECT_STATUSES = [
  "On Track",
  "In Progress",
  "Delayed",
  "Completed",
  "On Hold",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const DEFAULT_PROJECT_STATUS: ProjectStatus = "In Progress";


export function toProjectStatus(value: unknown): ProjectStatus | null {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  return PROJECT_STATUSES.find((s) => s.toLowerCase() === key) ?? null;
}

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return toProjectStatus(value) !== null;
}
