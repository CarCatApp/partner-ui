import { Fragment, useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn, errorMessage } from "@/lib/utils";
import { catalogText, uiText } from "@/lib/service-categories";
import {
  createCarePackage,
  fetchCarePackages,
  fetchOfferedServices,
  setCarePackageActive,
  updateCarePackage,
} from "@/lib/staff-catalog";
import { useLang } from "@/components/admin/LanguageProvider";
import { PriceTableSkeleton } from "./Skeletons";
import type { CarePackage, OfferedServices } from "@/types/api";
import type { Lang } from "@/types/common";

interface PackageForm {
  name: string;
  packageInfo: string;
  price: string;
  active: boolean;
  selected: Set<number>;
}

function emptyCreate(): PackageForm {
  return { name: "", packageInfo: "", price: "", active: true, selected: new Set() };
}

function formFromPackage(pkg: CarePackage): PackageForm {
  return {
    name: pkg.name || "",
    packageInfo: pkg.packageInfo || "",
    price: pkg.price == null ? "" : String(pkg.price),
    active: pkg.active !== false,
    selected: new Set(
      (pkg.services ?? []).filter((row) => row.enabled).map((row) => row.offeredServiceId),
    ),
  };
}

function sameIds(left: Set<number>, right: Set<number>) {
  if (left.size !== right.size) return false;
  for (const id of left) if (!right.has(id)) return false;
  return true;
}

function packageDirty(pkg: CarePackage, form: PackageForm) {
  if ((form.name || "") !== (pkg.name || "")) return true;
  if ((form.packageInfo || "").trim() !== (pkg.packageInfo || "").trim()) return true;
  const savedPrice = pkg.price == null ? "" : String(pkg.price);
  if (String(form.price) !== savedPrice) return true;
  const savedSelected = new Set(
    (pkg.services ?? []).filter((row) => row.enabled).map((row) => row.offeredServiceId),
  );
  return !sameIds(form.selected, savedSelected);
}

interface PackageHeadProps {
  lang: Lang;
  variant: "create" | "saved";
  badge: string;
  name: string;
  packageInfo: string;
  price: string;
  active: boolean;
  busy: boolean;
  onName: (name: string) => void;
  onPackageInfo: (packageInfo: string) => void;
  onPrice: (price: string) => void;
  onActive: (active: boolean) => void;
}

function PackageHead({
  lang,
  variant,
  badge,
  name,
  packageInfo,
  price,
  active,
  busy,
  onName,
  onPackageInfo,
  onPrice,
  onActive,
}: PackageHeadProps) {
  const create = variant === "create";
  return (
    <div
      className={cn(
        "flex min-h-[168px] flex-col items-center gap-2.5 rounded-lg border px-3 py-4 text-center",
        create ? "border-dashed border-input" : "border-transparent bg-background",
      )}
    >
      <span className="rounded-full bg-primary px-3 py-1 text-[12px] font-semibold text-primary-foreground">
        {badge}
      </span>
      <div className="flex w-full items-center justify-center gap-1.5">
        <Crown className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={name}
          onChange={(e) => onName(e.target.value.slice(0, 80))}
          placeholder={uiText(lang, "Paket adı", "Package name", "Название пакета")}
          aria-label={uiText(lang, "Paket adı", "Package name", "Название пакета")}
          className={cn(
            "min-w-0 flex-1 rounded-sm border px-2 py-1.5 text-center text-[15px] font-semibold tracking-[-0.01em] outline-none transition placeholder:font-medium",
            "border-input bg-card text-foreground placeholder:text-muted-foreground focus:border-foreground",
          )}
        />
      </div>
      <textarea
        value={packageInfo}
        onChange={(e) => onPackageInfo(e.target.value.slice(0, 400))}
        rows={2}
        maxLength={400}
        placeholder={uiText(lang, "Təsvir", "Description", "Описание")}
        aria-label={uiText(lang, "Paket təsviri", "Package description", "Описание пакета")}
        className={cn(
          "w-full resize-none rounded-sm border px-2 py-1.5 text-center text-[13px] font-normal leading-snug outline-none transition placeholder:font-medium",
          "border-input bg-card text-foreground placeholder:text-muted-foreground focus:border-foreground",
        )}
      />
      <div className="relative w-full max-w-[150px]">
        <Input
          type="number"
          min={0}
          step="1"
          value={price}
          onChange={(e) => onPrice(e.target.value)}
          placeholder="0"
          aria-label={uiText(lang, "Paket qiyməti", "Package price", "Цена пакета")}
          className={cn(
            "pr-7 text-right text-[19px] font-semibold tabular-nums tracking-[-0.02em]",
            "border-input bg-card text-foreground placeholder:text-muted-foreground",
          )}
        />
        <span
          className={cn(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground",
          )}
        >
          ₼
        </span>
      </div>
      <div className="mt-auto flex flex-col items-center gap-1.5 pt-1">
        <Switch
          checked={active}
          disabled={busy}
          onCheckedChange={onActive}
          aria-label={uiText(lang, "Paketi aktivləşdir", "Activate package", "Активировать пакет")}
        />
        <span className={cn("text-[12px] font-medium text-muted-foreground")}>
          {active
            ? uiText(lang, "Aktiv", "Active", "Активно")
            : uiText(lang, "Bağlı", "Off", "Выключено")}
        </span>
      </div>
    </div>
  );
}

