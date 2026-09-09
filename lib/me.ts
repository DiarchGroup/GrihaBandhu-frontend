export async function fetchCurrentUser(): Promise<any | null> {
  try {
    const res = await fetch("/api/v1/auth/me", {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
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

    const res = await fetch("/api/v1/auth/me/preferences", {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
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

