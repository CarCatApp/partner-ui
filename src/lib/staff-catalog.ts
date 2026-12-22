import { apiBaseUrl } from "@/config";
import {
  isCooperationSuspended,
  readSelectedBranchId,
  readSession,
  redirectIfAccessExpired,
  redirectToLogin,
} from "@/lib/auth";
import type {
  BookingRow,
  BranchProfile,
  BranchProfileBody,
  BrandModelBody,
  CarHistory,
  CarePackage,
  CarePackageBody,
  CatalogCategory,
  CompletionBody,
  CompletionDraft,
  Feedback,
  GenerateSlotsBody,
  HeadBookingsQuery,
  IndividualService,
  NoteKind,
  OfferedServices,
  Organization,
  Page,
  ReasonBody,
  ServicePrices,
  ServicedGoods,
  SlotCoverageRow,
  SlotDayHiddenBody,
  SlotRow,
  SlotTarget,
  StaffNameBody,
  StaffNote,
  TimelineEntry,
  WorkingHoursBody,
} from "@/types/api";

/** What a status change sends along: the reason, or the completion form. */
export type BookingActionBody = ReasonBody | CompletionBody;

function readLang() {
  if (typeof window === "undefined") return "az";
  try {
    return localStorage.getItem("lang") || "az";
  } catch {
    return "az";
  }
}

function authHeaders() {
  const token = readSession().token;
  const headers: Record<string, string> = { "Accept-Language": readLang() };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function apiMessage(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return `${res.status}`;
  try {
    const data = JSON.parse(text);
    return data?.message || data?.error || text.slice(0, 180);
  } catch {
    return text.slice(0, 180);
  }
}

function withSelectedBranch(url: string) {
  if (typeof url !== "string" || url.includes("/booking/staff/branches")) return url;
  if (readSession().role !== "PARTNER_ADMIN") return url;
  const branchId = readSelectedBranchId();
  if (branchId == null) return url;
  const hashAt = url.indexOf("#");
  const bare = hashAt === -1 ? url : url.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : url.slice(hashAt);
  const queryAt = bare.indexOf("?");
  const path = queryAt === -1 ? bare : bare.slice(0, queryAt);
  const params = new URLSearchParams(queryAt === -1 ? "" : bare.slice(queryAt + 1));
  params.set("branchId", String(branchId));
  const query = params.toString();
  return query ? `${path}?${query}${hash}` : `${path}${hash}`;
}

async function staffFetch(url: string, options?: RequestInit): Promise<Response> {
  if (redirectIfAccessExpired()) return new Promise<never>(() => {});
  const res = await fetch(withSelectedBranch(url), options);
  if (res.status === 401) {
    redirectToLogin();
    return new Promise<never>(() => {});
  }
  if (res.status === 403) {
    const message = await apiMessage(res.clone());
    if (message === "Staff token required" || isCooperationSuspended(message)) {
      redirectToLogin();
      return new Promise<never>(() => {});
    }
  }
  return res;
}

export async function fetchCatalogCategories(): Promise<Page<CatalogCategory>> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/catalog/categories`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function toggleCatalogCategory(
  categoryId: number,
  active: boolean,
): Promise<CatalogCategory> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/catalog/categories/${categoryId}`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchOfferedServices(): Promise<OfferedServices> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/catalog/offered-services`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchCarePackages(
  branchId?: number | null,
): Promise<{ packages?: CarePackage[] }> {
  const query = branchId == null ? "" : `?${new URLSearchParams({ branchId: String(branchId) })}`;
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/catalog/care-packages${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function createCarePackage(body: CarePackageBody): Promise<unknown> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/catalog/care-packages`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function updateCarePackage(
  packageId: number,
  body: CarePackageBody,
): Promise<unknown> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/catalog/care-packages/${packageId}`,
    {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function setCarePackageActive(packageId: number, active: boolean): Promise<unknown> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/catalog/care-packages/${packageId}/active`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}
