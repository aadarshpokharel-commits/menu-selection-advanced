import { z } from "zod";

/** Shapes accepted by the booking API. Business rules (hours, capacity) are checked separately. */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.");
const guests = z.number({ error: "How many guests?" }).int().min(1, "At least one guest.").max(60);

/** Cart lines as the browser sends them: ids and quantities only, never prices. */
export const cartLinesSchema = z
  .array(
    z.object({
      kind: z.enum(["dish", "drink", "box"]),
      id: z.string().regex(/^[a-z0-9-]{1,80}$/),
      qty: z.number().int().min(1).max(20),
    }),
  )
  .min(1, "Your table is empty.")
  .max(30, "That's a lot of dishes. Please call us for very large orders.");

const phoneFields = {
  countryCode: z.string().regex(/^\+\d{1,4}$/, "Choose a country code."),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^\d{6,14}$/, "Enter a phone number we can call.")),
};

export const bookingRequestSchema = z.object({
  date: isoDate,
  time,
  guests,
  name: z.string().trim().min(2, "Tell us your name.").max(80, "That name is a bit long."),
  ...phoneFields,
  email: z.union([z.literal(""), z.email("That email doesn't look right.").max(160)]).optional(),
  occasion: z.string().max(40).optional(),
  seating: z.string().max(40).optional(),
  notes: z.string().trim().max(500, "Keep notes under 500 characters.").optional(),
  /** honeypot: real people never see or fill this */
  company: z.string().max(200).optional(),
  /** the guest's table builder cart, attached as a pre-order */
  preorder: cartLinesSchema.optional(),
});
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export const rescheduleSchema = z.object({ date: isoDate, time, guests });
export type RescheduleRequest = z.infer<typeof rescheduleSchema>;

export const manageTokenSchema = z.uuid();

export const orderRequestSchema = z
  .object({
    type: z.enum(["takeaway", "dine_in"]),
    name: z.string().trim().min(2, "Tell us your name.").max(80),
    ...phoneFields,
    tableLabel: z.string().trim().max(20).optional(),
    notes: z.string().trim().max(500, "Keep notes under 500 characters.").optional(),
    lines: cartLinesSchema,
    company: z.string().max(200).optional(),
  })
  .refine((o) => o.type !== "dine_in" || !!o.tableLabel, { path: ["tableLabel"], message: "Which table are you at?" });
export type OrderRequest = z.infer<typeof orderRequestSchema>;

export const orderStatusSchema = z.object({ status: z.enum(["new", "preparing", "ready", "completed", "cancelled"]) });

/** Field errors as { field: "first message" } for the form. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
