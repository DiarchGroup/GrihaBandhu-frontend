"use client";

import { useSyncExternalStore } from "react";

// Frontend-only store for project statuses set in the UI (not yet persisted to
// the backend). Shared across pages (Projects list + dashboard) and kept in
// localStorage so it survives navigation/refresh in the same browser.
const KEY = "grb:project-status";

type StatusMap = Record<string, string>;

function read(): StatusMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}") as StatusMap;
  } catch {
    return {};
  }
}

let cache: StatusMap = read();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function setProjectStatus(projectId: string, status: string): void {
  cache = { ...cache, [projectId]: status };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* ignore quota/availability errors — in-memory copy still updates */
  }
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  // Reflect changes made in other tabs.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) { cache = read(); cb(); }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): StatusMap {
  return cache;
}

// Server render has no localStorage; start empty and hydrate on the client.
function getServerSnapshot(): StatusMap {
  return {};
}

// Subscribe to the whole status map.
export function useProjectStatuses(): StatusMap {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
