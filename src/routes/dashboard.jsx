import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { BookingsPage } from "@/components/admin/bookings/BookingsPage";
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Rezervlər — CarCat" },
      { name: "description", content: "CarCat rezervasiya idarə paneli." },
      { property: "og:title", content: "Rezervlər — CarCat" },
      { property: "og:description", content: "Rezervasiyaları və xidmət sorğularını idarə edin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <BookingsPage />
    </AdminLayout>
  ),
});
