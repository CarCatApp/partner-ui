import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { VinHistoryView } from "@/components/admin/bookings/VinHistorySheet";
import { useStaffProfile } from "@/components/admin/StaffProfileProvider";

function textOf(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (value == null || value === "") return "";
  return String(value);
}

function searchOf(search: Record<string, unknown>) {
  return {
    vin: textOf(search.vin),
    carId: textOf(search.carId),
    branchId: textOf(search.branchId),
  };
}

function VinHistoryPage() {
  const { vin, carId, branchId } = Route.useSearch();
  const { profile } = useStaffProfile();
  return (
    <div className="mx-auto glass h-[calc(100dvh-14rem)] w-full max-w-3xl overflow-hidden rounded-2xl lg:h-[calc(100dvh-9rem)]">
      <VinHistoryView
        vin={vin}
        carId={carId}
        branchId={branchId || profile?.branchId}
        branchName={profile?.name || ""}
      />
    </div>
  );
}

export const Route = createFileRoute("/vin-history")({
  validateSearch: searchOf,
  head: () => ({
    meta: [
      { title: "Servis tarixçəsi — CarCat" },
      { name: "description", content: "Bu filialın servis tarixçəsi." },
      { property: "og:title", content: "Servis tarixçəsi — CarCat" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AdminLayout>
      <VinHistoryPage />
    </AdminLayout>
  ),
});
