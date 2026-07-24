export function login(returnTo: string = "/dashboard"): void {
  const url = new URL("/api/v1/auth/login", window.location.origin);
  url.searchParams.set("returnTo", returnTo);
  window.location.href = url.toString();
}
