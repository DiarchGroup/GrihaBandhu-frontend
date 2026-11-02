import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";

export type FeasibilityRoom = {
  name: string;
  widthFt: number | null;
  depthFt: number | null;
  areaSqft: number | null;
  openAir: boolean;
};

export type FeasibilityFloor = {
  floor: string;
  rooms: FeasibilityRoom[];
  carpetAreaSqft: number;
  builtUpAreaSqft: number;
  openAreaSqft: number;
};

export type FeasibilityCheck = {
  level: "ok" | "warn" | "risk";
  title: string;
  detail: string;
};

export type PlannerFeasibility = {
  plot: { widthFt: number; depthFt: number; areaSqft: number; assumed: boolean };
  floors: FeasibilityFloor[];
  totals: { carpetAreaSqft: number; builtUpAreaSqft: number };
  groundCoveragePct: number;
  far: number;
  limits: { maxGroundCoveragePct: number; maxFar: number };
  timeline: { months: number; phases: { name: string; months: number }[] };
  checks: FeasibilityCheck[];
  verdict: "feasible" | "review" | "not-feasible";
  disclaimer: string;
};

type Rec = Record<string, unknown>;

function rec(value: unknown): Rec | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Rec)
    : null;
}
function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
function numOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}
function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}
function list(value: unknown): Rec[] {
  return Array.isArray(value) ? value.map(rec).filter((v): v is Rec => !!v) : [];
}

const VERDICTS = new Set(["feasible", "review", "not-feasible"]);
const LEVELS = new Set(["ok", "warn", "risk"]);

// Never throws on a malformed body: a field that is missing reads as zero or
// empty, and a body with no plot at all is treated as no report.
export function toFeasibility(raw: unknown): PlannerFeasibility | null {
  const outer = rec(raw);
  const body = rec(outer?.data) ?? outer;
  const plot = rec(body?.plot);
  if (!body || !plot || num(plot.widthFt) <= 0 || num(plot.depthFt) <= 0) {
    return null;
  }
  const limits = rec(body.limits);
  const timeline = rec(body.timeline);
  const totals = rec(body.totals);
  const verdict = str(body.verdict);

  return {
    plot: {
      widthFt: num(plot.widthFt),
      depthFt: num(plot.depthFt),
      areaSqft: num(plot.areaSqft) || num(plot.widthFt) * num(plot.depthFt),
      assumed: plot.assumed === true,
    },
    floors: list(body.floors).map((f) => ({
      floor: str(f.floor),
      rooms: list(f.rooms).map((r) => ({
        name: str(r.name),
        widthFt: numOrNull(r.widthFt),
        depthFt: numOrNull(r.depthFt),
        areaSqft: numOrNull(r.areaSqft),
        openAir: r.openAir === true,
      })),
      carpetAreaSqft: num(f.carpetAreaSqft),
      builtUpAreaSqft: num(f.builtUpAreaSqft),
      openAreaSqft: num(f.openAreaSqft),
    })),
    totals: {
      carpetAreaSqft: num(totals?.carpetAreaSqft),
      builtUpAreaSqft: num(totals?.builtUpAreaSqft),
    },
    groundCoveragePct: num(body.groundCoveragePct),
    far: num(body.far),
    limits: {
      maxGroundCoveragePct: num(limits?.maxGroundCoveragePct),
      maxFar: num(limits?.maxFar),
    },
    timeline: {
      months: num(timeline?.months),
      phases: list(timeline?.phases).map((p) => ({
        name: str(p.name),
        months: num(p.months),
      })),
    },
    checks: list(body.checks)
      .filter((c) => LEVELS.has(str(c.level)))
      .map((c) => ({
        level: str(c.level) as FeasibilityCheck["level"],
        title: str(c.title),
        detail: str(c.detail),
      })),
    verdict: VERDICTS.has(verdict)
      ? (verdict as PlannerFeasibility["verdict"])
      : "review",
    disclaimer: str(body.disclaimer),
  };
}

export async function fetchPlannerFeasibility(
  projectId: string,
  sessionId: string,
): Promise<PlannerFeasibility | null> {
  const payload = await fetchProjectResource<unknown>(
    projectId,
    `ai-planner/sessions/${encodeURIComponent(sessionId)}/feasibility`,
  );
  if (isForbidden(payload)) return null;
  return toFeasibility(payload);
}
