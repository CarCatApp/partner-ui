import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { MessagesPage } from "@/components/admin/chat/MessagesPage";

export const Route = createFileRoute("/messages")({
  head: () => ({
    meta: [
      { title: "Mesajlar — CarCat" },
      { name: "description", content: "Müştəri yazışmaları." },
      { property: "og:title", content: "Mesajlar — CarCat" },
      { property: "og:description", content: "Müştəri yazışmaları." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <MessagesPage />
    </AdminLayout>
  ),
});
