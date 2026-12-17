import { createServerFn } from "@tanstack/react-start";
import type { Tables } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createTaskInputSchema,
  listIdInputSchema,
  listNameInputSchema,
  renameListInputSchema,
  renameTaskInputSchema,
  setTaskDoneInputSchema,
  taskIdInputSchema,
} from "./taskflow.schemas";

export type Task = Tables<"tasks">;

export type TaskListSummary = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  task_count: number;
  open_count: number;
};

function failOperation(code: string | undefined, message: string): never {
  console.error("TaskFlow database operation failed", { code: code ?? "unknown" });
  throw new Error(message);
}

export const getTaskLists = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TaskListSummary[]> => {
    const { data, error } = await context.supabase
      .from("task_list_summaries")
      .select("id, name, created_at, updated_at, task_count, open_count")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) failOperation(error.code, "We couldn't load your lists. Please try again.");

    return (data ?? []).map((list) => {
      if (!list.id || !list.name || !list.created_at || !list.updated_at) {
        failOperation("INVALID_SUMMARY", "We couldn't read one of your lists. Please try again.");
      }

      return {
        id: list.id,
        name: list.name,
        created_at: list.created_at,
        updated_at: list.updated_at,
        task_count: list.task_count ?? 0,
        open_count: list.open_count ?? 0,
      };
    });
  });

export const getTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => listIdInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<Task[]> => {
    const { data: tasks, error } = await context.supabase
      .from("tasks")
      .select("id, list_id, title, is_done, created_at, updated_at")
      .eq("list_id", data.listId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) failOperation(error.code, "We couldn't load your tasks. Please try again.");
    return tasks ?? [];
  });

export const createList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => listNameInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<TaskListSummary> => {
    const { data: list, error } = await context.supabase
      .from("task_lists")
      .insert({ name: data.name, owner_id: context.userId })
      .select("id, name, created_at, updated_at")
      .single();

    if (error) failOperation(error.code, "We couldn't create your list. Please try again.");

    return { ...list, task_count: 0, open_count: 0 };
  });

export const renameList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => renameListInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<void> => {
    const { data: list, error } = await context.supabase
      .from("task_lists")
      .update({ name: data.name })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) failOperation(error.code, "We couldn't rename your list. Please try again.");
    if (!list) failOperation("NOT_FOUND", "This list wasn't found or you don't have access to it.");
  });

export const deleteList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => taskIdInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<void> => {
    const { data: list, error } = await context.supabase
      .from("task_lists")
      .delete()
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) failOperation(error.code, "We couldn't delete your list. Please try again.");
    if (!list) failOperation("NOT_FOUND", "This list wasn't found or you don't have access to it.");
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => createTaskInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<Task> => {
    const { data: task, error } = await context.supabase
      .from("tasks")
      .insert({ list_id: data.listId, title: data.title })
      .select("id, list_id, title, is_done, created_at, updated_at")
      .single();

    if (error) {
      failOperation(
        error.code,
        "We couldn't add your task. Make sure the list is still available and try again.",
      );
    }
    return task;
  });

export const renameTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => renameTaskInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<void> => {
    const { data: task, error } = await context.supabase
      .from("tasks")
      .update({ title: data.title })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) failOperation(error.code, "We couldn't save your task. Please try again.");
    if (!task) failOperation("NOT_FOUND", "This task wasn't found or you don't have access to it.");
  });

export const setTaskDone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => setTaskDoneInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<void> => {
    const { data: task, error } = await context.supabase
      .from("tasks")
      .update({ is_done: data.isDone })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) failOperation(error.code, "We couldn't update your task. Please try again.");
    if (!task) failOperation("NOT_FOUND", "This task wasn't found or you don't have access to it.");
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => taskIdInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<void> => {
    const { data: task, error } = await context.supabase
      .from("tasks")
      .delete()
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) failOperation(error.code, "We couldn't delete your task. Please try again.");
    if (!task) failOperation("NOT_FOUND", "This task wasn't found or you don't have access to it.");
  });
