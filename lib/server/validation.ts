import { z } from "zod";

export const designRevisionSchema = z.object({
  requestKey: z.string().uuid().optional(),
  drawingType: z.enum([
    "2D floor plan",
    "3D elevation",
    "Electrical layout",
    "Plumbing layout",
    "Vastu plan",
    "floor-plan",
    "elevation",
    "electrical",
    "plumbing",
    "vastu",
  ]),
  details: z.string().trim().min(3).max(5000),
});

export const designRevisionReviewSchema = z.object({
  status: z.enum(["In review", "Completed", "Rejected"]),
  expectedStatus: z.enum(["Submitted", "In review"]),
  note: z.string().trim().min(3).max(5000),
});

export const milestoneSchema = z.object({
  requestKey: z.string().uuid().optional(),
  title: z.string().trim().min(1),
  date_label: z.string().trim().min(1),
  status: z.enum(["Done", "Active", "Upcoming"]),
  sort_order: z.number().int().min(0),
});

// Mirrors DrawingType in the backend's ai-provider.interface.ts. The backend
// rejects anything outside this set with a 400.
const plannerDrawingTypeSchema = z.enum([
  "floor-plan",
  "electrical",
  "plumbing",
  "vastu",
  "elevation",
]);

const plannerFloorSpecSchema = z.object({
  floor: z.string().min(1),
  rooms: z.array(z.string()),
  notes: z.string().optional(),
});

// Must stay non-.strict(): zod's default key-stripping is what stops a stray
// client field from tripping the backend's forbidNonWhitelisted validation.
export const plannerPreferencesSchema = z.object({
  // Attaches the plan to an existing chat thread, replacing any plan on it.
  sessionId: z.string().min(1).optional(),
  bhk: z.string().min(1),
  kitchen: z.string().min(1),
  specials: z.array(z.string()),
  features: z.array(z.string()),
  vastu: z.string().min(1),
  plotSize: z.string().optional(),
  budget: z.string().optional(),
  floors: z.number().int().min(1).max(5).optional(),
  floorSpecs: z.array(plannerFloorSpecSchema).max(5).optional(),
  // Floor-wise revision: floors whose stored drawings survive this regenerate.
  keepFloors: z.array(z.string()).max(5).optional(),
  // No drawingTypes: generate renders floor plans only. The backend still accepts
  // the field for older clients, but nothing here sends it, and zod's default
  // key-stripping drops it if something tries.
});

// One on-demand drawing for one floor of an existing session. The floor is named
// rather than referenced by image id, matching the backend: an id would pin the
// request to a specific render that regenerating the plan would invalidate.
export const plannerDrawingSchema = z.object({
  sessionId: z.string().min(1),
  floor: z.string().min(1),
  drawingType: plannerDrawingTypeSchema,
});

export const plannerChatSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().min(1),
});

const estimateRoomSchema = z.object({
  name: z.string().min(1).max(100),
  length: z.number().min(0.1).max(1000),
  width: z.number().min(0.1).max(1000),
});

const estimateFloorSchema = z
  .object({
    label: z.string().min(1).max(100),
    builtUpArea: z.number().min(1).max(1_000_000).optional(),
    rooms: z.array(estimateRoomSchema).optional(),
  })
  .refine((floor) => floor.builtUpArea !== undefined || floor.rooms?.length, {
    message: "Provide built-up area or room dimensions",
  });

export const plannerEstimateSchema = z.object({
  plannerSessionId: z.string().min(1),
  designRevision: z.string().min(1).max(100),
  dimensionUnit: z.enum(["ft", "m"]),
  plotWidth: z.number().min(1).max(10_000),
  plotDepth: z.number().min(1).max(10_000),
  projectLocation: z.string().min(2).max(200),
  floorHeightM: z.number().min(2.4).max(6),
  structuralSystem: z.enum(["RCC_FRAME", "LOAD_BEARING"]),
  externalWallMaterial: z.string().min(2).max(100),
  externalWallThicknessMm: z.number().min(75).max(500),
  internalWallMaterial: z.string().min(2).max(100),
  internalWallThicknessMm: z.number().min(75).max(500),
  finishTier: z.enum(["ECONOMY", "STANDARD", "PREMIUM"]),
  floors: z.array(estimateFloorSchema).min(1).max(5),
  materialSelections: z
    .array(
      z.object({
        assemblyCode: z.string().min(1).max(100),
        materialId: z.string().min(1).max(200),
      }),
    )
    .max(20)
    .optional(),
});

export const recalculateEstimateSchema = plannerEstimateSchema.partial();

export const updateEstimateItemSchema = z.object({
  quantity: z.number().min(0).optional(),
  unitRateInr: z.number().min(0).optional(),
  wastagePercent: z.number().int().min(0).max(100).optional(),
  marginPercent: z.number().int().min(0).max(100).optional(),
  discountPercent: z.number().int().min(0).max(100).optional(),
  overrideReason: z.string().min(3).max(500),
});

export const emptyBodySchema = z.object({});
