import { z } from "zod";

export const intakeSchema = z.array(z.object({
  id: z.string(), name: z.string(), phone: z.string(), email: z.string().nullable(),
  city: z.string().nullable(), plot_size: z.string().nullable(), help_type: z.string(),
  message: z.string().nullable(), source: z.string(), intent: z.string(), timeframe: z.string().nullable(),
  consent_to_contact: z.boolean(), created_at: z.string(),
  crm_delivery: z.object({ status: z.string(), attempts: z.number(), crm_lead_id: z.string().nullable(), last_error_code: z.string().nullable() }).nullable(),
}));
export type Intake = z.infer<typeof intakeSchema>[number];
export const crmStatusSchema = z.object({ enabled: z.boolean(), systemOfRecord: z.literal("Diarch360"), direction: z.literal("one-way"), automaticDelivery: z.literal(false) });
export const intakeHistorySchema = z.array(z.object({ id: z.string(), action: z.string(), created_at: z.string(), after_json: z.unknown() }));
export const deliveryLabels: Record<string, string> = { pending: "Pending handoff", sending: "Handoff in progress", uncertain: "Acknowledgement unconfirmed", failed: "Handoff failed", synced: "Saved in Diarch360", blocked_consent: "Handoff permission missing" };
