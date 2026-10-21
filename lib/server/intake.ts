import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "./auth";
import { isPlatformAdmin } from "./platform-admin";
import { backendFetch, backendWrite } from "./project-access";

export async function authorizeIntake() {
  if (!await getAuthenticatedUser()) return NextResponse.json({ error: "Session expired" }, { status: 401 });
  if (!await isPlatformAdmin()) return NextResponse.json({ error: "Platform admin access required" }, { status: 403 });
  return null;
}

export async function readIntake(path: string) {
  const denied = await authorizeIntake();
  if (denied) return denied;
  const result = await backendFetch(path);
  if (!result.ok) return NextResponse.json({ error: "Enquiry records could not be loaded" }, { status: result.status || 503 });
  return NextResponse.json(result.data);
}

export async function syncIntake(contactId: string) {
  const denied = await authorizeIntake();
  if (denied) return denied;
  const result = await backendWrite(`/api/v1/contact/${encodeURIComponent(contactId)}/crm-sync`, { method: "POST", body: {} });
  if (!result.ok) return NextResponse.json({ error: result.message ?? "CRM handoff is unconfirmed. The enquiry remains saved." }, { status: result.status || 503 });
  return NextResponse.json(result.data, { status: result.status });
}
