import { z } from "zod";

export const boqPatchSchema = z.object({
  id: z.string().min(1),
  quantity: z.number().min(0),
});

export const designRevisionSchema = z.object({
  drawingType: z.string().min(1),
  details: z.string().min(3),
});

export const paymentIntentSchema = z.object({
  paymentMilestoneId: z.string().optional(),
  method: z.enum(["upi", "neft", "emi"]),
});

export const paymentConfirmSchema = z.object({
  paymentIntentId: z.string().min(1),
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

export const contactSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(6),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().optional(),
  helpType: z.string().min(1),
  message: z.string().optional(),
});

export const franchiseSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(6),
  city: z.string().optional(),
});
