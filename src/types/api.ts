/**
 * Bodies of the staff API, as the panel reads them. A field is optional when the API can leave it
 * out, so the panel needs a fallback for it.
 */
import type { LocalizedText } from "./common";

export type BookingMode = "instant" | "approval";
export type CompletionMode = "detailed" | "webhook";
export type StaffRole = "HEAD_ADMIN" | "PARTNER_ADMIN" | "BRANCH_ADMIN";
export type NoteKind = "reject" | "no_show";

export interface Page<T> {
  items?: T[];
  page?: number;
  totalPages?: number;
}

// Sign-in

export interface LoginResponse {
  accessToken?: string;
  mustChangePassword?: boolean;
  name?: string;
  surname?: string;
  role?: StaffRole;
}

export interface PasswordResetResponse {
  message?: string;
  resetToken?: string;
}

// Branches and profile

export interface Branch {
  id: number;
  name?: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  instagram?: string;
  photo?: unknown;
  active?: boolean;
  partnerActive?: boolean;
  completionMode?: string;
}

export interface Organization {
  partner?: { id?: number; name?: string; branches?: Branch[] };
  staffName?: string;
  staffSurname?: string;
  staffRole?: StaffRole;
}

export interface BrandModel {
  id: number;
  name?: string;
  series?: string | null;
  viscosity?: string | null;
  unit?: string | null;
  price?: number | null;
}

export interface BrandModelBody {
  name: string;
  series: string;
  viscosity: string | null;
  unit: string;
  price: number | null;
}

export interface BrandModelService {
  id: number;
  title?: string;
  oil?: boolean;
  models?: BrandModel[];
}

export interface BranchProfile {
  branchId?: number | null;
  partnerId?: number | null;
  name?: string;
  instagram?: string;
  contactEmail?: string;
  workingHoursWeekday?: string;
  workingHoursSaturday?: string;
  workingHoursSunday?: string;
  brandModelServices?: BrandModelService[];
  canUploadBranchPhoto?: boolean;
  hasPhoto?: boolean;
  hasStaffPhoto?: boolean;
  completionMode?: CompletionMode;
  staffName?: string;
  staffSurname?: string;
  staffRole?: StaffRole | "";
}

export interface BranchProfileBody {
  name: string;
  instagram: string;
  contactEmail: string;
}

export interface WorkingHoursBody {
  weekdayStart: string;
  weekdayEnd: string;
  saturdayStart: string;
  saturdayEnd: string;
  sundayStart: string;
  sundayEnd: string;
}

export interface StaffNameBody {
  name: string;
  surname: string;
}

export interface ServicedGoods {
  groups?: {
    id: number;
    title?: string;
    brands?: { id: number; name?: string; price?: number | null }[];
  }[];
}

// Service catalog

export interface CatalogCategory {
  id: number;
  code: string;
  title?: LocalizedText;
  description?: LocalizedText;
  iconUrl?: string | null;
  active?: boolean;
  openable?: boolean;
}

export interface OfferedServices {
  groups?: {
    id: number;
    title?: LocalizedText;
    services?: { id: number; title?: LocalizedText }[];
  }[];
}

export interface CarePackage {
  id: number;
  name?: string;
  packageInfo?: string;
  price?: number | null;
  active?: boolean;
  services?: {
    offeredServiceId: number;
    enabled?: boolean;
    title?: LocalizedText;
    behaviorTitle?: LocalizedText;
  }[];
}

export interface CarePackageBody {
  name: string;
  packageInfo: string;
  price: number;
  serviceIds: number[];
  active?: boolean;
}

export type PriceField = "priceSimple" | "priceMedium" | "priceComplex";
export type ServicePrices = Partial<Record<PriceField, number | null>>;

export interface IndividualService extends ServicePrices {
  id: number;
  code?: string;
  title?: LocalizedText;
  active?: boolean;
}

// Slots

export interface SlotRow {
  slotId: number;
  calendarId?: number | null;
  packageId?: number | null;
  individualServiceId?: number | null;
  day: string;
  start: string;
  end: string;
  capacity?: number;
  bookedCount?: number;
  status?: string;
  dayHidden?: boolean;
  bookingMode?: BookingMode;
}

export type SlotCoverageRow = Pick<SlotRow, "day" | "packageId" | "individualServiceId">;

/** Service whose slots a request changes. */
export interface SlotTarget {
  packageId?: number;
  individualServiceId?: number;
  repairInspection?: true;
}

