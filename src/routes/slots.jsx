import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SlotsPage } from "@/components/admin/slots/SlotsPage";
export const Route = createFileRoute("/slots")({
  head: () => ({
    meta: [
      { title: "Onlayn rezervasiya — CarCat Servis" },
      {
        name: "description",
        content:
          "Xidmətlər üzrə servis slotları yaradın, filtrləyin, bağlayın və manual rezervasiya edin.",
      },
      { property: "og:title", content: "Onlayn rezervasiya — CarCat Servis" },
      {
        property: "og:description",
        content: "Servis mərkəzi üçün slot generasiyası, tutum idarəetməsi və manual bron.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <SlotsPage />
    </AdminLayout>
  ),
});
