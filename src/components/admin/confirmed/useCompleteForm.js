import { useEffect, useMemo, useState } from "react";
import { catalogText } from "@/lib/service-categories";
import { fetchCarePackages, fetchCompletionDraft } from "@/lib/staff-catalog";
import { num, productGross, todayIso, totals } from "./service-catalog";

/** Kinds that repeat: they get next date / next km and feed reminders. */
export const PERIODIC_KINDS = new Set(["package", "individual"]);

/** Booked package for the dialog. Price comes from the booking, or from the branch catalog when that copy is empty. */
function packageFromDraft(body) {
  if (!body) return null;
  const catalog = (body.packageCatalog ?? []).find(
    (row) => body.carePackageId != null && String(row.id) === String(body.carePackageId),
  );
  const booked = num(body.packagePrice);
  const price = booked > 0 ? booked : num(catalog?.price);
  const name = (body.packageName || catalog?.name || "").trim();
  if (body.carePackageId == null && !name && price <= 0) return null;
  return {
    id: body.carePackageId ?? catalog?.id ?? null,
    name,
    price,
    infoLines: [],
  };
}

let seq = 0;

/** One card of the dialog. date/mileage inherit the visit (frozen on the card). */
function toCard(view, added = false) {
  seq += 1;
  const nextDateOpen = view.nextDateOpen !== false;
  const nextMileageOpen = view.nextMileageOpen !== false;
  return {
    uid: `c${seq}`,
    added,
    kind: view.kind,
    offeredServiceId: view.offeredServiceId ?? null,
    individualServiceId: view.individualServiceId ?? null,
    title: view.title ?? "",
    groupTitle: view.groupTitle ?? "",
    maintenanceCode: view.maintenanceCode ?? null,
    priceIncluded: !!view.priceIncluded,
    priceMin: view.priceMin ?? null,
    priceMax: view.priceMax ?? null,
    price: "",
    discount: "",
    finalOverride: "",
    goodId: null,
    productMode: view.kind === "one_time" || view.kind === "inspection" ? "other" : "preset",
    productName: "",
    productUnit: "",
    productAmount: "",
    productDiscount: "",
    productFinalOverride: "",
    qty: "1",
    nextDate: "",
    nextDateOff: !nextDateOpen,
    nextDateOpen,
    nextMileage: "",
    nextMileageOff: !nextMileageOpen,
    nextMileageOpen,
    notes: "",
  };
}

const blankOneTime = () =>
  toCard({ kind: "one_time", title: "", nextDateOpen: false, nextMileageOpen: false }, true);

