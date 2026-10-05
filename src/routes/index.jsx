import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { BookingsManager } from "@/components/admin/BookingsManager";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HyperServis" },
      {
        name: "description",
        content: "Premium slot management admin panel for automotive service workshops.",
      },
      { property: "og:title", content: "HyperServis — Rezervasiya idarəetməsi" },
      {
        property: "og:description",
        content: "Avtomobil servisi üçün rezervasiya və xidmət idarəetməsi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});
function DashboardPage() {
  return (
    <AdminLayout>
      <div className="space-y-8 max-w-[1400px]">
        <BookingsManager />
      </div>
    </AdminLayout>
  );
}
