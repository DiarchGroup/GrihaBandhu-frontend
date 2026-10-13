// Readers for GET /projects/:projectId/live-monitor. No published schema.

export type SiteCamera = {
  id: string;
  // Generic in the data ("Camera 1"); `location` is what identifies the view.
  name: string;
  location?: string;
  status?: string;
  activeViewers?: number;
};

export type SiteLog = {
  id: string;
  time?: string;
  description: string;
  badge?: string;
  colorKey?: string;
};

const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

// Untrusted input: coerce to the shapes above and drop rows missing an id.
export function toCameras(raw: unknown): SiteCamera[] {
  const root = (raw as any)?.data ?? raw;
  const list = Array.isArray((root as any)?.cameras) ? (root as any).cameras : [];
  return list
    .map((c: any): SiteCamera | null => {
      const id = c?.id != null ? String(c.id) : null;
      if (!id) return null;
      const viewers = Number(c?.activeViewers ?? c?.active_viewers);
      return {
        id,
        name: str(c?.name) ?? "Camera",
        location: str(c?.location),
        status: str(c?.status),
        activeViewers: Number.isFinite(viewers) ? viewers : undefined,
      };
    })
    .filter((c: SiteCamera | null): c is SiteCamera => c !== null);
}

export function toLogs(raw: unknown): SiteLog[] {
  const root = (raw as any)?.data ?? raw;
  // Deployed API sends `activityLogs`; the local repository sends `logs`.
  const source =
    (root as any)?.activityLogs ??
    (root as any)?.activity_logs ??
    (root as any)?.logs;
  const list = Array.isArray(source) ? source : [];
  return list
    .map((l: any): SiteLog | null => {
      const id = l?.id != null ? String(l.id) : null;
      const description = str(l?.description);
      // A log row with no text has nothing to show.
      if (!id || !description) return null;
      return {
        id,
        description,
        time: str(l?.time ?? l?.timeLabel ?? l?.time_label),
        badge: str(l?.badge),
        colorKey: str(l?.colorKey ?? l?.color_key),
      };
    })
    .filter((l: SiteLog | null): l is SiteLog => l !== null);
}

// daysOnSite sits at the root (deployed) or under stats (local). Absent = null.
export type SiteStats = {
  daysOnSite: number | null;
  activeCameras: number | null;
};

function firstNumber(...candidates: unknown[]): number | null {
  for (const c of candidates) {
    if (c === null || c === undefined || c === "") continue;
    const n = Number(c);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function toStats(raw: unknown): SiteStats {
  const root = (raw as any)?.data ?? raw;
  const stats = (root as any)?.stats ?? {};
  return {
    daysOnSite: firstNumber(
      (root as any)?.daysOnSite,
      (root as any)?.days_on_site,
      stats?.workDaysDone,
      stats?.work_days_done
    ),
    activeCameras: firstNumber(stats?.activeCameras, stats?.active_cameras),
  };
}

// From today's site log. Null = not reported, which is not the same as 0.
export function toToday(raw: unknown): { workersToday: number | null; photosToday: number | null } {
  const root = (raw as any)?.data ?? raw;
  return {
    workersToday: firstNumber((root as any)?.workersToday),
    photosToday: firstNumber((root as any)?.photosToday),
  };
}

export function isLive(c: SiteCamera): boolean {
  return (c.status ?? "").toLowerCase() === "live";
}

// What the camera watches; falls back to the generic name.
export function cameraTitle(c: SiteCamera): string {
  return c.location?.trim() || c.name;
}

// Stills stand in for feeds. Keyed by location — position would mis-assign.
const STILL_BY_LOCATION: Record<string, string> = {
  "front elevation": "/customer/cam-front-elevation.webp",
  "gf column zone": "/customer/cam-gf-column-zone.webp",
  "site overview": "/customer/cam-site-overview.webp",
  "material yard": "/customer/cam-material-yard.webp",
};

const FALLBACK_STILLS = Object.values(STILL_BY_LOCATION);

// Known location wins; others fall back by position, so frames stay distinct.
export function stillFor(camera: SiteCamera, index: number): string {
  const key = camera.location?.toLowerCase().trim();
  return (
    (key ? STILL_BY_LOCATION[key] : undefined) ??
    FALLBACK_STILLS[index % FALLBACK_STILLS.length]
  );
}
