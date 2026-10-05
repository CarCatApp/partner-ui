import { useEffect, useState } from "react";
import { getLines, subscribe } from "@/lib/service-lines";
/** Subscribes to the service-lines store (client-safe, SSR renders initial state). */
export function useServiceLines() {
  const [state, setState] = useState(() => getLines());
  useEffect(() => {
    setState(getLines());
    return subscribe(() => setState(getLines()));
  }, []);
  return state;
}
