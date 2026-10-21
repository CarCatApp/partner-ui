import { supabase } from "@/integrations/supabase/client";
/** All messages of one booking, oldest first. */
export async function fetchMessages(bookingRef) {
  const { data, error } = await supabase
    .from("booking_messages")
    .select("id, booking_ref, sender, body, created_at")
    .eq("booking_ref", bookingRef)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
export async function sendMessage(bookingRef, sender, body) {
  const text = body.trim();
  if (!text) return;
  const { error } = await supabase
    .from("booking_messages")
    .insert({ booking_ref: bookingRef, sender, body: text });
  if (error) throw error;
}
/** Live updates for one booking's conversation. Returns an unsubscribe fn. */
export function subscribeMessages(bookingRef, onInsert) {
  const channel = supabase
    .channel(`booking-messages-${bookingRef}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "booking_messages",
        filter: `booking_ref=eq.${bookingRef}`,
      },
      (payload) => onInsert(payload.new),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
export function formatChatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString("az-AZ", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}
