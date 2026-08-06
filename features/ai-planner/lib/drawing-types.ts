// Deliberately import-free so both server routes and client components can use
// these without dragging the other side's module graph along.

// Mirrors DrawingType in the backend's ai-provider.interface.ts.
export const DRAWING_TYPES = [
  "floor-plan",
  "electrical",
  "plumbing",
  "vastu",
  "elevation",
] as const;

export type DrawingType = (typeof DRAWING_TYPES)[number];

export const DRAWING_TYPE_LABELS: Record<DrawingType, string> = {
  "floor-plan": "Floor plan",
  electrical: "Electrical",
  plumbing: "Plumbing",
  vastu: "Vastu",
  elevation: "Elevation",
};
