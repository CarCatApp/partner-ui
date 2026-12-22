import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Message of a caught error, empty when it has none. */
export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "");