export async function fetchIndividualServices(): Promise<{ services?: IndividualService[] }> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/catalog/individual-services`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function setIndividualServiceActive(
  serviceId: number,
  active: boolean,
): Promise<Partial<IndividualService>> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/catalog/individual-services/${serviceId}/active`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function updateIndividualServicePrices(
  serviceId: number,
  prices: ServicePrices,
): Promise<Partial<IndividualService>> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/catalog/individual-services/${serviceId}/prices`,
    {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(prices),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffBranches(): Promise<Organization> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/branches`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchBranchProfile(): Promise<BranchProfile> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/branch/profile`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

async function sendProfile(path: string, method: string, body?: object): Promise<BranchProfile> {
  const res = await staffFetch(`${apiBaseUrl}${path}`, {
    method,
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: body == null ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function patchBranchProfile(body: BranchProfileBody) {
  return sendProfile("/api/v1/booking/staff/branch/profile", "PATCH", body);
}

export function patchWorkingHours(body: WorkingHoursBody) {
  return sendProfile("/api/v1/booking/staff/branch/working-hours", "PATCH", body);
}

export function patchBranchEmail(contactEmail: string) {
  return sendProfile("/api/v1/booking/staff/branch/profile/email", "PATCH", { contactEmail });
}

export function patchStaffName(body: StaffNameBody) {
  return sendProfile("/api/v1/booking/staff/me", "PATCH", body);
}

export function addBrandModel(serviceId: number, body: BrandModelBody) {
  return sendProfile(
    `/api/v1/booking/staff/branch/brand-model-services/${serviceId}/models`,
    "POST",
    body,
  );
}

export function updateBrandModel(serviceId: number, modelId: number, body: BrandModelBody) {
  return sendProfile(
    `/api/v1/booking/staff/branch/brand-model-services/${serviceId}/models/${modelId}`,
    "PATCH",
    body,
  );
}

export async function fetchServicedGoods(): Promise<ServicedGoods> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/branch/serviced-goods`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

