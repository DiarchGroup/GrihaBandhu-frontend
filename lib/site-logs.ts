// Readers and the writer for /projects/:projectId/site-logs.
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { fetchWithSessionRetry } from "@/lib/projects";

export type SiteLogEntry = {
  id: string;
  logDate: string;
  summary: string;
  labourCount: number | null;
  weather: string | null;
  photoKeys: string[];
  createdAt: string;
};

// Keys are interpolated into a URL, so anything that isn't a bare file name is
// dropped rather than trusted.
const PHOTO_KEY = /^[\w-]+\.(jpg|png|webp)$/;

// Untrusted input: coerce to the shape above and drop rows with nothing to show.
export function toSiteLogs(raw: unknown): SiteLogEntry[] {
  const root = (raw as any)?.data ?? raw;
  const list = Array.isArray(root?.logs) ? root.logs : [];
  return list
    .map((l: any): SiteLogEntry | null => {
      const summary = typeof l?.summary === "string" ? l.summary.trim() : "";
      if (l?.id == null || !summary) return null;
      const labour = Number(l.labourCount);
      return {
        id: String(l.id),
        logDate: String(l.logDate ?? ""),
        summary,
        labourCount: l.labourCount != null && Number.isFinite(labour) ? labour : null,
        weather: typeof l.weather === "string" && l.weather.trim() ? l.weather.trim() : null,
        photoKeys: Array.isArray(l.photoKeys)
          ? l.photoKeys.filter((k: unknown): k is string => typeof k === "string" && PHOTO_KEY.test(k))
          : [],
        createdAt: String(l.createdAt ?? ""),
      };
    })
    .filter((l: SiteLogEntry | null): l is SiteLogEntry => l !== null);
}

export function sitePhotoUrl(projectId: string, key: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/site-logs/photos/${encodeURIComponent(key)}`;
}

// ponytail: newest 50 only. The endpoint paginates (limit/offset); add a
// "load more" when a project outgrows one page.
export async function fetchSiteLogs(projectId: string): Promise<SiteLogEntry[]> {
  const payload = await fetchProjectResource<unknown>(projectId, "site-logs?limit=50");
  return isForbidden(payload) ? [] : toSiteLogs(payload);
}

// Phone cameras produce 3–8 MB frames; sites have poor signal and the proxy
// caps request bodies at 10 MB. 1600px JPEG is plenty for a progress photo.
// Falls back to the original when the browser can't decode it — the backend
// then accepts or rejects it on its own rules.
async function downscale(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.8)
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

export type NewSiteLog = {
  summary: string;
  labourCount?: number;
  weather?: string;
  photos: File[];
};

export async function postSiteLog(projectId: string, input: NewSiteLog): Promise<void> {
  const form = new FormData();
  form.set("summary", input.summary);
  if (input.labourCount !== undefined) form.set("labourCount", String(input.labourCount));
  if (input.weather) form.set("weather", input.weather);
  for (const photo of input.photos) {
    form.append("photos", await downscale(photo), "photo.jpg");
  }

  // No content-type header: the browser must set the multipart boundary.
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/site-logs`,
    { method: "POST", credentials: "include", body: form }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message[0] : body?.message;
    throw new Error(
      typeof message === "string" && message ? message : "Couldn't post the site log. Please try again."
    );
  }
}
