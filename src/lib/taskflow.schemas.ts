import { z } from "zod";

export const listNameSchema = z
  .string()
  .trim()
  .min(1, "Give your list a name.")
  .max(80, "List names must be 80 characters or fewer.");

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "Write a task before adding it.")
  .max(200, "Tasks must be 200 characters or fewer.");

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .max(255, "Email must be 255 characters or fewer.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = loginSchema.extend({
  password: z
    .string()
    .min(1, "Password is required.")
    .min(8, "Use at least 8 characters for your password.")
    .max(72, "Password must be 72 characters or fewer."),
});

export const uuidSchema = z.string().uuid("This record ID is not valid.");

export const listIdInputSchema = z.object({ listId: uuidSchema });
export const listNameInputSchema = z.object({ name: listNameSchema });
export const renameListInputSchema = z.object({ id: uuidSchema, name: listNameSchema });
export const taskIdInputSchema = z.object({ id: uuidSchema });
export const createTaskInputSchema = z.object({
  listId: uuidSchema,
  title: taskTitleSchema,
});
export const renameTaskInputSchema = z.object({ id: uuidSchema, title: taskTitleSchema });
export const setTaskDoneInputSchema = z.object({ id: uuidSchema, isDone: z.boolean() });

export type TaskFilter = "all" | "open" | "done";

export function parseTaskFilter(value: string): TaskFilter {
  if (value === "open" || value === "done") return value;
  return "all";
}
