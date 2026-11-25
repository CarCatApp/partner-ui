import { requestOf } from "@/lib/booking-request";
import { formatDateLabel } from "@/lib/bookings/format";
import { hasCustomerName } from "@/lib/customer-label";
import { customerStatusLabel } from "@/lib/customer-status";
import { formatPhone } from "@/lib/phone";
import { bookingNumber } from "@/lib/booking-number";

const STATUS_AZ = {
  pending: "Təsdiq gözləyən",
  confirmed: "Xidmətə hazır",
  completed: "Tamamlanmış",
  rejected: "Rədd edilmiş",
  canceled: "Ləğv edilmiş",
  cancelled: "Ləğv edilmiş",
  no_show: "Gəlmədi",
};

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cell(value) {
  return `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
}

function modeAz(booking) {
  if (booking.status === "pending") return "Təsdiqli bron";
  if (booking.status === "confirmed") {
    return booking.bookingMode === "instant" ? "Ani bron" : "Təsdiqli bron";
  }
  return "";
}

function paidTotal(booking) {
  if (booking.status !== "completed" || !Array.isArray(booking.paidAmounts)) return "";
  const sum = booking.paidAmounts.reduce((total, value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? total + amount : total;
  }, 0);
  return booking.paidAmounts.length === 0 ? "" : sum.toFixed(2);
}

function rowValues(booking, head) {
  const values = [
    booking.date ? formatDateLabel(booking.date) : "",
    booking.time || "",
    bookingNumber(booking),
    modeAz(booking),
    STATUS_AZ[booking.status] || "",
  ];
  if (head) values.push(booking.branchName || "");
  values.push(
    requestOf(booking).label || "",
    customerStatusLabel(booking.customerStatus),
    hasCustomerName(booking.customerName) ? String(booking.customerName).trim() : "",
    formatPhone(booking.phone) || "",
    booking.brand || "",
    booking.model || "",
    booking.vin || "",
    booking.plate || "",
    paidTotal(booking),
  );
  return values;
}

/** One booking per row. Headers and values stay in Azerbaijani. Branch column only for head admin. */
export function downloadBookingsExcel(bookings, { head = false } = {}) {
  const headers = ["Tarix", "Saat", "Kod", "Bron tipi", "Status"];
  if (head) headers.push("Filial");
  headers.push(
    "Xidmət",
    "Müştəri statusu",
    "Ad",
    "Telefon",
    "Marka",
    "Model",
    "VIN",
    "Nömrə",
    "Məbləğ",
  );
  const rows = [headers, ...bookings.map((booking) => rowValues(booking, head))];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="Rezervlər">
<Table>
${rows.map((row) => `<Row>${row.map(cell).join("")}</Row>`).join("\n")}
</Table>
</Worksheet>
</Workbook>`;
  const blob = new Blob(["\uFEFF", xml], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "rezervler.xls";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
