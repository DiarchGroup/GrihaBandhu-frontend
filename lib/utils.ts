import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toCamelCase(str?: string | null): string {
  if (!str) return "";
  const trimmed = str.trim();
  if (!trimmed) return "";
  if (trimmed.includes("@")) return trimmed;
  return trimmed
    .toLowerCase()
    .replace(/(^|\s|[.,\/\-_])([a-z])/g, (_, boundary, letter) => boundary + letter.toUpperCase());
}

export const toTitleCase = toCamelCase;