/** price: unit price in AZN or null. */
export async function addServicedGood(
  headingId: number,
  name: string,
  price: number | null = null,
): Promise<ServicedGoods> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/branch/serviced-goods/${headingId}`,
    {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ name, price }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function updateServicedGood(
  headingId: number,
  goodId: number,
  name: string,
  price: number | null = null,
): Promise<ServicedGoods> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/branch/serviced-goods/${headingId}/${goodId}`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ name, price }),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function deleteServicedGood(
  headingId: number,
  goodId: number,
): Promise<ServicedGoods> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/branch/serviced-goods/${headingId}/${goodId}`,
    { method: "DELETE", headers: authHeaders() },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function deleteBrandModel(serviceId: number, modelId: number) {
  return sendProfile(
    `/api/v1/booking/staff/branch/brand-model-services/${serviceId}/models/${modelId}`,
    "DELETE",
  );
}

async function uploadPhoto(path: string, file: File): Promise<unknown> {
  const form = new FormData();
  form.append("file", file);
  const res = await staffFetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function uploadBranchPhoto(file: File) {
  return uploadPhoto("/api/v1/photo/for/branch/upload", file);
}

export function uploadBranchBadge(file: File) {
  return uploadPhoto("/api/v1/photo/for/branch/badge/upload", file);
}

export function uploadStaffPhoto(file: File) {
  return uploadPhoto("/api/v1/photo/for/staff/upload", file);
}

export async function fetchAuthedBlob(path: string) {
  const res = await staffFetch(`${apiBaseUrl}${path}`, { headers: authHeaders() });
  if (!res.ok) return null;
  return URL.createObjectURL(await res.blob());
}

export async function fetchCategoryIcon(iconUrl: string | null | undefined) {
  if (!iconUrl) return null;
  const path = iconUrl.startsWith("http") ? iconUrl : `${apiBaseUrl}${iconUrl}`;
  const res = await staffFetch(path, { headers: authHeaders() });
  if (!res.ok) return null;
  return URL.createObjectURL(await res.blob());
}

export async function generateStaffSlots(body: GenerateSlotsBody): Promise<{ message?: string }> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/generate`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffSlots(
  day: string,
  branchId?: number | null,
): Promise<{ slots?: SlotRow[] }> {
  const query = new URLSearchParams({ day });
  if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function openBookingLive(branchId: number, signal: AbortSignal) {
  const query = new URLSearchParams({ branchId: String(branchId) });
  return staffFetch(`${apiBaseUrl}/api/v1/booking/staff/live?${query}`, {
    headers: { ...authHeaders(), Accept: "text/event-stream" },
    signal,
  });
}

export function openHeadBookingLive(signal: AbortSignal) {
  return staffFetch(`${apiBaseUrl}/api/v1/booking/staff/live/head`, {
    headers: { ...authHeaders(), Accept: "text/event-stream" },
    signal,
  });
}

export async function fetchStaffCarHistory({
  vin,
  carId,
  branchId,
}: {
  vin: string;
  carId?: number | string | null;
  branchId: number | string;
}): Promise<CarHistory> {
  const query = new URLSearchParams();
  if (vin) query.set("vin", vin);
  if (carId != null && carId !== "") query.set("carId", String(carId));
  if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/cars/history?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffFeedbacks({
  branchId,
  branchIds,
  page,
}: { branchId?: number; branchIds?: number[]; page?: number } = {}): Promise<Page<Feedback>> {
  const query = new URLSearchParams({ page: String(page || 1) });
  if (Array.isArray(branchIds) && branchIds.length > 1) query.set("branchIds", branchIds.join(","));
  else if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/feedbacks?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffBookings(branchId?: number | null): Promise<Page<BookingRow>> {
  const query = new URLSearchParams({ status: "board", page: "1", pageSize: "200" });
  if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/bookings?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

/** Rows the partner hid. Separate from the board so the 200 cap does not drop them. */
export async function fetchStaffHiddenBookings(
  branchId?: number | null,
): Promise<Page<BookingRow>> {
  const query = new URLSearchParams({ status: "hidden", page: "1", pageSize: "200" });
  if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/bookings?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchHeadBookings({
  status = "pending",
  page = 1,
  vin,
  plate,
  firstName,
  lastName,
  phone,
  dateFrom,
  dateTo,
}: HeadBookingsQuery = {}): Promise<Page<BookingRow>> {
  const query = new URLSearchParams({ status, page: String(page), pageSize: "20" });
  const text = { vin, plate, firstName, lastName, phone, dateFrom, dateTo };
  for (const [key, value] of Object.entries(text)) {
    if (value != null && String(value).trim() !== "") query.set(key, String(value).trim());
  }
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/bookings?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffBookingHistory(
  bookingId: number | string,
): Promise<{ timeline?: TimelineEntry[] }> {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/history`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffNotes(kind: NoteKind): Promise<{ items?: StaffNote[] }> {
  const query = new URLSearchParams({ kind });
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/notes?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

async function postBookingAction(
  bookingId: number | string,
  action: string,
  body?: object,
): Promise<unknown> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/${action}`,
    {
      method: "POST",
      headers: body ? { ...authHeaders(), "Content-Type": "application/json" } : authHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function acceptStaffBooking(bookingId: number | string) {
  return postBookingAction(bookingId, "accept");
}

export function rejectStaffBooking(bookingId: number | string, body?: BookingActionBody) {
  return postBookingAction(bookingId, "reject", body);
}

/** body: completion form (see useCompleteForm.toRequest). Without it only the status changes. */
export function startProcessingStaffBooking(bookingId: number | string) {
  return postBookingAction(bookingId, "processing");
}

export function returnReadyStaffBooking(bookingId: number | string) {
  return postBookingAction(bookingId, "ready");
}

export function completeStaffBooking(bookingId: number | string, body?: BookingActionBody) {
  return postBookingAction(bookingId, "complete", body);
}

/** Cards, individual-service list and products for the "Xidməti tamamla" dialog. Money in AZN. */
export async function fetchCompletionDraft(bookingId: number | string): Promise<CompletionDraft> {
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/bookings/${bookingId}/completion-draft`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export function noShowStaffBooking(bookingId: number | string, body?: BookingActionBody) {
  return postBookingAction(bookingId, "no-show", body);
}

/** Hides the row from the partner list. Status and the customer side stay the same. */
export function hideStaffBooking(bookingId: number | string) {
  return postBookingAction(bookingId, "hide");
}

/** Puts a hidden row back on its status tab. Status stays the same. */
export function unhideStaffBooking(bookingId: number | string) {
  return postBookingAction(bookingId, "unhide");
}

export async function changeStaffSlotCapacity(slotId: string, delta: number) {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/${slotId}/capacity`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ delta }),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
}

export async function setStaffSlotHidden(slotId: string, hidden: boolean) {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/${slotId}/hidden`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ hidden }),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
}

export async function setStaffSlotDayHidden(body: SlotDayHiddenBody) {
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/day-hidden`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
}

/** Deletes only the given service's hours on that day: { packageId } | { individualServiceId } | { repairInspection: true }. */
export async function deleteStaffCalendar(calendarId: number, target: SlotTarget) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(target ?? {})) {
    if (value != null) query.set(key, String(value));
  }
  const res = await staffFetch(
    `${apiBaseUrl}/api/v1/booking/staff/calendars/${calendarId}?${query}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    },
  );
  if (!res.ok) throw new Error(await apiMessage(res));
}

/** Deletes that service's hours from today on. Returns `{ message }`. */
export async function deleteStaffSlotsFromToday(
  target: SlotTarget,
  branchId?: number | null,
): Promise<{ message?: string }> {
  const query = new URLSearchParams();
  if (branchId != null) query.set("branchId", String(branchId));
  for (const [key, value] of Object.entries(target ?? {})) {
    if (value != null) query.set(key, String(value));
  }
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/from-today?${query}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}

export async function fetchStaffSlotCoverage(
  branchId?: number | null,
): Promise<{ days?: SlotCoverageRow[] }> {
  const query = new URLSearchParams();
  if (branchId != null) query.set("branchId", String(branchId));
  const res = await staffFetch(`${apiBaseUrl}/api/v1/booking/staff/slots/coverage?${query}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await apiMessage(res));
  return res.json();
}
