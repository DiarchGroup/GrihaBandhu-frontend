// In-memory cache & promise deduplication to avoid redundant roundtrips across components
let cachedUser: any | null = null;
let cachedUserTimestamp = 0;
let inflightMePromise: Promise<any | null> | null = null;

const CACHE_TTL_MS = 60_000; // 1 minute

export function clearCurrentUserCache() {
  cachedUser = null;
  cachedUserTimestamp = 0;
  inflightMePromise = null;
}

export async function fetchCurrentUser(
  options?: boolean | { forceRefresh?: boolean } | unknown
): Promise<any | null> {
  const forceRefresh =
    typeof options === "boolean"
      ? options
      : typeof options === "object" && options !== null && "forceRefresh" in options
        ? Boolean((options as { forceRefresh?: boolean }).forceRefresh)
        : false;

  const now = Date.now();
  if (!forceRefresh && cachedUser !== null && now - cachedUserTimestamp < CACHE_TTL_MS) {
    return cachedUser;
  }

  if (inflightMePromise) {
    return inflightMePromise;
  }

  inflightMePromise = (async () => {
    try {
      let res = await fetch("/auth/me", {
        method: "GET",
        credentials: "include",
        headers: { accept: "application/json" },
        cache: "no-store",
      });

      if (!res.ok && res.status === 404) {
        res = await fetch("/api/v1/auth/me", {
          method: "GET",
          credentials: "include",
          headers: { accept: "application/json" },
          cache: "no-store",
        });
      }

      if (!res.ok) {
        cachedUser = null;
        return null;
      }

      const data = await res.json();
      cachedUser = data;
      cachedUserTimestamp = Date.now();
      return data;
    } catch {
      return null;
    } finally {
      inflightMePromise = null;
    }
  })();

  return inflightMePromise;
}

export type PreferenceUpdateResult =
  | { success: true; skipLandingPage: boolean }
  | { success: false; status: number; error: string };

export async function updateUserPreferences(preferences: {
  skipLandingPage: boolean;
}): Promise<PreferenceUpdateResult> {
  try {
    if (typeof preferences.skipLandingPage !== "boolean") {
      return {
        success: false,
        status: 400,
        error: "skipLandingPage must be a boolean",
      };
    }

    const payload = { skipLandingPage: Boolean(preferences.skipLandingPage) };

    // Optimistically update cache immediately
    if (cachedUser) {
      cachedUser.skipLandingPage = payload.skipLandingPage;
    }

    let res = await fetch("/auth/me/preferences", {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 404) {
      res = await fetch("/api/v1/auth/me/preferences", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
    }

    if (res.status === 401) {
      cachedUser = null;
      return { success: false, status: 401, error: "Session expired" };
    }

    if (res.status === 400) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        status: 400,
        error: errData.message || errData.error || "Invalid request body",
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        status: res.status,
        error: errData.message || errData.error || "Failed to update preferences",
      };
    }

    return { success: true, skipLandingPage: payload.skipLandingPage };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      error: err?.message || "Network error. Please try again.",
    };
  }
}
