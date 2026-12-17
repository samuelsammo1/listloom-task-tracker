import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TaskFlowDashboard } from "@/components/taskflow/dashboard";

export const Route = createFileRoute("/_authenticated/app")({
  validateSearch: z.object({
    list: z.string().optional(),
    filter: z.string().default("all").catch("all"),
  }),
  head: () => ({
    meta: [
      { title: "Your lists · TaskFlow" },
      { name: "description", content: "Organize your private lists and focus on your next task with TaskFlow." },
      { property: "og:title", content: "Your lists · TaskFlow" },
      { property: "og:description", content: "Organize your private lists and focus on your next task with TaskFlow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: TaskFlowDashboard,
});
