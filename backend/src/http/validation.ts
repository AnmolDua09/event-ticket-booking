import { z, type ZodTypeAny } from "zod";
import { ValidationError } from "../domain/errors.js";
import { EVENT_CATEGORIES } from "../domain/types.js";

/** Parses `data` with `schema`, turning failures into a 400 ValidationError. */
export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    const summary = details.map((d) => `${d.field}: ${d.message}`).join("; ");
    throw new ValidationError(`Invalid request - ${summary}`, details);
  }
  return result.data;
}

const email = z.string().trim().toLowerCase().email("must be a valid email address");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "is required").max(100),
  email,
  password: z.string().min(8, "must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "is required"),
});

export const idParam = z.coerce.number().int("must be an integer").positive("must be positive");

const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-9;

const eventFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,20}$/, "must be 2-20 letters, digits or dashes"),
  name: z.string().trim().min(1, "is required").max(120),
  description: z.string().trim().max(2000),
  venue: z.string().trim().min(1, "is required").max(120),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: `must be one of: ${EVENT_CATEGORIES.join(", ")}` }),
  }),
  startsAt: z
    .string()
    .datetime({ offset: true, message: "must be an ISO 8601 date-time" })
    .transform((s) => new Date(s).toISOString()),
  price: z.number().min(0, "must be 0 or more").refine(hasAtMostTwoDecimals, "must have at most 2 decimals"),
  seatsAvailable: z.number().int("must be a whole number").min(0, "must be 0 or more"),
};

export const createEventSchema = z.object({
  ...eventFields,
  description: eventFields.description.default(""),
});

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, "provide at least one field to update");
