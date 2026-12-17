import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/auth/auth-screen";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your account · TaskFlow" },
      { name: "description", content: "Create a TaskFlow account for private, cloud-synced lists and tasks." },
      { property: "og:title", content: "Create your account · TaskFlow" },
      { property: "og:description", content: "Create a TaskFlow account for private, cloud-synced lists and tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <AuthScreen mode="signup" />,
});
