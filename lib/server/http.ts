import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

// Prisma error codes that mean "the database itself is unreachable/misconfigured"
// rather than "the request was bad". These should surface as 503, not 400.
const DB_UNAVAILABLE_CODES = new Set([
  "P1000",
  "P1001",
  "P1002",
  "P1003",
  "P1008",
  "P1017",
  "P2021",
  "P2022",
  "ECONNREFUSED",
  "ETIMEDOUT",
]);

export function isDatabaseUnavailableError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (typeof code === "string" && DB_UNAVAILABLE_CODES.has(code)) return true;

  const message = error instanceof Error ? error.message : String(error);
  return /connect|connection|database|postgres|timeout|timed out/i.test(message);
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Validation failed", issues: error.issues }, { status: 400 });
  }

  // Prisma connection failures (DB down, wrong credentials, timeout) — a 400 here is
  // misleading; the request was fine, the database was not reachable.
  const code = (error as { code?: string })?.code;
  if (isDatabaseUnavailableError(error)) {
    return NextResponse.json(
      { error: "Database unavailable. Is Postgres running? Try `npm run db:up`.", code },
      { status: 503 },
    );
  }

  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status = message.includes("not found") ? 404 : 400;
  return NextResponse.json({ error: message }, { status });
}