export interface SlotDayHiddenBody extends SlotTarget {
  day: string;
  branchId?: number | null;
  hidden: boolean;
}

interface SlotHours {
  start: string;
  end: string;
  capacity: number;
  bookingMode: BookingMode;
  breakStart: string | null;
  breakEnd: string | null;
}

export interface GenerateSlotsBody {
  branchId?: number;
  packageIds: number[];
  individualServiceIds: number[];
  repairInspection: boolean;
  startDate: string;
  endDate: string;
  durationMin: number;
  saturday: boolean;
  sunday: boolean;
  weekday: SlotHours;
  weekend: SlotHours | null;
}

// Bookings

export interface Car {
  brandId?: number;
  brand?: string;
  model?: string;
  plateNumber?: string;
  modelYear?: number;
  color?: string;
  bodyType?: string;
  engineType?: string;
  engineVolume?: number | null;
  mileage?: number | null;
}

export interface TimelineEntry {
  status: string;
  at?: string | null;
  reason?: string;
  changedByRole?: string;
  live?: boolean;
  liveFrom?: string;
  liveSigned?: boolean;
  durationMinutes?: number | null;
  durationType?: string;
}

export interface BookingRow {
  bookingId: number;
  ref?: string;
  day: string;
  start?: string;
  end?: string;
  status: string;
  bookingMode?: BookingMode;
  serviceLabel?: string;
  packageName?: string;
  packagePrice?: number | null;
  individualServices?: { name?: string }[];
  inspection?: { message?: string } | null;
  vin?: string;
  paidAmounts?: (number | string)[];
  promoCode?: string;
  discountType?: string;
  discountValue?: number | null;
  carId?: number | null;
  car?: Car | null;
  carBrand?: string;
  carModel?: string;
  plateNumber?: string;
  customerName?: string;
  customerUserId?: number | null;
  customerStatus?: string;
  phone?: string;
  cancelNote?: string;
  createdAt?: string;
  acceptedTime?: string;
  completedTime?: string;
  rejectedTime?: string;
  timeline?: TimelineEntry[];
  timezone?: string;
  partnerName?: string;
  branchId?: number | null;
  branchName?: string;
  completionMode?: CompletionMode;
}

export interface HeadBookingsQuery {
  status?: string;
  page?: number;
  vin?: string;
  plate?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateFrom?: string;
  dateTo?: string;
}

/** New booking pushed to the panel while it is open. */
export interface BookingArrival {
  bookingId: number;
  branchId?: number | null;
  partnerName?: string;
  branchName?: string;
  ref?: string;
  bookingMode?: BookingMode;
  status: string;
  day: string;
  start?: string;
  end?: string;
  brand?: string;
  model?: string;
  vin?: string;
  plateNumber?: string;
  customerName?: string;
  phone?: string;
  packageName?: string;
  packagePrice?: number | null;
  serviceNames?: string[];
  issue?: string;
  createdAt?: string;
}

/** Saved reason for a rejection or a no-show. */
export interface StaffNote {
  id: number;
  title: string;
}

/** A saved reason, or one the staff wrote. */
export interface ReasonBody {
  noteId?: number;
  reason?: string;
}

export interface Feedback {
  bookingFeedbackId?: number;
  bookingId?: number;
  ref?: string;
  visibilityStatus?: string;
  customerName?: string;
  branchName?: string;
  appointment?: string;
  rating?: number | null;
  note?: string;
  createdAt?: string;
  reactedAt?: string;
}

// Car history

export interface Money {
  amount?: number | string | null;
  currency?: string;
}

export interface Visit {
  id: number;
  date?: string;
  mileage?: number | null;
  packageName?: string;
  services?: {
    serviceCode?: string;
    serviceName?: string;
    universalServiceId?: number;
    nextServiceDate?: string;
    nextServiceMileage?: number | null;
    cost?: Money | null;
    finalAmount?: Money | null;
  }[];
  parts?: { name?: string }[];
  amount?: Money | null;
  cost?: Money | null;
  inspectionNote?: string;
  invoiceNumber?: string;
}

export interface CarHistory {
  brand?: string;
  model?: string;
  plateNumber?: string;
  branchName?: string;
  items?: Visit[];
}

// Completion form

export type CompletionKind = "package" | "individual" | "one_time" | "inspection";