/** Active branch package → the shape the complete dialog adds. */
function carePackageOption(pkg, lang, draftOption) {
  const services = (pkg.services ?? []).filter((row) => row.enabled !== false);
  const option = {
    id: pkg.id,
    name: pkg.name ?? "",
    price: num(pkg.price),
    infoLines: [],
    cards: services.map((row) => ({
      kind: "package",
      offeredServiceId: row.offeredServiceId,
      title: catalogText(row.title, lang),
      groupTitle: catalogText(row.behaviorTitle, lang),
      priceIncluded: true,
    })),
  };
  if (!draftOption) return option;
  return {
    ...option,
    name: option.name || draftOption.name || "",
    price: option.price > 0 ? option.price : num(draftOption.price),
    cards: option.cards.length ? option.cards : (draftOption.cards ?? []),
  };
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Booking day as yyyy-MM-dd. Draft wins; the list row is the fallback. */
function appointmentDayOf(booking, draft) {
  const iso = String(draft?.appointmentDay || booking?.date || "").trim();
  return ISO_DAY.test(iso) ? iso : "";
}

/** All state of the "Xidməti tamamla" dialog, loaded from GET …/completion-draft. */
export function useCompleteForm(booking, lang) {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null);
  const [date, setDateState] = useState(() => appointmentDayOf(booking, null) || todayIso());
  const [mileage, setMileage] = useState("");
  const [mileageUnit, setMileageUnit] = useState("km");
  const [pkg, setPkg] = useState(null);
  const [discountPercent, setDiscountPercent] = useState("");
  const [notes, setNotes] = useState("");
  const [cards, setCards] = useState([]);
  const [addKind, setAddKind] = useState("periodic");
  const [pickId, setPickId] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [carePackages, setCarePackages] = useState(null);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    fetchCompletionDraft(booking.id)
      .then((body) => {
        if (!alive) return;
        setDraft(body);
        setCards((body?.cards ?? []).map((c) => toCard(c)));
        const day = appointmentDayOf(booking, body);
        if (day) setDateState(day);
        setMileage("");
        setMileageUnit("km");
        setPkg(packageFromDraft(body));
        setNotes("");
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "");
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [booking.id, booking.date]);

  useEffect(() => {
    let alive = true;
    fetchCarePackages(booking.branchId)
      .then((body) => {
        if (!alive) return;
        const rows = body?.packages ?? [];
        if (rows.some((row) => row.active !== false) || booking.branchId == null) {
          setCarePackages(rows);
          return;
        }
        return fetchCarePackages().then((again) => {
          if (!alive) return;
          setCarePackages(again?.packages ?? rows);
        });
      })
      .catch(() => {
        if (!alive) return;
        setCarePackages([]);
      });
    return () => {
      alive = false;
    };
  }, [booking.id, booking.branchId]);

  /** Brand models by id, flattened from the heading groups. */
  const goodsById = useMemo(() => {
    const map = new Map();
    for (const group of draft?.goods ?? []) {
      for (const brand of group.brands ?? []) {
        map.set(brand.id, { ...brand, heading: group.title });
      }
    }
    return map;
  }, [draft]);

  const update = (uid, patch) =>
    setCards((prev) => prev.map((c) => (c.uid === uid ? { ...c, ...patch } : c)));
  const removeCard = (uid) => setCards((prev) => prev.filter((c) => c.uid !== uid));

  const removePackage = () => {
    setPkg(null);
    setCards((prev) => prev.filter((c) => c.kind !== "package"));
  };

  const packageOptions = useMemo(() => {
    const draftOptions = draft?.packageCatalog ?? [];
    const active = (carePackages ?? []).filter((row) => row.active !== false);
    if (carePackages == null) return draftOptions;
    if (active.length === 0) return draftOptions;
    return active.map((pkg) =>
      carePackageOption(
        pkg,
        lang,
        draftOptions.find((row) => String(row.id) === String(pkg.id)),
      ),
    );
  }, [carePackages, draft, lang]);

  useEffect(() => {
    if (!pkg || carePackages == null) return;
    const live = carePackages.find(
      (row) =>
        (pkg.id != null && String(row.id) === String(pkg.id)) ||
        (row.name && pkg.name && row.name.trim() === pkg.name.trim()),
    );
    if (!live) return;
    const specs = carePackageOption(live, lang).cards;
    if (specs.length === 0) return;
    setCards((prev) => {
      const current = prev.filter((c) => c.kind === "package");
      const byId = new Map(current.map((c) => [String(c.offeredServiceId), c]));
      const next = specs.map((spec) => {
        const existing =
          spec.offeredServiceId != null ? byId.get(String(spec.offeredServiceId)) : null;
        return existing ?? toCard({ ...spec, kind: "package", priceIncluded: true });
      });
      const same =
        next.length === current.length && next.every((card, i) => card.uid === current[i]?.uid);
      if (same) return prev;
      return [...next, ...prev.filter((c) => c.kind !== "package")];
    });
    setPkg((prev) => {
      if (!prev) return prev;
      const id = prev.id ?? live.id;
      if (String(prev.id) === String(id) && !prev.infoLines?.length) return prev;
      return { ...prev, id, infoLines: [] };
    });
  }, [pkg, carePackages, lang]);

  /** One package on the form. Choosing another replaces the current one, including its lines and price. */
  const applyPackage = (id) => {
    const item = packageOptions.find((row) => String(row.id) === String(id));
    if (!item) return;
    const sameBooked =
      draft?.carePackageId != null && String(draft.carePackageId) === String(item.id);
    const bookedPrice = num(draft?.packagePrice);
    setPkg({
      id: item.id,
      name: sameBooked ? draft.packageName || item.name || "" : (item.name ?? ""),
      price: sameBooked && bookedPrice > 0 ? bookedPrice : num(item.price),
      infoLines: [],
    });
    setCards((prev) => [
      ...prev.filter((c) => c.kind !== "package"),
      ...(item.cards ?? []).map((card) =>
        toCard({ ...card, kind: "package", priceIncluded: true }),
      ),
    ]);
    setPickId("");
  };

  const usedIndividual = new Set(cards.map((c) => c.individualServiceId).filter(Boolean));
  const available = (draft?.individualCatalog ?? []).filter(
    (item) => !usedIndividual.has(item.individualServiceId),
  );

  const addService = () => {
    if (addKind === "oneTime") {
      setCards((prev) => [...prev, blankOneTime()]);
      return;
    }
    if (addKind === "package") {
      applyPackage(pickId);
      return;
    }
    const item = available.find((i) => String(i.individualServiceId) === pickId);
    if (!item) return;
    setCards((prev) => [...prev, toCard(item, true)]);
    setPickId("");
  };

  const form = { packagePrice: pkg?.price ?? 0, cards, discountPercent };
  const sums = totals(form, goodsById);

  /** Per-card validation messages (AC16/AC17). */
  const cardErrors = (card) => {
    const out = [];
    if ((card.kind === "one_time" || card.kind === "inspection") && !card.title.trim())
      out.push("title");
    if (!card.priceIncluded && card.price === "") out.push("price");
    if (!card.productName.trim()) out.push("productName");
    if (!card.productUnit) out.push("productUnit");
    if (card.qty === "" || num(card.qty) <= 0) out.push("qty");
    if (!card.priceIncluded && card.productAmount === "") out.push("productAmount");
    if (PERIODIC_KINDS.has(card.kind) && card.nextDateOpen && !card.nextDateOff && !card.nextDate) {
      out.push("nextDate");
    }
    if (
      PERIODIC_KINDS.has(card.kind) &&
      card.nextMileageOpen &&
      !card.nextMileageOff &&
      card.nextMileage === ""
    ) {
      out.push("nextMileage");
    }
    for (const key of [
      "price",
      "discount",
      "finalOverride",
      "qty",
      "productAmount",
      "productDiscount",
      "productFinalOverride",
    ]) {
      if (card[key] !== "" && num(card[key]) < 0) out.push(key);
    }
    if (card.discount !== "" && num(card.discount) > 100) out.push("discount");
    if (card.productDiscount !== "" && num(card.productDiscount) > 100) out.push("productDiscount");
    if (
      !card.priceIncluded &&
      card.finalOverride !== "" &&
      num(card.finalOverride) > num(card.price || 0)
    )
      out.push("finalOverride");
    if (
      !card.priceIncluded &&
      card.productFinalOverride !== "" &&
      num(card.productFinalOverride) > productGross(card, goodsById)
    )
      out.push("productFinalOverride");
    return out;
  };
  const appointmentDay = appointmentDayOf(booking, draft);
  const setDate = (value) => {
    if (appointmentDay && value && value < appointmentDay) {
      setDateState(appointmentDay);
      return;
    }
    setDateState(value);
  };
  const mileageMissing = mileage === "" || num(mileage) < 0;
  const dateMissing = date === "";
  const dateBeforeAppointment = Boolean(appointmentDay && date && date < appointmentDay);
  const discountInvalid =
    discountPercent !== "" && (num(discountPercent) < 0 || num(discountPercent) > 100);
  const valid =
    !dateMissing &&
    !dateBeforeAppointment &&
    !mileageMissing &&
    !discountInvalid &&
    cards.every((c) => cardErrors(c).length === 0);

  /** Body for POST …/complete (money in AZN). */
  const toRequest = () => ({
    date,
    ...(mileageUnit === "mi"
      ? { mileageMile: Math.round(num(mileage)) }
      : { mileage: Math.round(num(mileage)) }),
    discountPercent: discountPercent === "" ? null : num(discountPercent),
    notes: notes.trim() || null,
    syncPackage: pkg == null || pkg.id != null,
    carePackageId: pkg?.id ?? null,
    lines: cards.map((c) => {
      const periodic = PERIODIC_KINDS.has(c.kind);
      const included = c.kind === "package" || c.priceIncluded;
      const hasProduct = !!c.productName.trim();
      const nextValue =
        periodic && !c.nextMileageOff && c.nextMileage !== ""
          ? Math.round(num(c.nextMileage))
          : null;
      return {
        kind: c.kind,
        offeredServiceId: c.offeredServiceId,
        individualServiceId: c.individualServiceId,
        title: c.title.trim() || null,
        date,
        ...(mileageUnit === "mi"
          ? { mileageMile: Math.round(num(mileage)) }
          : { mileage: Math.round(num(mileage)) }),
        nextDate: periodic && !c.nextDateOff && c.nextDate ? c.nextDate : null,
        ...(mileageUnit === "mi"
          ? { nextMileageMile: nextValue }
          : { nextMileage: nextValue }),
        brandModelId: null,
        productName: hasProduct ? c.productName.trim() || null : null,
        productQty: hasProduct ? num(c.qty || 1) : null,
        productUnit: hasProduct ? c.productUnit || null : null,
        productAmount:
          included || !hasProduct || c.productAmount === "" ? null : num(c.productAmount),
        productDiscountPercent:
          included || !hasProduct || c.productDiscount === "" ? null : num(c.productDiscount),
        productFinalAmount:
          included || !hasProduct || c.productFinalOverride === ""
            ? null
            : num(c.productFinalOverride),
        price: c.priceIncluded || c.price === "" ? null : num(c.price),
        discountPercent: c.priceIncluded || c.discount === "" ? null : num(c.discount),
        finalAmount: c.priceIncluded || c.finalOverride === "" ? null : num(c.finalOverride),
      };
    }),
  });

  return {
    status,
    error,
    draft,
    goodsById,
    date,
    setDate,
    appointmentDay,
    mileage,
    setMileage,
    mileageUnit,
    setMileageUnit,
    discountPercent,
    setDiscountPercent,
    notes,
    setNotes,
    pkg,
    cards,
    update,
    removeCard,
    removePackage,
    addKind,
    setAddKind,
    pickId,
    setPickId,
    available,
    packageOptions,
    packagesLoading: carePackages == null,
    addService,
    sums,
    cardErrors,
    dateMissing,
    dateBeforeAppointment,
    mileageMissing,
    discountInvalid,
    valid,
    showErrors,
    setShowErrors,
    toRequest,
  };
}
