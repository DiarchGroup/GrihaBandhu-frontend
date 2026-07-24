"use client";

import { useSyncExternalStore } from "react";
import type { DocFile } from "@/app/(superadmin)/admin-documents/_components/documents-data";

// Frontend-only store for per-project document edits made in the UI (add /
// edit / delete). There's no documents API yet, so these live in localStorage
// and are shared across the Documents list and the per-project detail page.
const KEY = "grb:admin-documents";

type OverrideMap = Record<string, DocFile[]>;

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

// Replace a project's full document list.
export function setFiles(projectId: string, files: DocFile[]): void {
  write({ ...cache, [projectId]: files });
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

export function useDocumentOverrides(): OverrideMap {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
