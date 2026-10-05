import React, { useRef, useState } from "react";
import { Popover } from "@/components/ui/popover";
/** Popover that opens on hover (and still works on click / touch). */
export function HoverPopover({ children }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span
        className="contents"
        onMouseEnter={() => {
          clear();
          setOpen(true);
        }}
        onMouseLeave={() => {
          clear();
          timer.current = setTimeout(() => setOpen(false), 120);
        }}
      >
        {children}
      </span>
    </Popover>
  );
}