export function ServicePackages() {
  const { lang } = useLang();
  const [groups, setGroups] = useState<NonNullable<OfferedServices["groups"]>>([]);
  const [packages, setPackages] = useState<CarePackage[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | "create" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [createForm, setCreateForm] = useState(emptyCreate);
  const [editById, setEditById] = useState<Record<number, PackageForm>>({});

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([fetchOfferedServices(), fetchCarePackages()])
      .then(([servicesResult, packagesResult]) => {
        if (cancelled) return;
        if (servicesResult.status === "fulfilled") {
          setGroups(servicesResult.value?.groups ?? []);
        } else {
          setError(servicesResult.reason?.message || "");
        }
        if (packagesResult.status === "fulfilled") {
          setPackages(packagesResult.value?.packages ?? []);
        } else {
          setError(packagesResult.reason?.message || "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeCount = packages.filter((pkg) => pkg.active !== false).length;
  const showCreate = activeCount < 3;

  function formOf(pkg: CarePackage) {
    return editById[pkg.id] ?? formFromPackage(pkg);
  }

  function patchCreate(patch: Partial<PackageForm>) {
    setCreateForm((prev) => ({ ...prev, ...patch }));
  }

  function patchEdit(pkg: CarePackage, patch: Partial<PackageForm>) {
    setEditById((prev) => {
      const base = prev[pkg.id] ?? formFromPackage(pkg);
      return { ...prev, [pkg.id]: { ...base, ...patch } };
    });
  }

  function toggleService(pkg: CarePackage | null, id: number, on: boolean) {
    if (!pkg) {
      setCreateForm((prev) => {
        const selected = new Set(prev.selected);
        if (on) selected.add(id);
        else selected.delete(id);
        return { ...prev, selected };
      });
      return;
    }
    setEditById((prev) => {
      const base = prev[pkg.id] ?? formFromPackage(pkg);
      const selected = new Set(base.selected);
      if (on) selected.add(id);
      else selected.delete(id);
      return { ...prev, [pkg.id]: { ...base, selected } };
    });
  }

  async function reloadPackages() {
    const body = await fetchCarePackages();
    setPackages(body?.packages ?? []);
  }

  async function submit(pkg: CarePackage | null) {
    const form = pkg ? formOf(pkg) : createForm;
    const priceNumber = Number(form.price);
    if (
      !form.name.trim() ||
      form.price === "" ||
      !Number.isInteger(priceNumber) ||
      priceNumber < 0 ||
      form.selected.size === 0
    ) {
      setError(
        uiText(
          lang,
          "Ad, qiymət və ən azı bir xidmət seçin",
          "Enter a name, a price, and at least one service",
          "Укажите название, цену и хотя бы одну услугу",
        ),
      );
      return;
    }
    if (!pkg && !showCreate) return;
    setSavingId(pkg ? pkg.id : "create");
    setError("");
    const body = {
      name: form.name.trim(),
      packageInfo: form.packageInfo.trim(),
      price: priceNumber,
      serviceIds: [...form.selected],
    };
    try {
      if (!pkg) {
        await createCarePackage({ ...body, active: form.active });
        setCreateForm(emptyCreate());
        await reloadPackages();
      } else {
        const id = pkg.id;
        await updateCarePackage(id, body);
        setEditById((prev) => {
          if (!prev[id]) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        await reloadPackages();
      }
    } catch (err) {
      setError(
        errorMessage(err) || uiText(lang, "Saxlanılmadı", "Could not save", "Не сохранилось"),
      );
    } finally {
      setSavingId(null);
    }
  }

  async function setSavedActive(pkg: CarePackage, active: boolean) {
    if (pkg.active === active) return;
    if (active && pkg.active === false && activeCount >= 3) {
      setError(
        uiText(
          lang,
          "Bu şöbədə artıq 3 aktiv paket var",
          "This branch already has 3 active packages",
          "У этой точки уже 3 активных пакета",
        ),
      );
      return;
    }
    const previous = pkg.active;
    setBusyId(pkg.id);
    setError("");
    setPackages((prev) => prev.map((row) => (row.id === pkg.id ? { ...row, active } : row)));
    try {
      await setCarePackageActive(pkg.id, active);
    } catch (err) {
      setPackages((prev) =>
        prev.map((row) => (row.id === pkg.id ? { ...row, active: previous } : row)),
      );
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <PriceTableSkeleton label={uiText(lang, "Yüklənir...", "Loading...", "Загрузка...")} />;
  }

  const createBadge = uiText(lang, "Fərdi paket", "Custom", "Свой пакет");
  const savedBadge = uiText(lang, "Paket", "Package", "Пакет");
  const columns = showCreate ? [...packages, null] : packages;
  const columnCount = columns.length + 1;

  function columnForm(pkg: CarePackage | null) {
    return pkg ? formOf(pkg) : createForm;
  }

  return (
    <section className="glass overflow-x-auto rounded-2xl p-4 sm:p-6">
      <table className="w-full border-collapse" style={{ minWidth: 280 + columns.length * 200 }}>
        <thead className="sticky top-0 z-10 bg-card">
          <tr>
            <th className="min-w-[220px] bg-card pb-4 pr-4 align-bottom text-left">
              <span className="text-[13px] font-medium text-muted-foreground">
                {uiText(lang, "Xidmətlər", "Services", "Услуги")}
              </span>
            </th>
            {columns.map((pkg) => {
              const form = columnForm(pkg);
              const id = pkg ? pkg.id : "create";
              return (
                <th key={id} className="min-w-[190px] bg-card px-1.5 pb-4 align-bottom">
                  <PackageHead
                    lang={lang}
                    variant={pkg ? "saved" : "create"}
                    badge={pkg ? savedBadge : createBadge}
                    name={form.name}
                    packageInfo={form.packageInfo}
                    price={form.price}
                    active={pkg ? pkg.active !== false : form.active}
                    busy={pkg ? busyId === pkg.id : false}
                    onName={(name) => (pkg ? patchEdit(pkg, { name }) : patchCreate({ name }))}
                    onPackageInfo={(packageInfo) =>
                      pkg ? patchEdit(pkg, { packageInfo }) : patchCreate({ packageInfo })
                    }
                    onPrice={(price) => (pkg ? patchEdit(pkg, { price }) : patchCreate({ price }))}
                    onActive={(active) =>
                      pkg ? setSavedActive(pkg, active) : patchCreate({ active })
                    }
                  />
                  <Button
                    type="button"
                    disabled={savingId != null || (pkg != null && !packageDirty(pkg, form))}
                    onClick={() => submit(pkg)}
                    className="mt-2 w-full"
                  >
                    {savingId === id
                      ? uiText(lang, "Saxlanır...", "Saving...", "Сохранение...")
                      : pkg
                        ? uiText(lang, "Saxla", "Save", "Сохранить")
                        : uiText(lang, "Paketi yarat", "Create package", "Создать пакет")}
                  </Button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const list = group.services ?? [];
            return (
              <Fragment key={group.id}>
                <tr>
                  <td
                    colSpan={columnCount}
                    className="border-b border-border px-3 pb-2 pt-6 text-[15px] font-bold text-foreground"
                  >
                    {catalogText(group.title, lang)}
                  </td>
                </tr>
                {list.map((it) => {
                  const title = catalogText(it.title, lang);
                  return (
                    <tr key={it.id} className="border-b border-border">
                      <td className="py-2.5 pr-4 pl-3 text-sm leading-snug text-foreground">
                        {title}
                      </td>
                      {columns.map((pkg) => {
                        const on = columnForm(pkg).selected.has(it.id);
                        return (
                          <td key={pkg ? pkg.id : "create"} className="px-1.5 py-2.5 text-center">
                            <Switch
                              checked={on}
                              onCheckedChange={(value) => toggleService(pkg, it.id, value)}
                              aria-label={title}
                              className="mx-auto"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {error ? <p className="mt-3 text-[13px] font-medium text-destructive">{error}</p> : null}
    </section>
  );
}
