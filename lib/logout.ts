import { userActionTracker } from "@/lib/client/user-action";

// The POST clears wos_session (the actual logout). We fire the returned WorkOS
// revocation URL in the background rather than navigating the tab there (which
// would strand the user on the backend's error callback), then go home.
export async function logout(): Promise<void> {
  const landingPage =
    typeof window !== "undefined"
      ? window.location.origin + "/?from=logout"
      : "/?from=logout";
  // Capture/end the existing session before local listeners clear it, then
  // disable optional scripts before waiting for any network response.
  const ending = userActionTracker.endSession("logout");
  userActionTracker.setTrackingEnabled(false);
  // Stop optional scripts and invalidate in-flight starts immediately, even if
  // the server logout/revocation request is slow or unavailable.
  if (typeof window !== "undefined")
    window.dispatchEvent(
      new CustomEvent("account-preferences-changed", {
        detail: { analyticsEnabled: false, inAppNotifications: false },
      }),
    );
  try {
    await ending.catch(() => {});

    // Clear client-accessible cookies and project state immediately
    if (typeof document !== "undefined") {
      document.cookie =
        "wos_session=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie =
        "grihabandhu_active_project_id=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie =
        "grb_last_admin_project=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie = "from_logo=1; path=/; max-age=60; SameSite=Lax";
      document.cookie = "from_logout=1; path=/; max-age=60; SameSite=Lax";
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("grihabandhu_active_project_id");
        sessionStorage.removeItem("grihabandhu_active_project_id");
        localStorage.removeItem("grb_last_admin_project");
        sessionStorage.removeItem("grb_last_admin_project");
      } catch {}
    }

    const res = await fetch(`/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnTo: landingPage }),
    });

    const { url }: { url?: string | null } = res.ok
      ? await res.json().catch(() => ({}))
      : {};

    if (url) {
      try {
        await fetch(url, {
          method: "GET",
          mode: "no-cors",
          credentials: "include",
        });
      } catch {
        // Ignored — the session cookie is already cleared.
      }
    }
  } catch {
    console.warn("Logout could not be confirmed; returning to sign-in.");
  }

  if (typeof window !== "undefined") {
    window.location.replace("/?from=logout");
  }
}
