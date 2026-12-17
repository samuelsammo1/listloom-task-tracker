import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function TaskFlowLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)} aria-label="TaskFlow">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary shadow-sm">
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary-foreground/45" />
        <Check className="h-5 w-5 stroke-[3] text-primary-foreground" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-xl font-extrabold tracking-[-0.04em] text-foreground">
          Task<span className="text-primary">Flow</span>
        </span>
      )}
    </div>
  );
}
