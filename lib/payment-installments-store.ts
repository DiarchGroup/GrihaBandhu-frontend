"use client";

import { useSyncExternalStore } from "react";
import type { Installment } from "@/app/(superadmin)/admin-payments/_components/payments-data";

// Frontend-only store for per-project installment edits made in the UI (add /
// edit / delete). There's no payments API yet, so these live in localStorage
// and are shared across the Payments list and the per-project detail page.
const KEY = "grb:admin-payments";

type OverrideMap = Record<string, Installment[]>;

function read(): OverrideMap {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    return parsed && typeof parsed === "object" ? (parsed as OverrideMap) : {};
  } catch {
    return {};
  }
}

let cache: OverrideMap = read();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function write(next: OverrideMap) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* ignore quota/availability errors — in-memory copy still updates */
  }
  emit();
}

// Replace a project's full installment list.
export function setInstallments(projectId: string, installments: Installment[]): void {
  write({ ...cache, [projectId]: installments });
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) { cache = read(); cb(); }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): OverrideMap {
  return cache;
}

// Server render has no localStorage; start empty and hydrate on the client.
function getServerSnapshot(): OverrideMap {
  return {};
}

export function usePaymentOverrides(): OverrideMap {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
