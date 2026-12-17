import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskRow } from "@/components/taskflow/task-row";
import type { Task } from "@/lib/taskflow.functions";

const task: Task = {
  id: "d73f0f0f-196f-4d24-bbc5-23d06a0f0aa5",
  list_id: "7b5e35f2-e579-46eb-a7f2-e99b012cc9f0",
  title: "Review the launch plan",
  is_done: false,
  created_at: "2026-12-17T09:00:00Z",
  updated_at: "2026-12-17T09:00:00Z",
};

function renderRow(overrides: Partial<Task> = {}) {
  const onToggle = vi.fn().mockResolvedValue(undefined);
  const onRename = vi.fn().mockResolvedValue(undefined);
  const onDelete = vi.fn().mockResolvedValue(undefined);
  render(<TaskRow task={{ ...task, ...overrides }} onToggle={onToggle} onRename={onRename} onDelete={onDelete} />);
  return { onToggle, onRename, onDelete };
}

describe("TaskRow interactions", () => {
  it("requests the opposite completion state when toggled", async () => {
    const { onToggle } = renderRow();
    fireEvent.click(screen.getByRole("checkbox", { name: "Mark Review the launch plan as done" }));
    await waitFor(() => expect(onToggle).toHaveBeenCalledWith(task));
  });

  it("saves a trimmed inline edit", async () => {
    const { onRename } = renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Edit Review the launch plan" }));
    fireEvent.change(screen.getByLabelText("Edit task"), { target: { value: "  Send final plan  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onRename).toHaveBeenCalledWith(task.id, "Send final plan"));
  });

  it("does not submit an empty inline edit", async () => {
    const { onRename } = renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Edit Review the launch plan" }));
    fireEvent.change(screen.getByLabelText("Edit task"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Write a task before adding it.");
    expect(onRename).not.toHaveBeenCalled();
  });

  it("deletes the current task", async () => {
    const { onDelete } = renderRow();
    fireEvent.click(screen.getByRole("button", { name: "Delete Review the launch plan" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(task.id));
  });
});
