import { useEffect, useMemo, useState } from "react";
import { fetchCompletionDraft } from "@/lib/staff-catalog";
import { lineGross, num, todayIso, totals } from "./service-catalog";

/** Kinds that repeat: they get next date / next km and feed reminders. */
export const PERIODIC_KINDS = new Set(["package", "individual"]);

let seq = 0;

/** One card of the dialog. date/mileage "" = same as the visit. */
function toCard(view, added = false) {
  seq += 1;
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
    productMode: "preset",
    productName: "",
    productAmount: "",
    qty: "1",
    date: "",
    mileage: "",
    nextDate: "",
    nextDateOff: false,
    nextMileage: "",
    nextMileageOff: false,
    notes: "",
  };
}

const blankOneTime = () => toCard({ kind: "one_time", title: "" }, true);

/** All state of the "Xidməti tamamla" dialog, loaded from GET …/completion-draft. */
export function useCompleteForm(booking) {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null);
  const [date, setDate] = useState(todayIso());
  const [mileage, setMileage] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [cards, setCards] = useState([]);
  const [addKind, setAddKind] = useState("periodic");
  const [pickId, setPickId] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    fetchCompletionDraft(booking.id)
      .then((body) => {
        if (!alive) return;
        setDraft(body);
        setCards((body?.cards ?? []).map((c) => toCard(c)));
        setMileage(body?.carMileage == null ? "" : String(body.carMileage));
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
  }, [booking.id]);

  /** Goods by id, flattened from the heading groups. */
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

  const usedIndividual = new Set(cards.map((c) => c.individualServiceId).filter(Boolean));
  const available = (draft?.individualCatalog ?? []).filter(
    (item) => !usedIndividual.has(item.individualServiceId),
  );

  const addService = () => {
    if (addKind === "oneTime") {
      setCards((prev) => [...prev, blankOneTime()]);
      return;
    }
    const item = available.find((i) => String(i.individualServiceId) === pickId);
    if (!item) return;
    setCards((prev) => [...prev, toCard(item, true)]);
    setPickId("");
  };

  const form = { packagePrice: draft?.packagePrice ?? 0, cards, discountPercent };
  const sums = totals(form, goodsById);

  /** Per-card validation messages (AC16/AC17). */
  const cardErrors = (card) => {
    const out = [];
    if ((card.kind === "one_time" || card.kind === "inspection") && !card.title.trim())
      out.push("title");
    for (const key of ["price", "discount", "finalOverride", "qty", "productAmount"]) {
      if (card[key] !== "" && num(card[key]) < 0) out.push(key);
    }
    if (card.discount !== "" && num(card.discount) > 100) out.push("discount");
    if (
      !card.priceIncluded &&
      card.finalOverride !== "" &&
      num(card.finalOverride) > lineGross(card, goodsById)
    )
      out.push("finalOverride");
    return out;
  };
  const mileageMissing = mileage === "" || num(mileage) < 0;
  const discountInvalid =
    discountPercent !== "" && (num(discountPercent) < 0 || num(discountPercent) > 100);
  const valid =
    !mileageMissing && !discountInvalid && cards.every((c) => cardErrors(c).length === 0);

  /** Body for POST …/complete (money in AZN). */
  const toRequest = () => ({
    date,
    mileage: Math.round(num(mileage)),
    discountPercent: discountPercent === "" ? null : num(discountPercent),
    lines: cards.map((c) => {
      const periodic = PERIODIC_KINDS.has(c.kind);
      const otherProduct = c.productMode === "other";
      return {
        kind: c.kind,
        offeredServiceId: c.offeredServiceId,
        individualServiceId: c.individualServiceId,
        title: c.title.trim() || null,
        date: c.date || date,
        mileage: c.mileage === "" ? Math.round(num(mileage)) : Math.round(num(c.mileage)),
        nextDate: periodic && !c.nextDateOff && c.nextDate ? c.nextDate : null,
        nextMileage:
          periodic && !c.nextMileageOff && c.nextMileage !== ""
            ? Math.round(num(c.nextMileage))
            : null,
        goodId: otherProduct ? null : c.goodId,
        productName: otherProduct ? c.productName.trim() || null : null,
        productQty: c.goodId || (otherProduct && c.productName.trim()) ? num(c.qty || 1) : null,
        productAmount: c.productAmount === "" ? null : num(c.productAmount),
        price: c.priceIncluded || c.price === "" ? null : num(c.price),
        discountPercent: c.priceIncluded || c.discount === "" ? null : num(c.discount),
        finalAmount: c.priceIncluded || c.finalOverride === "" ? null : num(c.finalOverride),
        notes: c.notes.trim() || null,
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
    mileage,
    setMileage,
    discountPercent,
    setDiscountPercent,
    cards,
    update,
    removeCard,
    addKind,
    setAddKind,
    pickId,
    setPickId,
    available,
    addService,
    sums,
    cardErrors,
    mileageMissing,
    discountInvalid,
    valid,
    showErrors,
    setShowErrors,
    toRequest,
  };
}
