import { useState, type FormEvent } from "react";
import { Check, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/errors";
import { taskTitleSchema } from "@/lib/taskflow.schemas";
import type { Task } from "@/lib/taskflow.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PendingAction = "toggle" | "save" | "delete" | null;

export function TaskRow({
  task,
  onToggle,
  onRename,
  onDelete,
}: {
  task: Task;
  onToggle: (task: Task) => Promise<void>;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const isBusy = pendingAction !== null;

  async function handleToggle() {
    if (isBusy) return;
    setPendingAction("toggle");
    try {
      await onToggle(task);
    } catch (toggleError) {
      toast.error(getErrorMessage(toggleError));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
    const result = taskTitleSchema.safeParse(title);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Enter a valid task.");
      return;
    }

    setPendingAction("save");
    setError("");
    try {
      await onRename(task.id, result.data);
      setIsEditing(false);
    } catch (renameError) {
      setError(getErrorMessage(renameError));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDelete() {
    if (isBusy) return;
    setPendingAction("delete");
    try {
      await onDelete(task.id);
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError));
      setPendingAction(null);
    }
  }

  return (
    <li className={cn("rounded-xl border bg-card transition-colors", task.is_done && "border-transparent bg-muted/55")}>
      {isEditing ? (
        <form onSubmit={handleRename} className="p-4 sm:p-5" noValidate>
          <Label htmlFor={`edit-task-${task.id}`} className="sr-only">Edit task</Label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              id={`edit-task-${task.id}`}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
              maxLength={200}
              autoFocus
              disabled={isBusy}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `edit-task-error-${task.id}` : undefined}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !isBusy) {
                  setTitle(task.title);
                  setIsEditing(false);
                }
              }}
              className="h-10 flex-1"
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" className="h-10" disabled={isBusy}>
                {pendingAction === "save" && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                Save
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-10"
                disabled={isBusy}
                onClick={() => {
                  setTitle(task.title);
                  setError("");
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
          {error && <p id={`edit-task-error-${task.id}`} className="mt-2 text-sm text-destructive" role="alert">{error}</p>}
        </form>
      ) : (
        <div className="group flex items-center gap-3 px-4 py-4 sm:px-5">
          <button
            type="button"
            role="checkbox"
            aria-checked={task.is_done}
            aria-label={task.is_done ? `Mark ${task.title} as open` : `Mark ${task.title} as done`}
            disabled={isBusy}
            onClick={handleToggle}
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-input bg-card transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
              task.is_done && "border-primary bg-primary text-primary-foreground hover:border-primary",
            )}
          >
            {pendingAction === "toggle" ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : task.is_done ? (
              <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
            ) : null}
          </button>
          <button
            type="button"
            className="min-w-0 flex-1 rounded-sm text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            onClick={handleToggle}
            disabled={isBusy}
            aria-label={task.is_done ? `Reopen ${task.title}` : `Complete ${task.title}`}
          >
            <span className={cn("block break-words text-sm font-medium leading-6", task.is_done && "text-muted-foreground line-through decoration-muted-foreground/60")}>
              {task.title}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1 sm:opacity-70 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label={`Edit ${task.title}`}
              disabled={isBusy}
              onClick={() => {
                setTitle(task.title);
                setError("");
                setIsEditing(true);
              }}
            >
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete ${task.title}`}
              disabled={isBusy}
              onClick={handleDelete}
            >
              {pendingAction === "delete" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
