import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { LoadingScreen } from "@/components/taskflow/loading-screen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TaskFlow · A calmer way to get things done" },
      { name: "description", content: "TaskFlow keeps your private lists and tasks organized and in sync on every device." },
      { property: "og:title", content: "TaskFlow · A calmer way to get things done" },
      { property: "og:description", content: "TaskFlow keeps your private lists and tasks organized and in sync on every device." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen label="Opening TaskFlow" />;
  return <Navigate to={user ? "/app" : "/login"} replace />;
}
