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
