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

export type PlannerMaterialSelection = {
  assemblyCode: string;
  materialId: string;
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
  materialSelections?: PlannerMaterialSelection[];
};

export type PlannerEstimateMaterialOption = {
  id: string;
  name: string;
  category: string;
  unit: string;
  rateInr: number;
};

export type PlannerEstimateRequirement = {
  assemblyCode: string;
  label: string;
  category: string;
  unit: string;
  rawQuantity: number;
  effectiveQuantity: number;
  wastagePercent: number;
  confidenceClass: "DIRECT" | "PARAMETRIC" | "PROVISIONAL";
  requiresMaterialSelection: boolean;
  materialOptions: PlannerEstimateMaterialOption[];
};

export type PlannerEstimatePreview = {
  requirements: PlannerEstimateRequirement[];
};

type EstimateMutationResult = {
  id?: string;
  status?: string;
  version?: number;
};

export function previewPlannerEstimate(
  projectId: string,
  input: PlannerEstimateInput,
) {
  return writeProjectResource<PlannerEstimatePreview>(
    projectId,
    "estimates/from-planner/preview",
    input,
  );
}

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
