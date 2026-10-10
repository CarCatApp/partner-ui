import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { BrandServiceCard } from "./settings/CatalogCategoryCard";

export function MaintenanceCatalogManager() {
  const { t } = useLang();
  const { profile, addModel, saveModel, removeModel } = useStaffProfile();
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const rows = profile?.brandModelServices || [];
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => (row.title || "").toLowerCase().includes(needle));
  }, [profile?.brandModelServices, q]);

  return (
    <section className="glass space-y-4 rounded-2xl p-6">
      <div>
        <h2 className="text-[14.5px] font-semibold tracking-tight text-foreground">
          {t("settings.brands.title")}
        </h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">{t("settings.brands.desc")}</p>
      </div>

      <div className="relative max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("settings.brands.search")}
          className="h-9 pl-8 text-[13px]"
        />
      </div>

      <div className="space-y-2.5">
        {list.map((heading) => (
          <BrandServiceCard
            key={heading.id}
            heading={heading}
            onAdd={(body) => addModel(heading.id, body)}
            onSave={(modelId, body) => saveModel(heading.id, modelId, body)}
            onRemove={(modelId) => removeModel(heading.id, modelId)}
          />
        ))}
      </div>
    </section>
  );
}
