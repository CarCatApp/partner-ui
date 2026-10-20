import React, { useState } from "react";
import { Check, Copy, MessageCircle, Phone } from "lucide-react";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { customerLabel } from "@/lib/customer-label";
import { formatPhone, phoneLink } from "@/lib/phone";
import { HoverPopover } from "./HoverPopover";
import { CustomerPhoto } from "./CustomerPhoto";
/** Customer contact popover: phone (copyable) + WhatsApp shortcut. */
export function CustomerPopover({ booking, t, children }) {
  const waNumber = phoneLink(booking.phone);
  const pretty = formatPhone(booking.phone);
  const label = customerLabel(booking.customerName, booking.phone);
  const [copied, setCopied] = useState(false);
  const copyPhone = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(pretty);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <HoverPopover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0 overflow-hidden">
        <div className="p-4 bg-muted border-b border-border">
          <div className="flex items-center gap-3">
            <CustomerPhoto
              userId={booking.customerUserId}
              name={label}
              className="h-12 w-12 rounded-full object-cover border border-border"
            />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold truncate">{label}</div>
              <div className="text-[11.5px] text-muted-foreground truncate">
                {t("customer.contact")}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent transition-colors">
            <Phone className="h-4 w-4 text-primary shrink-0" />
            <a href={`tel:${waNumber}`} className="min-w-0 flex-1">
              <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                {t("customer.phone")}
              </div>
              <div className="text-[13px] font-medium truncate tabular-nums">{pretty}</div>
            </a>
            <button
              onClick={copyPhone}
              aria-label="copy phone"
              className="shrink-0 h-7 w-7 inline-flex items-center justify-center rounded-md border border-border bg-background/60 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="p-3 pt-0">
          <a
            href={`https://web.whatsapp.com/send?phone=${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-[#25D366] text-white text-[13px] font-semibold hover:opacity-90 transition-opacity"
          >
            <MessageCircle className="h-4 w-4" /> {t("customer.whatsapp")}
          </a>
        </div>
      </PopoverContent>
    </HoverPopover>
  );
}
