import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/auth/auth-screen";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · TaskFlow" },
      { name: "description", content: "Sign in to your private TaskFlow lists and tasks." },
      { property: "og:title", content: "Sign in · TaskFlow" },
      { property: "og:description", content: "Sign in to your private TaskFlow lists and tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <AuthScreen mode="login" />,
});