export interface CompletionDraftCard {
  kind: CompletionKind;
  offeredServiceId?: number | null;
  individualServiceId?: number | null;
  title?: string;
  groupTitle?: string;
  maintenanceCode?: string | null;
  priceIncluded?: boolean;
  priceMin?: number | null;
  priceMax?: number | null;
  nextDateOpen?: boolean;
  nextMileageOpen?: boolean;
}

export interface CompletionPackage {
  id: number;
  name?: string;
  price?: number | null;
  cards?: CompletionDraftCard[];
}

export interface CompletionGood {
  id: number;
  name?: string;
  price?: number | null;
}

export interface CompletionGoodsGroup {
  title?: string;
  brands?: CompletionGood[];
}

export interface CompletionDraft {
  carePackageId?: number | null;
  packageName?: string;
  packagePrice?: number | null;
  packageCatalog?: CompletionPackage[];
  individualCatalog?: (CompletionDraftCard & { individualServiceId: number })[];
  cards?: CompletionDraftCard[];
  goods?: CompletionGoodsGroup[];
  inspectionNote?: string;
}

export interface CompletionLine {
  kind: CompletionKind;
  offeredServiceId: number | null;
  individualServiceId: number | null;
  title: string | null;
  date: string;
  mileage: number;
  nextDate: string | null;
  nextMileage: number | null;
  brandModelId: null;
  productName: string | null;
  productQty: number | null;
  productUnit: string | null;
  productAmount: number | null;
  productDiscountPercent: number | null;
  productFinalAmount: number | null;
  price: number | null;
  discountPercent: number | null;
  finalAmount: number | null;
}

export interface CompletionBody {
  date: string;
  mileage: number;
  discountPercent: number | null;
  notes: string | null;
  syncPackage: boolean;
  carePackageId: number | null;
  lines: CompletionLine[];
}

// Chat

export type ChatRole = "branch" | "customer" | "system";
export type Delivery = "sent" | "delivered" | "seen";

/** Booking a chat belongs to. */
export interface ChatBooking {
  bookingNumber?: string;
  ref?: string;
  status?: string;
  slotStart?: string;
  services?: string[];
  vehicle?: string;
}

export interface ChatThread {
  conversationId?: number | null;
  bookingId?: number | null;
  branchId?: number | null;
  ref?: string;
  customerName?: string;
  customerUserId?: number | null;
  phone?: string;
  booking?: ChatBooking | null;
  otherActiveBookings?: number;
  unreadCount?: number;
  lastMessageAt?: string;
  lastMessageFromRole?: ChatRole;
  lastMessageKind?: string;
  lastMessageText?: string;
}

export interface ChatInbox {
  threads: ChatThread[];
  directThreads: ChatThread[];
  branches: Branch[];
}

export interface ChatAttachment {
  uploadId: string;
  kind?: string;
  fileName?: string;
  sizeBytes?: number;
  durationMs?: number;
  mime?: string;
  contentType?: string;
  width?: number;
  height?: number;
  unavailable?: boolean;
}

export interface ChatProposal {
  id?: number;
  status?: string;
  fromTime?: string;
  toTime?: string;
  day?: string;
}

export interface ChatMessageRow {
  serverId?: number;
  clientMessageId: string;
  fromRole: ChatRole;
  kind?: string;
  text?: string;
  createdAt?: string;
  delivery?: Delivery;
  attachment?: ChatAttachment | null;
  replyTo?: {
    serverId?: number;
    fromRole?: ChatRole;
    kind?: string;
    text?: string;
    fileName?: string;
  } | null;
  proposal?: ChatProposal | null;
}

export interface ChatConversation {
  timeChangeAllowed?: boolean;
}

/** One event of a conversation's live stream. */
export interface ChatLivePayload {
  event?: string;
  message?: ChatMessageRow;
  clientMessageId?: string;
  clientMessageIds?: string[];
  delivery?: Delivery;
  isTyping?: boolean;
  fromRole?: ChatRole;
  authorId?: number;
  role?: ChatRole;
  online?: boolean;
}

/** One event of the inbox's live stream. */
export interface InboxLiveEvent {
  refresh?: boolean;
  bookingId?: number | null;
  conversationId?: number | null;
  branchId?: number | null;
  fromRole?: ChatRole;
  direct?: boolean;
}

export interface OfferDay {
  day: string;
  label: string;
  slots?: { rangeId: number; start: string }[];
}

export interface TimeOptions {
  serviceName?: string;
  days?: OfferDay[];
}
