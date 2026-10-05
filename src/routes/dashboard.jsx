import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { BookingsManager } from "@/components/admin/BookingsManager";
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "İdarə paneli — HyperServis" },
      { name: "description", content: "HyperServis rezervasiya idarə paneli." },
      { property: "og:title", content: "İdarə paneli — HyperServis" },
      { property: "og:description", content: "Rezervasiyaları və xidmət sorğularını idarə edin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <div className="space-y-8 max-w-[1400px]">
        <BookingsManager />
      </div>
    </AdminLayout>
  ),
});
