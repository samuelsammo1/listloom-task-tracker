import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Inbox,
  ListPlus,
  ListTodo,
  LoaderCircle,
  Menu,
  Pencil,
  Plus,
  SearchX,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getErrorMessage } from "@/lib/errors";
import { parseTaskFilter, taskTitleSchema, type TaskFilter } from "@/lib/taskflow.schemas";
import {
  createList,
  createTask,
  deleteList,
  deleteTask,
  getTaskLists,
  getTasks,
  renameList,
  renameTask,
  setTaskDone,
  type Task,
} from "@/lib/taskflow.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { TaskFlowLogo } from "./logo";
import { SidebarContent } from "./sidebar";
import { ListDialog } from "./list-dialog";
import { DeleteListDialog } from "./delete-list-dialog";
import { TaskRow } from "./task-row";

function SummaryCard({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Circle;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary sm:flex">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-none tracking-tight tabular-nums">{value}</p>
        <p className="mt-1.5 truncate text-xs font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading tasks" role="status">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex h-[70px] animate-pulse items-center gap-4 rounded-xl border bg-card px-5">
          <div className="h-6 w-6 rounded-md bg-muted" />
          <div className="h-3 flex-1 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function TaskFlowDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = useSearch({ from: "/_authenticated/app" });
  const filter = parseTaskFilter(search.filter);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [listDialogMode, setListDialogMode] = useState<"create" | "rename">("create");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [newTaskError, setNewTaskError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [today, setToday] = useState("");

  const userId = user?.id ?? "signed-out";
  const userEmail = user?.email ?? "";
  const listsQueryKey = ["taskflow", "lists", userId];

  const fetchLists = useServerFn(getTaskLists);
  const fetchTasks = useServerFn(getTasks);
  const createListRequest = useServerFn(createList);
  const renameListRequest = useServerFn(renameList);
  const deleteListRequest = useServerFn(deleteList);
  const createTaskRequest = useServerFn(createTask);
  const renameTaskRequest = useServerFn(renameTask);
  const setTaskDoneRequest = useServerFn(setTaskDone);
  const deleteTaskRequest = useServerFn(deleteTask);

  const listsQuery = useQuery({
    queryKey: listsQueryKey,
    queryFn: () => fetchLists(),
    enabled: Boolean(user),
  });
  const lists = listsQuery.data ?? [];
  const selectedList = lists.find((list) => list.id === search.list) ?? lists[0];
  const selectedListId = selectedList?.id;
  const tasksQueryKey = ["taskflow", "tasks", userId, selectedListId ?? "none"];

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(new Date()),
    );
  }, []);

  useEffect(() => {
    if (!listsQuery.isSuccess || search.list === selectedListId) return;
    const nextSearch = selectedListId ? { list: selectedListId, filter } : { filter };
    void navigate({ to: "/app", search: nextSearch, replace: true });
  }, [listsQuery.isSuccess, selectedListId, search.list, filter, navigate]);

  const tasksQuery = useQuery({
    queryKey: tasksQueryKey,
    queryFn: () => {
      if (!selectedListId) return Promise.resolve([]);
      return fetchTasks({ data: { listId: selectedListId } });
    },
    enabled: Boolean(user && selectedListId),
  });
  const tasks = tasksQuery.data ?? [];
  const visibleTasks = tasks.filter((task) => {
    if (filter === "open") return !task.is_done;
    if (filter === "done") return task.is_done;
    return true;
  });

  const createListMutation = useMutation({
    mutationFn: (name: string) => createListRequest({ data: { name } }),
    onSuccess: async (list) => {
      await queryClient.invalidateQueries({ queryKey: listsQueryKey });
      await navigate({ to: "/app", search: { list: list.id, filter: "all" } });
      toast.success("List created");
    },
  });

  const renameListMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      renameListRequest({ data: { id, name } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: listsQueryKey });
      toast.success("List renamed");
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: (id: string) => deleteListRequest({ data: { id } }),
    onSuccess: async (_, deletedListId) => {
      queryClient.removeQueries({ queryKey: ["taskflow", "tasks", userId, deletedListId] });
      await queryClient.invalidateQueries({ queryKey: listsQueryKey });
      await navigate({ to: "/app", search: { filter: "all" }, replace: true });
      toast.success("List and its tasks deleted");
    },
  });

  const refreshTasksAndCounts = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
      queryClient.invalidateQueries({ queryKey: listsQueryKey }),
    ]);
  };

  const createTaskMutation = useMutation({
    mutationFn: ({ listId, title }: { listId: string; title: string }) =>
      createTaskRequest({ data: { listId, title } }),
    onSuccess: async () => {
      await refreshTasksAndCounts();
      toast.success("Task added");
    },
  });

  const renameTaskMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      renameTaskRequest({ data: { id, title } }),
    onSuccess: refreshTasksAndCounts,
  });

  const toggleTaskMutation = useMutation({
    mutationFn: ({ id, isDone }: { id: string; isDone: boolean }) =>
      setTaskDoneRequest({ data: { id, isDone } }),
    onSuccess: refreshTasksAndCounts,
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => deleteTaskRequest({ data: { id } }),
    onSuccess: async () => {
      await refreshTasksAndCounts();
      toast.success("Task deleted");
    },
  });

  function openCreateDialog() {
    setListDialogMode("create");
    setListDialogOpen(true);
  }

  function selectList(id: string) {
    setMobileNavOpen(false);
    void navigate({ to: "/app", search: { list: id, filter } });
  }

  async function handleAddTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedListId || createTaskMutation.isPending) return;
    const result = taskTitleSchema.safeParse(newTask);
    if (!result.success) {
      setNewTaskError(result.error.issues[0]?.message ?? "Enter a valid task.");
      return;
    }

    setNewTaskError("");
    try {
      await createTaskMutation.mutateAsync({ listId: selectedListId, title: result.data });
      setNewTask("");
    } catch (error) {
      setNewTaskError(getErrorMessage(error));
    }
  }

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("We couldn't sign you out. Please try again.");
      setIsSigningOut(false);
      return;
    }
    queryClient.clear();
    await navigate({ to: "/login", replace: true });
  }

  const openTotal = lists.reduce((total, list) => total + list.open_count, 0);
  const completedTotal = lists.reduce(
    (total, list) => total + Math.max(0, list.task_count - list.open_count),
    0,
  );
  const emailName = userEmail.split("@")[0]?.split(/[._-]/)[0] ?? "there";
  const greetingName = emailName ? emailName.charAt(0).toUpperCase() + emailName.slice(1) : "there";

  const sidebar = (
    <SidebarContent
      lists={lists}
      selectedListId={selectedListId}
      userEmail={userEmail}
      isLoggingOut={isSigningOut}
      onSelectList={selectList}
      onNewList={openCreateDialog}
      onLogout={() => void handleSignOut()}
    />
  );

  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside className="hidden min-h-screen w-72 shrink-0 border-r lg:block">{sidebar}</aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <TaskFlowLogo />
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open navigation">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[19rem] p-0">
              <SheetTitle className="sr-only">TaskFlow navigation</SheetTitle>
              {sidebar}
            </SheetContent>
          </Sheet>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-11">
          <section aria-labelledby="dashboard-greeting">
            <p className="text-sm font-medium text-muted-foreground">{today || "Your workspace"}</p>
            <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 id="dashboard-greeting" className="text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                  Welcome back, {greetingName}.
                </h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                  {openTotal === 0 ? "You're all caught up. Enjoy the clear view." : `You have ${openTotal} open ${openTotal === 1 ? "task" : "tasks"} across your lists.`}
                </p>
              </div>
              <Button onClick={openCreateDialog} variant="outline" className="hidden sm:inline-flex">
                <ListPlus aria-hidden="true" />
                New list
              </Button>
            </div>
          </section>

          <section aria-label="Task summary" className="mt-7 grid grid-cols-3 gap-3 sm:gap-4">
            <SummaryCard icon={Circle} value={openTotal} label="Open tasks" />
            <SummaryCard icon={CheckCircle2} value={completedTotal} label="Completed" />
            <SummaryCard icon={ListTodo} value={lists.length} label="Lists" />
          </section>

          {listsQuery.error && (
            <div className="mt-8 rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive" role="alert">
              <p>{getErrorMessage(listsQuery.error)}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void listsQuery.refetch()}>
                Try again
              </Button>
            </div>
          )}

          {listsQuery.isLoading ? (
            <div className="mt-10 space-y-5" role="status" aria-label="Loading lists">
              <div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
              <TasksSkeleton />
            </div>
          ) : selectedList ? (
            <section aria-labelledby="list-title" className="mt-9 sm:mt-11">
              <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    Current list
                  </div>
                  <h2 id="list-title" className="mt-2 break-words text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
                    {selectedList.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {selectedList.open_count} open · {selectedList.task_count} total
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setListDialogMode("rename");
                      setListDialogOpen(true);
                    }}
                  >
                    <Pencil aria-hidden="true" />
                    Rename
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </div>

              <form onSubmit={handleAddTask} className="mt-6" noValidate>
                <Label htmlFor="new-task" className="sr-only">Add a task to {selectedList.name}</Label>
                <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3 px-1">
                    <Plus className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="new-task"
                      value={newTask}
                      onChange={(event) => {
                        setNewTask(event.target.value);
                        setNewTaskError("");
                      }}
                      maxLength={200}
                      autoComplete="off"
                      placeholder="What needs to be done?"
                      disabled={createTaskMutation.isPending}
                      aria-invalid={Boolean(newTaskError)}
                      aria-describedby={newTaskError ? "new-task-error" : undefined}
                      className="h-10 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                    />
                  </div>
                  <Button type="submit" className="h-10 px-5" disabled={createTaskMutation.isPending}>
                    {createTaskMutation.isPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
                    {createTaskMutation.isPending ? "Adding…" : "Add task"}
                  </Button>
                </div>
                {newTaskError && <p id="new-task-error" className="mt-2 text-sm text-destructive" role="alert">{newTaskError}</p>}
              </form>

              <div className="mb-4 mt-7 flex items-center justify-between gap-3">
                <div className="inline-flex rounded-lg bg-muted p-1" role="group" aria-label="Filter tasks">
                  {(["all", "open", "done"] as TaskFilter[]).map((nextFilter) => (
                    <button
                      key={nextFilter}
                      type="button"
                      aria-pressed={filter === nextFilter}
                      onClick={() => void navigate({ to: "/app", search: { list: selectedList.id, filter: nextFilter } })}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:px-4 ${filter === nextFilter ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {nextFilter}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{visibleTasks.length} shown</p>
              </div>

              {tasksQuery.isLoading ? (
                <TasksSkeleton />
              ) : tasksQuery.error ? (
                <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive" role="alert">
                  <p>{getErrorMessage(tasksQuery.error)}</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => void tasksQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : visibleTasks.length > 0 ? (
                <ul className="space-y-2.5">
                  {visibleTasks.map((task: Task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      onToggle={async (currentTask) => {
                        await toggleTaskMutation.mutateAsync({
                          id: currentTask.id,
                          isDone: !currentTask.is_done,
                        });
                      }}
                      onRename={async (id, title) => {
                        await renameTaskMutation.mutateAsync({ id, title });
                      }}
                      onDelete={async (id) => {
                        await deleteTaskMutation.mutateAsync(id);
                      }}
                    />
                  ))}
                </ul>
              ) : (
                <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/8 text-primary">
                    {tasks.length === 0 ? <Inbox className="h-6 w-6" aria-hidden="true" /> : <SearchX className="h-6 w-6" aria-hidden="true" />}
                  </span>
                  <h3 className="mt-4 font-bold">
                    {tasks.length === 0 ? "This list is ready for your first task" : filter === "done" ? "No completed tasks yet" : "No open tasks here"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                    {tasks.length === 0
                      ? "Add one small next step above. You can always edit it later."
                      : filter === "done"
                        ? "Check off a task and it will appear in this view."
                        : "You're all caught up in this view. Nice work."}
                  </p>
                </div>
              )}
            </section>
          ) : !listsQuery.error ? (
            <section className="mt-9 rounded-2xl border border-dashed bg-card px-6 py-16 text-center sm:mt-11">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ListPlus className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-xl font-extrabold tracking-tight">Create a list to get started</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Make space for a project, a routine, or anything you don't want to forget.
              </p>
              <Button onClick={openCreateDialog} className="mt-6">
                <Plus aria-hidden="true" />
                Create your first list
              </Button>
            </section>
          ) : null}
        </main>
      </div>

      <ListDialog
        open={listDialogOpen}
        mode={listDialogMode}
        initialName={listDialogMode === "rename" ? selectedList?.name : ""}
        onOpenChange={setListDialogOpen}
        onSubmit={async (name) => {
          if (listDialogMode === "rename") {
            if (!selectedListId) throw new Error("Choose a list to rename first.");
            await renameListMutation.mutateAsync({ id: selectedListId, name });
          } else {
            await createListMutation.mutateAsync(name);
          }
        }}
      />
      {selectedList && (
        <DeleteListDialog
          open={deleteDialogOpen}
          listName={selectedList.name}
          onOpenChange={setDeleteDialogOpen}
          onDelete={async () => {
            await deleteListMutation.mutateAsync(selectedList.id);
          }}
        />
      )}
    </div>
  );
}
