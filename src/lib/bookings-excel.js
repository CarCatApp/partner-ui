import { requestOf } from "@/lib/booking-request";
import { formatDateLabel } from "@/lib/bookings/format";
import { hasCustomerName } from "@/lib/customer-label";
import { customerStatusLabel } from "@/lib/customer-status";
import { formatPhone } from "@/lib/phone";
import { bookingNumber } from "@/lib/booking-number";
import { cancelReasonExcel, cancelWhoExcel } from "@/lib/bookings/cancel-who";

const STATUS_AZ = {
  pending: "Təsdiq gözləyən",
  confirmed: "Xidmətə hazır",
  processing: "İcra edilir",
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

function stringCell(value) {
  return `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
}

/** SpreadsheetML number. Dot decimal, two places. Blank stays blank so SUM skips a missing amount. */
function numberCell(value) {
  return `<Cell ss:StyleID="azn"><Data ss:Type="Number">${value}</Data></Cell>`;
}

function modeAz(booking) {
  if (booking.status === "pending") return "Təsdiqli bron";
  if (booking.status === "confirmed" || booking.status === "processing") {
    return booking.bookingMode === "instant" ? "Ani bron" : "Təsdiqli bron";
  }
  return "";
}

function paidTotal(booking) {
  if (
    booking.status !== "completed" ||
    !Array.isArray(booking.paidAmounts) ||
    booking.paidAmounts.length === 0
  ) {
    return null;
  }
  const cents = booking.paidAmounts.reduce((total, value) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? total + Math.round(amount * 100) : total;
  }, 0);
  return cents / 100;
}

function rowCells(booking, head) {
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
    cancelWhoExcel(booking),
    cancelReasonExcel(booking),
    customerStatusLabel(booking.customerStatus),
    hasCustomerName(booking.customerName) ? String(booking.customerName).trim() : "",
    formatPhone(booking.phone) || "",
    booking.brand || "",
    booking.model || "",
    booking.vin || "",
    booking.plate || "",
  );
  const amount = paidTotal(booking);
  return [...values.map(stringCell), amount == null ? "<Cell></Cell>" : numberCell(amount)];
}

/** One booking per row. Headers and values stay in Azerbaijani. Branch column when several branches are listed. */
export function downloadBookingsExcel(bookings, { head = false } = {}) {
  const headers = ["Tarix", "Saat", "Kod", "Bron tipi", "Status"];
  if (head) headers.push("Filial");
  headers.push(
    "Xidmət",
    "Kim ləğv edib",
    "İmtina səbəbi",
    "Avtomobil statusu",
    "Ad",
    "Telefon",
    "Marka",
    "Model",
    "VIN",
    "Nömrə",
    "Məbləğ",
  );
  const headerRow = `<Row>${headers.map(stringCell).join("")}</Row>`;
  const body = bookings
    .map((booking) => `<Row>${rowCells(booking, head).join("")}</Row>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
<Style ss:ID="azn"><NumberFormat ss:Format="0.00"/></Style>
</Styles>
<Worksheet ss:Name="Rezervlər">
<Table>
${headerRow}
${body}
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
