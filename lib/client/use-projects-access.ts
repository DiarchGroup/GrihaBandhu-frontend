"use client";

import { useEffect, useState } from "react";
import { toProjectAccess, type ProjectAccess } from "@/lib/permissions";
import { fetchWithSessionRetry } from "@/lib/projects";

// GET /projects/:id/me for each listed project, keyed by project id.
export type ProjectAccessMap = Record<string, ProjectAccess>;

// One GET /projects/:id/me per project, in parallel. A project whose call fails
// is absent from the map, so callers gate it closed rather than guessing.
export async function fetchProjectsAccess(
  projectIds: string[]
): Promise<ProjectAccessMap> {
  const entries = await Promise.all(
    projectIds.map(async (id): Promise<[string, ProjectAccess] | null> => {
      try {
        const res = await fetchWithSessionRetry(
          `/api/projects/${encodeURIComponent(id)}/me`,
          { credentials: "include", headers: { accept: "application/json" }, cache: "no-store" }
        );
        if (!res.ok) return null;
        return [id, toProjectAccess(await res.json())];
      } catch {
        return null;
      }
    })
  );
  return Object.fromEntries(entries.filter((e) => e !== null));
}

// The PM lists come from /projects/mine, which says which projects the caller
// is on but not what they may DO on each — that is per-project and only /me
// answers it. One call per row, in parallel; a row whose call fails is simply
// absent from the map and gates closed.
export function useProjectsAccess(projectIds: string[]): {
  accessById: ProjectAccessMap;
  loading: boolean;
} {
  const [accessById, setAccessById] = useState<ProjectAccessMap>({});
  const [loading, setLoading] = useState(projectIds.length > 0);

  // Ids are re-derived every render; join so the effect keys on contents.
  const key = projectIds.join(",");

  useEffect(() => {
    const ids = key ? key.split(",") : [];
    if (ids.length === 0) {
      setAccessById({});
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    void fetchProjectsAccess(ids).then((map) => {
      if (!active) return;
      setAccessById(map);
      setLoading(false);
    });

    return () => { active = false; };
  }, [key]);

  return { accessById, loading };
}
