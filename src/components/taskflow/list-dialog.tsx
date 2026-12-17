import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { getErrorMessage } from "@/lib/errors";
import { listNameSchema } from "@/lib/taskflow.schemas";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ListDialog({
  open,
  mode,
  initialName = "",
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "rename";
  initialName?: string | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const isRename = mode === "rename";

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError("");
    }
  }, [open, initialName]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const result = listNameSchema.safeParse(name);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Enter a valid list name.");
      return;
    }

    setError("");
    setIsSaving(true);
    try {
      await onSubmit(result.data);
      onOpenChange(false);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isSaving && onOpenChange(nextOpen)}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isRename ? "Rename list" : "Create a new list"}</DialogTitle>
          <DialogDescription>
            {isRename ? "Choose a clear name for this list." : "A new space for a project, routine, or plan."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="list-name">List name</Label>
            <Input
              id="list-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              maxLength={80}
              autoFocus
              autoComplete="off"
              placeholder="e.g. Weekend plans"
              disabled={isSaving}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "list-name-error" : undefined}
              className="h-11"
            />
            {error && <p id="list-name-error" className="text-sm text-destructive" role="alert">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              {isSaving ? "Saving…" : isRename ? "Save name" : "Create list"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
