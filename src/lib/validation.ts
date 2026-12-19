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

export const prioritySchema = z.enum(["low", "medium", "high"]);
export const recurrenceSchema = z.enum(["none", "daily", "weekly", "monthly"]);
export const shareRoleSchema = z.enum(["viewer", "editor"]);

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

function parseDueDateInput(
  value: string | null | undefined
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value.trim() === "") return null;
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
  priority: prioritySchema.optional().default("medium"),
  recurrence: recurrenceSchema.optional().default("none"),
  isDone: z.boolean().optional().default(false),
  position: z.number().int().min(0).optional(),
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
  subtasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        isDone: z.boolean().optional().default(false),
      })
    )
    .max(50)
    .optional(),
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
      .transform((v) =>
        v === undefined ? undefined : v && v.length > 0 ? v : null
      ),
    isDone: z.boolean().optional(),
    priority: prioritySchema.optional(),
    recurrence: recurrenceSchema.optional(),
    position: z.number().int().min(0).optional(),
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
      data.priority !== undefined ||
      data.recurrence !== undefined ||
      data.position !== undefined ||
      data.dueDate !== undefined,
    { message: "At least one field must be provided" }
  );

export const reorderItemsSchema = z.object({
  itemIds: z.array(z.string().min(1)).min(1).max(500),
});

export const createSubtaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Subtask title is required")
    .max(200, "Subtask title must be 200 characters or fewer"),
});

export const updateSubtaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Subtask title cannot be empty")
      .max(200, "Subtask title must be 200 characters or fewer")
      .optional(),
    isDone: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.isDone !== undefined, {
    message: "At least one field must be provided",
  });

export const shareListSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Collaborator email is required")
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  role: shareRoleSchema.optional().default("editor"),
});

export const updateShareRoleSchema = z.object({
  role: shareRoleSchema,
});

export const updateAccountSchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(80, "Name must be 80 characters or fewer")
      .nullable()
      .optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128, "Password must be 128 characters or fewer")
      .optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.newPassword !== undefined,
    { message: "Provide a name update or a new password" }
  );

export const deleteAccountSchema = z
  .object({
    password: z.string().min(1).optional(),
    confirmEmail: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .transform((v) => v.toLowerCase())
      .optional(),
  })
  .refine(
    (data) => data.password !== undefined || data.confirmEmail !== undefined,
    { message: "Password or confirmation email is required to delete your account" }
  );

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Invalid or missing reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, "Invalid or missing verification token"),
});
