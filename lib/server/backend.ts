import { cookies } from "next/headers";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

const BACKEND_TIMEOUT_MS = 8_000;

export async function backendGet<T = unknown>(path: string): Promise<T> {
  const cookieHeader = (await cookies()).toString();

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "GET",
      headers: {
        cookie: cookieHeader,
        accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  } catch (err: any) {
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      throw new Error(`Backend request timed out after ${BACKEND_TIMEOUT_MS}ms`);
    }
    throw err;
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message =
      (body && (body.message || body.error)) ||
      `Backend request failed (${res.status})`;
    throw new Error(message);
  }

  return res.json();
}
