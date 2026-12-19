import { z } from "zod";

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .max(80, "Name must be 80 characters or fewer")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .max(255, "Email is too long")
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

export const createListSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "List name is required")
    .max(100, "List name must be 100 characters or fewer"),
  color: z
    .string()
    .regex(hexColorRegex, "Invalid color format")
    .optional()
    .default("#d95d39"),
});

export const updateListSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "List name cannot be empty")
      .max(100, "List name must be 100 characters or fewer")
      .optional(),
    color: z.string().regex(hexColorRegex, "Invalid color format").optional(),
  })
  .refine((data) => data.title !== undefined || data.color !== undefined, {
    message: "At least one field must be provided",
  });

function parseDueDateInput(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value.trim() === "") return null;
  // Support YYYY-MM-DD by anchoring to end-of-day local/UTC boundary consistently
  const trimmed = value.trim();
  const dateOnlyMatch = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const parsed = dateOnlyMatch
    ? new Date(`${trimmed}T23:59:59.000Z`)
    : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid due date");
  }
  return parsed;
}

export const createItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Item title is required")
    .max(250, "Item title must be 250 characters or fewer"),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be 1000 characters or fewer")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  dueDate: z
    .string()
    .optional()
    .nullable()
    .transform((val, ctx) => {
      try {
        return parseDueDateInput(val) ?? null;
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please provide a valid due date",
        });
        return z.NEVER;
      }
    }),
});

export const updateItemSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Item title cannot be empty")
      .max(250, "Item title must be 250 characters or fewer")
      .optional(),
    notes: z
      .string()
      .trim()
      .max(1000, "Notes must be 1000 characters or fewer")
      .nullable()
      .optional()
      .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
    isDone: z.boolean().optional(),
    dueDate: z
      .string()
      .nullable()
      .optional()
      .transform((val, ctx) => {
        try {
          return parseDueDateInput(val);
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Please provide a valid due date",
          });
          return z.NEVER;
        }
      }),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.notes !== undefined ||
      data.isDone !== undefined ||
      data.dueDate !== undefined,
    { message: "At least one field must be provided" }
  );
