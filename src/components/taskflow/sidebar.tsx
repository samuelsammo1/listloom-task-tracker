import { ChevronDown, ListTodo, LogOut, Plus, UserRound } from "lucide-react";
import type { TaskListSummary } from "@/lib/taskflow.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TaskFlowLogo } from "./logo";

export function SidebarContent({
  lists,
  selectedListId,
  userEmail,
  isLoggingOut,
  onSelectList,
  onNewList,
  onLogout,
}: {
  lists: TaskListSummary[];
  selectedListId?: string | undefined;
  userEmail: string;
  isLoggingOut: boolean;
  onSelectList: (id: string) => void;
  onNewList: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      <div className="px-6 pb-8 pt-7">
        <TaskFlowLogo />
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-3">
        <div className="mb-3 flex items-center justify-between px-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Your lists</p>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {lists.length}
          </span>
        </div>
        <Button variant="outline" className="mb-4 h-10 w-full justify-start border-dashed" onClick={onNewList}>
          <Plus className="text-primary" aria-hidden="true" />
          New list
        </Button>
        <nav aria-label="Task lists" className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-4">
          {lists.map((list) => {
            const selected = list.id === selectedListId;
            return (
              <button
                key={list.id}
                type="button"
                aria-current={selected ? "page" : undefined}
                onClick={() => onSelectList(list.id)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  selected ? "bg-sidebar-accent font-semibold text-primary" : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
                )}
              >
                <ListTodo className={cn("h-4 w-4 shrink-0", selected && "text-primary")} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{list.name}</span>
                <span className={cn("rounded-md px-1.5 py-0.5 text-xs tabular-nums", selected ? "bg-primary/10 text-primary" : "text-muted-foreground")}>
                  {list.open_count}
                </span>
              </button>
            );
          })}
          {lists.length === 0 && (
            <p className="px-3 py-5 text-sm leading-6 text-muted-foreground">Your lists will appear here.</p>
          )}
        </nav>
      </div>

      <div className="border-t p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Open account menu"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold">My account</span>
                <span className="block truncate text-xs text-muted-foreground">{userEmail}</span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60 rounded-xl">
            <DropdownMenuLabel className="font-normal">
              <span className="block text-xs text-muted-foreground">Signed in as</span>
              <span className="mt-1 block truncate text-sm font-medium">{userEmail}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLogout} disabled={isLoggingOut} className="cursor-pointer py-2.5 text-destructive focus:text-destructive">
              <LogOut aria-hidden="true" />
              {isLoggingOut ? "Signing out…" : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
