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

// floors × drawingTypes per request. The backend renders each drawing serially
// with a 60s model timeout, so 4 keeps a generate near 90s rather than many
// minutes — which matters because the reverse proxy in front of the app, not
// this code, sets the real ceiling. Enforced in the chip tray and again in the
// generate route.
export const MAX_DRAWINGS = 4;
