import { z, type ZodTypeAny } from "zod";
import { ValidationError } from "../domain/errors.js";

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
