import { Fragment, useEffect, useMemo, useState } from "react";
import { Crown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { catalogText, uiText } from "@/lib/service-categories";
import {
  createCarePackage,
  fetchCarePackages,
  fetchOfferedServices,
  setCarePackageActive,
  updateCarePackage,
} from "@/lib/staff-catalog";
import { useLang } from "@/components/admin/LanguageProvider";

function emptyCreate() {
  return { name: "", price: "", active: true, selected: new Set() };
}

function formFromPackage(pkg) {
  return {
    name: pkg.name || "",
    price: pkg.price == null ? "" : String(pkg.price),
    active: pkg.active !== false,
    selected: new Set(
      (pkg.services ?? []).filter((row) => row.enabled).map((row) => row.offeredServiceId),
    ),
  };
}

function sameIds(left, right) {
  if (left.size !== right.size) return false;
  for (const id of left) if (!right.has(id)) return false;
  return true;
}

function packageDirty(pkg, form) {
  if ((form.name || "") !== (pkg.name || "")) return true;
  const savedPrice = pkg.price == null ? "" : String(pkg.price);
  if (String(form.price) !== savedPrice) return true;
  const savedSelected = new Set(
    (pkg.services ?? []).filter((row) => row.enabled).map((row) => row.offeredServiceId),
  );
  return !sameIds(form.selected, savedSelected);
}

function PackageHead({
  lang,
  variant,
  badge,
  name,
  price,
  active,
  busy,
  onName,
  onPrice,
  onActive,
}) {
  const create = variant === "create";
  return (
    <div
      className={cn(
        "flex h-[280px] flex-col items-center gap-2.5 rounded-2xl border px-3 py-4 text-center",
        create
          ? "border-neutral-200 bg-white text-neutral-950 shadow-sm"
          : "border-neutral-300 bg-neutral-300 text-neutral-950 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50",
      )}
    >
      <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-primary-foreground">
        {badge}
      </span>
      <div className="flex w-full items-center justify-center gap-1.5">
        <Crown
          className={cn(
            "size-4 shrink-0",
            create ? "text-neutral-800" : "text-neutral-950 dark:text-neutral-100",
          )}
        />
        <input
          value={name}
          onChange={(e) => onName(e.target.value.slice(0, 80))}
          placeholder={uiText(lang, "Paket adı", "Package name", "Название пакета")}
          aria-label={uiText(lang, "Paket adı", "Package name", "Название пакета")}
          className={cn(
            "min-w-0 flex-1 rounded-md border px-1 py-0.5 text-center text-[15px] font-semibold tracking-[-0.01em] outline-none transition placeholder:font-medium",
            create
              ? "border-neutral-300 bg-white text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950"
              : "border-neutral-400 bg-neutral-200 text-neutral-950 placeholder:text-neutral-600 focus:border-neutral-950 dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-50 dark:placeholder:text-neutral-400 dark:focus:border-neutral-200",
          )}
        />
      </div>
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
            "h-10 rounded-xl pr-7 text-right text-[19px] font-semibold tabular-nums tracking-[-0.02em]",
            create
              ? "border-neutral-300 bg-white text-neutral-950 placeholder:text-neutral-500"
              : "border-neutral-400 bg-neutral-200 text-neutral-950 placeholder:text-neutral-600 dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-50 dark:placeholder:text-neutral-400",
          )}
        />
        <span
          className={cn(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm",
            create ? "text-neutral-600" : "text-neutral-700 dark:text-neutral-300",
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
        <span
          className={cn(
            "text-[11px] font-medium",
            create ? "text-neutral-600" : "text-neutral-700 dark:text-neutral-300",
          )}
        >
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
  const [groups, setGroups] = useState([]);
  const [packages, setPackages] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [api, setApi] = useState(null);
  const [index, setIndex] = useState(0);
  const [createForm, setCreateForm] = useState(emptyCreate);
  const [editById, setEditById] = useState({});

  const canSlide = packages.length > 0;
  const opts = useMemo(
    () => ({
      align: "start",
      loop: canSlide,
      watchDrag: (_embla, event) => {
        const target = event.target;
        if (!target || typeof target.closest !== "function") return true;
        return !target.closest("input, textarea, button, [role='switch']");
      },
    }),
    [canSlide],
  );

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

  useEffect(() => {
    if (!api) return undefined;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    onSelect();
    return () => api.off("select", onSelect);
  }, [api]);

  useEffect(() => {
    api?.reInit();
  }, [api, packages.length]);

  const currentPkg = index > 0 ? (packages[index - 1] ?? null) : null;
  const currentForm = currentPkg
    ? (editById[currentPkg.id] ?? formFromPackage(currentPkg))
    : createForm;

  function patchCreate(patch) {
    setCreateForm((prev) => ({ ...prev, ...patch }));
  }

  function patchEdit(pkg, patch) {
    setEditById((prev) => {
      const base = prev[pkg.id] ?? formFromPackage(pkg);
      return { ...prev, [pkg.id]: { ...base, ...patch } };
    });
  }

  function toggleService(id, on) {
    if (!currentPkg) {
      setCreateForm((prev) => {
        const selected = new Set(prev.selected);
        if (on) selected.add(id);
        else selected.delete(id);
        return { ...prev, selected };
      });
      return;
    }
    setEditById((prev) => {
      const base = prev[currentPkg.id] ?? formFromPackage(currentPkg);
      const selected = new Set(base.selected);
      if (on) selected.add(id);
      else selected.delete(id);
      return { ...prev, [currentPkg.id]: { ...base, selected } };
    });
  }

  async function reloadPackages() {
    const body = await fetchCarePackages();
    setPackages(body?.packages ?? []);
  }

  async function submit() {
    const form = currentForm;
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
    setSaving(true);
    setError("");
    const body = {
      name: form.name.trim(),
      price: priceNumber,
      serviceIds: [...form.selected],
    };
    try {
      if (!currentPkg) {
        await createCarePackage({ ...body, active: form.active });
        setCreateForm(emptyCreate());
        await reloadPackages();
        api?.scrollTo(0);
      } else {
        const id = currentPkg.id;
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
      setError(err.message || uiText(lang, "Saxlanılmadı", "Could not save", "Не сохранилось"));
    } finally {
      setSaving(false);
    }
  }

  async function setSavedActive(pkg, active) {
    if (pkg.active === active) return;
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
      setError(err.message || "");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <p className="text-[13px] text-muted-foreground">
        {uiText(lang, "Yüklənir...", "Loading...", "Загрузка...")}
      </p>
    );
  }

  const createBadge = uiText(lang, "Fərdi paket", "Custom", "Свой пакет");
  const savedBadge = uiText(lang, "Paket", "Package", "Пакет");

  return (
    <section className="overflow-x-auto">
      <table className="w-full min-w-[600px] table-fixed border-collapse">
        <colgroup>
          <col className="w-[60%]" />
          <col className="w-[40%]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-background">
          <tr>
            <th className="bg-background pb-4 pr-4 align-bottom text-left">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                {uiText(lang, "Xidmətlər", "Services", "Услуги")}
              </span>
            </th>
            <th className="bg-background px-1.5 pb-4 align-bottom">
              <Carousel setApi={setApi} opts={opts} className={canSlide ? "px-10" : undefined}>
                <CarouselContent className="ml-0">
                  <CarouselItem className="pl-0" inert={index !== 0}>
                    <PackageHead
                      lang={lang}
                      variant="create"
                      badge={createBadge}
                      name={createForm.name}
                      price={createForm.price}
                      active={createForm.active}
                      onName={(name) => patchCreate({ name })}
                      onPrice={(price) => patchCreate({ price })}
                      onActive={(active) => patchCreate({ active })}
                    />
                  </CarouselItem>
                  {packages.map((pkg, pkgIndex) => {
                    const draft = editById[pkg.id] ?? formFromPackage(pkg);
                    return (
                      <CarouselItem key={pkg.id} className="pl-0" inert={index !== pkgIndex + 1}>
                        <PackageHead
                          lang={lang}
                          variant="saved"
                          badge={savedBadge}
                          name={draft.name}
                          price={draft.price}
                          active={pkg.active !== false}
                          busy={busyId === pkg.id}
                          onName={(name) => patchEdit(pkg, { name })}
                          onPrice={(price) => patchEdit(pkg, { price })}
                          onActive={(active) => setSavedActive(pkg, active)}
                        />
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
                {canSlide ? (
                  <>
                    <CarouselPrevious className="left-0 top-1/2 border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground" />
                    <CarouselNext className="right-0 top-1/2 border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground" />
                  </>
                ) : null}
              </Carousel>
              {canSlide ? (
                <p className="mt-2 text-center text-[12px] font-semibold tracking-[0.14em] text-muted-foreground">
                  {index + 1} / {packages.length + 1}
                </p>
              ) : null}
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const list = group.services ?? [];
            return (
              <Fragment key={group.id}>
                <tr className="bg-muted/50">
                  <td
                    colSpan={2}
                    className="border-y border-border px-3 py-2 text-[12px] font-bold uppercase tracking-[0.08em] text-foreground"
                  >
                    {catalogText(group.title, lang)}
                  </td>
                </tr>
                {list.map((it) => {
                  const title = catalogText(it.title, lang);
                  const on = currentForm.selected.has(it.id);
                  return (
                    <tr
                      key={it.id}
                      className="border-b border-border/60 last:border-b-0 hover:bg-muted/25"
                    >
                      <td className="py-2.5 pr-4 pl-3 text-[13px] leading-snug text-foreground">
                        {title}
                      </td>
                      <td className="bg-primary/[0.04] px-1.5 py-2.5 text-center">
                        <Switch
                          checked={on}
                          onCheckedChange={(value) => toggleService(it.id, value)}
                          aria-label={title}
                          className="mx-auto"
                        />
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {error ? <p className="mt-3 text-[13px] font-medium text-destructive">{error}</p> : null}
      <div className="sticky bottom-0 mt-4 bg-background/95 py-3 backdrop-blur">
        <Button
          type="button"
          disabled={saving || (currentPkg != null && !packageDirty(currentPkg, currentForm))}
          onClick={submit}
          className="h-12 w-full rounded-xl text-[15px] font-semibold"
        >
          {saving
            ? uiText(lang, "Saxlanır...", "Saving...", "Сохранение...")
            : currentPkg
              ? uiText(lang, "Yadda saxla", "Save", "Сохранить")
              : uiText(lang, "Paketi yarat", "Create package", "Создать пакет")}
        </Button>
      </div>
    </section>
  );
}
