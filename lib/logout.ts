// The POST clears wos_session (the actual logout). We fire the returned WorkOS
// revocation URL in the background rather than navigating the tab there (which
// would strand the user on the backend's error callback), then go home.
export async function logout(): Promise<void> {
  const home = window.location.origin + "/";
  try {
    const res = await fetch(`/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnTo: home }),
    });

    const { url }: { url?: string | null } = res.ok ? await res.json() : {};

    if (url) {
      try {
        await fetch(url, { method: "GET", mode: "no-cors", credentials: "include" });
      } catch {
        // Ignored — the session cookie is already cleared by the POST above.
      }
    }
  } catch (e) {
    console.error("Logout error", e);
  }

  window.location.href = home;
}
