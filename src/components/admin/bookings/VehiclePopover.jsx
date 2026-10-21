import React from "react";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatMileage } from "@/lib/vehicle-specs";
import { BrandLogo } from "../BrandLogo";
import { HoverPopover } from "./HoverPopover";

function shown(value) {
  if (value == null) return "—";
  const text = String(value).trim();
  return text === "" ? "—" : text;
}

/** Vehicle details from the cars row. Empty columns stay empty. */
export function VehiclePopover({ booking, children }) {
  const car = booking.car || {};
  const brand = car.brand || booking.brand || "";
  const model = car.model || booking.model || "";
  const rows = [
    ["Marka", shown(brand)],
    ["Model", shown(model)],
    ["Rəng", shown(car.color)],
    ["Ban növü", shown(car.bodyType)],
    ["Yanacaq növü", shown(car.engineType)],
    ["İstehsal ili", shown(car.modelYear)],
    ["Mühərrik həcmi", car.engineVolume == null ? "—" : `${car.engineVolume} sm³`],
    ["Təqribi cari yürüş", car.mileage == null ? "—" : formatMileage(car.mileage)],
  ];
  return (
    <HoverPopover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <div className="mb-2 flex items-center gap-2">
          <BrandLogo brandId={car.brandId} brand={brand} className="h-8 w-8" imgClassName="h-5 w-5" />
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold truncate">{shown(brand)}</div>
            <div className="text-[10.5px] text-muted-foreground truncate">{shown(model)}</div>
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
