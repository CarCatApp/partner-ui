import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SlotsPage } from "@/components/admin/slots/SlotsPage";
export const Route = createFileRoute("/slots")({
  head: () => ({
    meta: [
      { title: "Onlayn rezervasiya — CarCat" },
      {
        name: "description",
        content:
          "Xidmətlər üzrə servis slotları yaradın, filtrləyin və bağlayın.",
      },
      { property: "og:title", content: "Onlayn rezervasiya — CarCat" },
      {
        property: "og:description",
        content: "Servis mərkəzi üçün slot generasiyası və tutum idarəetməsi.",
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
