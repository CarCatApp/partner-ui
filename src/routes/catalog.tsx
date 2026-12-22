import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLang } from "@/components/admin/LanguageProvider";
import { PageHeader } from "@/components/admin/PageHeader";
import { ServiceCategoryCard } from "@/components/admin/catalog/ServiceCategoryCard";
import { RoutineCategoryDetail } from "@/components/admin/catalog/RoutineCategoryDetail";
import { catalogText, categoryLook, REPAIR_DIAGNOSTICS, uiText } from "@/lib/service-categories";
import {
  fetchCatalogCategories,
  fetchCategoryIcon,
  toggleCatalogCategory,
} from "@/lib/staff-catalog";
import { ServiceCategoriesSkeleton } from "@/components/admin/Skeletons";
import { errorMessage } from "@/lib/utils";
import type { CatalogCategory } from "@/types/api";
import type { Lang } from "@/types/common";

const UI = {
  on: { az: "Aktiv", en: "Active", ru: "Активно" },
  off: { az: "Deaktiv", en: "Inactive", ru: "Неактивно" },
  open: { az: "Aç", en: "Open", ru: "Открыть" },
};

function ui(lang: Lang, pack: Record<Lang, string>) {
  return pack[lang] || pack.az;
}

function categoryTitle(row: CatalogCategory, lang: Lang) {
  if (row?.code === "repair_inspection") return catalogText(REPAIR_DIAGNOSTICS.title, lang);
  return catalogText(row?.title, lang);
}

function categoryDescription(row: CatalogCategory, lang: Lang) {
  if (row?.code === "repair_inspection") return catalogText(REPAIR_DIAGNOSTICS.description, lang);
  return catalogText(row?.description, lang);
}

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "Xidmətlər — CarCat" },
      {
        name: "description",
        content: "Dövri qulluq paketləri və təmir xidmətlərini idarə edin.",
      },
      { property: "og:title", content: "Xidmətlər — CarCat" },
      {
        property: "og:description",
        content: "Servis istiqamətləri, paketlər və fərdi xidmətlərin idarəetməsi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const { lang } = useLang();
  const [items, setItems] = useState<CatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [icons, setIcons] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const current = items.find((row) => row.id === openId) ?? null;
  const iconKey = items.map((row) => `${row.id}:${row.iconUrl ?? ""}`).join("|");

  useEffect(() => {
    let cancelled = false;
    fetchCatalogCategories()
      .then((body) => {
        if (!cancelled) setItems(body?.items ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const created: string[] = [];
    let cancelled = false;
    (async () => {
      const next: Record<number, string> = {};
      for (const row of items) {
        if (!row.iconUrl) continue;
        const url = await fetchCategoryIcon(row.iconUrl);
        if (!url) continue;
        created.push(url);
        next[row.id] = url;
      }
      if (cancelled) {
        created.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setIcons(next);
    })();
    return () => {
      cancelled = true;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [iconKey]);

  const go = (next: number | null) => {
    if (next === openId) return;
    setLeaving(true);
    window.setTimeout(() => {
      setOpenId(next);
      setLeaving(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 160);
  };

  const onToggle = async (row: CatalogCategory, next: boolean) => {
    setError("");
    try {
      const updated = await toggleCatalogCategory(row.id, next);
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <AdminLayout>
      <div className="w-full overflow-hidden">
        <div
          key={openId ?? "root"}
          className={leaving ? "space-y-5 animate-fade-out" : "space-y-5 animate-fade-in"}
        >
          {current?.openable ? (
            <RoutineCategoryDetail
              title={categoryTitle(current, lang)}
              description={categoryDescription(current, lang)}
              onBack={() => go(null)}
            />
          ) : (
            <>
              <PageHeader
                title={uiText(lang, "Xidmətlər", "Services", "Услуги")}
                lead={uiText(
                  lang,
                  "Servis istiqamətlərini aktivləşdirin və dövri qulluq paketlərini idarə edin.",
                  "Activate service lines and manage routine care packages.",
                  "Включайте направления сервиса и управляйте пакетами планового обслуживания.",
                )}
              />
              {error ? <p className="text-[13px] font-medium text-destructive">{error}</p> : null}

              {loading && (
                <ServiceCategoriesSkeleton
                  label={uiText(lang, "Yüklənir...", "Loading...", "Загрузка...")}
                />
              )}
              <div className="grid items-stretch gap-5 sm:grid-cols-2">
                {items.map((row) => {
                  const look = categoryLook(row.code);
                  return (
                    <ServiceCategoryCard
                      key={row.id}
                      title={categoryTitle(row, lang)}
                      description={categoryDescription(row, lang)}
                      active={Boolean(row.active)}
                      openable={Boolean(row.openable)}
                      iconSrc={icons[row.id]}
                      Icon={look.Icon}
                      chip={look.chip}
                      statusOn={ui(lang, UI.on)}
                      statusOff={ui(lang, UI.off)}
                      openLabel={ui(lang, UI.open)}
                      onOpen={() => go(row.id)}
                      onToggle={(next) => onToggle(row, next)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
