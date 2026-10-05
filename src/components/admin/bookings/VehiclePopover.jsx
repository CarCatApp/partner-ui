import React from "react";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatMileage, vehicleSpecs } from "@/lib/vehicle-specs";
import { BrandLogo } from "../BrandLogo";
import { HoverPopover } from "./HoverPopover";
/** Vehicle details popover: brand, model, body, fuel, year, engine, mileage. */
export function VehiclePopover({ booking, children }) {
  const s = vehicleSpecs(booking.vin, booking.brand, booking.model);
  const rows = [
    ["Marka", s.brand],
    ["Model", s.model],
    ["Ban növü", s.body],
    ["Yanacaq növü", s.fuel],
    ["İstehsal ili", String(s.year)],
    ["Mühərrik həcmi", s.engine],
    ["Cari yürüş", formatMileage(s.mileage)],
  ];
  return (
    <HoverPopover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3">
        <div className="mb-2 flex items-center gap-2">
          <BrandLogo brand={booking.brand} className="h-8 w-8" imgClassName="h-5 w-5" />
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold truncate">{s.brand}</div>
            <div className="text-[10.5px] text-muted-foreground truncate">{s.model}</div>
          </div>
        </div>
        <div className="divide-y divide-border/70">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[11px] text-muted-foreground">{k}</span>
              <span className="text-[11.5px] font-medium text-right truncate">{v}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </HoverPopover>
  );
}
