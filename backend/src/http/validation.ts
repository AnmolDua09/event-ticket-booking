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

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts `YYYY-MM-DD` or a full ISO date-time; plain dates snap to the start or end of that UTC day. */
const searchDate = (edge: "start" | "end") =>
  z
    .string()
    .refine((s) => (DATE_ONLY.test(s) || /T/.test(s)) && !Number.isNaN(Date.parse(s)), "must be a date (YYYY-MM-DD) or ISO date-time")
    .transform((s) =>
      DATE_ONLY.test(s)
        ? `${s}T${edge === "start" ? "00:00:00.000" : "23:59:59.999"}Z`
        : new Date(s).toISOString(),
    );

const optionalText = z.string().trim().optional().transform((s) => s || undefined);

export const searchEventsSchema = z
  .object({
    q: optionalText,
    name: optionalText,
    venue: optionalText,
    category: eventFields.category.optional(),
    from: searchDate("start").optional(),
    to: searchDate("end").optional(),
    minPrice: z.coerce.number({ invalid_type_error: "must be a number" }).min(0).optional(),
    maxPrice: z.coerce.number({ invalid_type_error: "must be a number" }).min(0).optional(),
    includePast: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  })
  .refine((c) => c.minPrice === undefined || c.maxPrice === undefined || c.minPrice <= c.maxPrice, {
    message: "minPrice must not be greater than maxPrice",
    path: ["minPrice"],
  })
  .refine((c) => !c.from || !c.to || c.from <= c.to, {
    message: "from must not be after to",
    path: ["from"],
  });

const positiveWholeNumber = z
  .number({ required_error: "is required", invalid_type_error: "must be a number" })
  .int("must be a whole number")
  .min(1, "must be at least 1");

export const bookTicketsSchema = z.object({ tickets: positiveWholeNumber });

export const addSeatsSchema = z.object({ seats: positiveWholeNumber });
