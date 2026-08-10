import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectRead } from "../_proxy";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  const res = await proxyProjectRead(
    projectId,
    PERMISSIONS.dashboardView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/dashboard`
  );

  // TEMP DEBUG — remove once the payload shape is confirmed.
  // Logs the upstream body plus a flattened key/type map to the dev server console.
  try {
    const body = await res.clone().json();
    console.log(
      "\n===== DASHBOARD PAYLOAD (" + projectId + ") status=" + res.status + " =====\n" +
        JSON.stringify(body, null, 2) +
        "\n===== KEY MAP =====\n" +
        describe(body).join("\n") +
        "\n===== END DASHBOARD PAYLOAD =====\n"
    );
  } catch {
    console.log("DASHBOARD PAYLOAD: non-JSON response, status=" + res.status);
  }

  return res;
}

// Flattens to "path: type = sample" lines so field names/casing are unambiguous.
function describe(value: unknown, path = "", out: string[] = []): string[] {
  if (Array.isArray(value)) {
    out.push(`${path || "(root)"}: array[${value.length}]`);
    if (value.length > 0) describe(value[0], `${path}[0]`, out);
    return out;
  }
  if (value !== null && typeof value === "object") {
    if (path) out.push(`${path}: object`);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      describe(v, path ? `${path}.${k}` : k, out);
    }
    return out;
  }
  const sample = typeof value === "string" && value.length > 60
    ? `${value.slice(0, 60)}…`
    : String(value);
  out.push(`${path}: ${value === null ? "null" : typeof value} = ${sample}`);
  return out;
}
