import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { MaintenanceCatalogManager } from "@/components/admin/MaintenanceCatalogManager";
import { ServicedGoodsManager } from "@/components/admin/ServicedGoodsManager";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";
import { useLang } from "@/components/admin/LanguageProvider";
import { PageHeader } from "@/components/admin/PageHeader";
import { ProfileCard } from "@/components/admin/settings/ProfileCard";
import { AboutServiceCard } from "@/components/admin/settings/AboutServiceCard";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Tənzimləmələr — CarCat" },
      { name: "description", content: "Servis hesabı, əlaqə və saat qurşağı tənzimləmələri." },
      { property: "og:title", content: "Tənzimləmələr — CarCat" },
      { property: "og:description", content: "Servis hesabı və iş rejimi tənzimləmələri." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});
function SettingsBody() {
  const { t } = useLang();
  const { reload } = useStaffProfile();
  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);
  return (
    <div className="max-w-[980px] space-y-5">
      <PageHeader title={t("sidebar.settings")} />
      <ProfileCard />
      <AboutServiceCard />
      <MaintenanceCatalogManager />
      <ServicedGoodsManager />
    </div>
  );
}

function SettingsPage() {
  return (
    <AdminLayout>
      <SettingsBody />
    </AdminLayout>
  );
}
