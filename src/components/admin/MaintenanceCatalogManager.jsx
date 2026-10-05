import { useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "./LanguageProvider";
import { useStaffProfile } from "./StaffProfileProvider";
import { BrandServiceCard } from "./settings/CatalogCategoryCard";

export function MaintenanceCatalogManager() {
  const { t } = useLang();
  const { profile, addHeading, addModel, saveModel, removeModel } = useStaffProfile();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [oil, setOil] = useState(false);

  const list = useMemo(() => {
    const rows = profile?.brandModelServices || [];
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => (row.title || "").toLowerCase().includes(needle));
  }, [profile?.brandModelServices, q]);

  const add = async () => {
    const value = title.trim();
    if (!value) return;
    try {
      await addHeading({ title: value, oil });
      setTitle("");
      setOil(false);
      setOpen(false);
    } catch (err) {
      toast.error(err.message || "Save failed");
    }
  };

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

      {open ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("settings.brands.new")}
            className="h-9 max-w-xs text-[13px]"
          />
          <label className="flex items-center gap-2 text-[12.5px] text-foreground">
            <span>{t("settings.brands.oil")}</span>
            <span className="relative inline-flex h-4 w-4 shrink-0">
              <input
                type="checkbox"
                checked={oil}
                onChange={(e) => setOil(e.target.checked)}
                aria-label={t("settings.brands.oil")}
                className="h-4 w-4 cursor-pointer appearance-none rounded-[3px] border border-input bg-background"
              />
              {oil ? (
                <Check
                  className="pointer-events-none absolute inset-0 m-auto h-3 w-3 text-foreground"
                  strokeWidth={2.5}
                />
              ) : null}
            </span>
          </label>
          <Button type="button" size="sm" onClick={add}>
            {t("settings.brands.add")}
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="w-full" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          {t("settings.brands.add")}
        </Button>
      )}
    </section>
  );
}
