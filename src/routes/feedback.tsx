import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { FeedbackPage } from "@/components/admin/feedback/FeedbackPage";

export const Route = createFileRoute("/feedback")({
  head: () => ({
    meta: [
      { title: "Rəylər — CarCat" },
      { name: "description", content: "Müştəri rəyləri və ulduzlar." },
      { property: "og:title", content: "Rəylər — CarCat" },
      { property: "og:description", content: "Müştəri rəyləri və ulduzlar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <FeedbackPage />
    </AdminLayout>
  ),
});
