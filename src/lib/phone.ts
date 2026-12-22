/** Azerbaijani mobile number helpers — canonical shape: "+994 55 877 47 77". */
/** Keep only the 9 subscriber digits (drops +994 / leading 0). */
export function phoneDigits(input?: string) {
  let d = (input || "").replace(/\D/g, "");
  if (d.startsWith("994")) d = d.slice(3);
  return d.replace(/^0/, "").slice(0, 9);
}
/** Mask any input into "+994 XX XXX XX XX" progressively (for typing). */
export function maskPhone(input: string) {
  const d = phoneDigits(input);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return `+994${parts.length ? " " + parts.join(" ") : ""}`;
}
/** Display a stored number in the canonical format; falls back to the raw value. */
export function formatPhone(input: string) {
  const d = phoneDigits(input);
  return d.length === 9 ? maskPhone(d) : input;
}
/** Digits only, incl. country code — for tel: / WhatsApp links. */
export function phoneLink(input: string) {
  const d = phoneDigits(input);
  return d.length === 9 ? `994${d}` : (input || "").replace(/\D/g, "");
}
/** Full valid number check. */
export const PHONE_PATTERN = /^\+994 \d{2} \d{3} \d{2} \d{2}$/;
