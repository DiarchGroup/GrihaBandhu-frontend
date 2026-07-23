"use client";

import { Suspense, useCallback, useMemo, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { orgLabel as resolveOrgLabel, type Organization } from "@/lib/projects";

type Scope = {
  selectedOrg: Organization | null;
  setSelectedOrg: (org: Organization | null) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
};

export function useScope(): Scope {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const orgId = searchParams.get("org");
  const orgLabelParam = searchParams.get("orgLabel");
  const projectId = searchParams.get("project");

  // Prefer the label passed via the URL, else the registered org name
  // (resolveOrgLabel), never the raw id.
  const selectedOrg: Organization | null = orgId
    ? { id: orgId, label: orgLabelParam ?? resolveOrgLabel(orgId) }
    : null;
  const selectedProjectId = projectId;

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "") next.delete(key);
        else next.set(key, val);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  const setSelectedOrg = useCallback(
    (org: Organization | null) => {
      // Changing the org clears any project selection (projects are org-specific).
      setParams({
        org: org?.id ?? null,
        orgLabel: org?.label ?? null,
        project: null,
      });
    },
    [setParams]
  );

  const setSelectedProjectId = useCallback(
    (id: string | null) => setParams({ project: id }),
    [setParams]
  );

  return useMemo(
    () => ({ selectedOrg, setSelectedOrg, selectedProjectId, setSelectedProjectId }),
    [selectedOrg, setSelectedOrg, selectedProjectId, setSelectedProjectId]
  );
}

// Consumers call useSearchParams(), which needs a Suspense boundary to render safely.
export function ScopeProvider({ children }: { children: ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
