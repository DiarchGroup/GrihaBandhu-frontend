import { NextResponse } from "next/server";
import { backendWrite } from "@/lib/server/project-access";

type Params = { params: Promise<{ projectId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { projectId } = await params;
  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }

  const backendPath = `/api/v1/projects/${encodeURIComponent(projectId)}/convert-to-regular`;
  const result = await backendWrite(backendPath, { method: "POST", body: {} });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message || "Failed to convert project to regular project" },
      { status: result.status || 500 }
    );
  }

  const response = NextResponse.json(
    result.data ?? { success: true, message: "Project converted to regular project" },
    { status: result.status || 201 }
  );

  response.cookies.set(`grb_admin_project_${projectId}`, "true", { path: "/", maxAge: 2592000, sameSite: "lax" });
  response.cookies.set(`grb_details_filled_${projectId}`, "true", { path: "/", maxAge: 2592000, sameSite: "lax" });

  return response;
}
