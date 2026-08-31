import { writeProjectResource } from "@/lib/client/project-data";

type EstimateRoomInput = {
  name: string;
  length: number;
  width: number;
};

export type EstimateFloorInput = {
  label: string;
  builtUpArea?: number;
  rooms?: EstimateRoomInput[];
};

export type PlannerEstimateInput = {
  plannerSessionId: string;
  designRevision: string;
  dimensionUnit: "ft" | "m";
  plotWidth: number;
  plotDepth: number;
  projectLocation: string;
  floorHeightM: number;
  structuralSystem: "RCC_FRAME" | "LOAD_BEARING";
  externalWallMaterial: string;
  externalWallThicknessMm: number;
  internalWallMaterial: string;
  internalWallThicknessMm: number;
  finishTier: "ECONOMY" | "STANDARD" | "PREMIUM";
  floors: EstimateFloorInput[];
};

type EstimateMutationResult = {
  id?: string;
  status?: string;
  version?: number;
};

export function generatePlannerEstimate(
  projectId: string,
  input: PlannerEstimateInput,
) {
  return writeProjectResource<EstimateMutationResult>(
    projectId,
    "estimates/from-planner",
    input,
  );
}

export function publishEstimate(projectId: string, estimateId: string) {
  return writeProjectResource<EstimateMutationResult>(
    projectId,
    `estimates/${encodeURIComponent(estimateId)}/publish`,
    {},
  );
}

export function recalculateEstimate(projectId: string, estimateId: string) {
  return writeProjectResource<EstimateMutationResult>(
    projectId,
    `estimates/${encodeURIComponent(estimateId)}/recalculate`,
    {},
  );
}

type EstimateItemOverride = {
  quantity?: number;
  unitRateInr?: number;
  wastagePercent?: number;
  marginPercent?: number;
  discountPercent?: number;
  overrideReason: string;
};

export function overrideEstimateItem(
  projectId: string,
  estimateId: string,
  lineId: string,
  input: EstimateItemOverride,
) {
  return writeProjectResource<EstimateMutationResult>(
    projectId,
    `estimates/${encodeURIComponent(estimateId)}/items/${encodeURIComponent(lineId)}`,
    input,
    { method: "PATCH" },
  );
}
