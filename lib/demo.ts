export function isProjectDetailsFilled(projectId?: string | null, project?: any): boolean {
  const pid = projectId?.trim() || "";

  if (typeof window !== "undefined") {
    try {
      if (pid) {
        if (
          localStorage.getItem(`grb_details_filled_${pid}`) === "true" ||
          sessionStorage.getItem(`grb_details_filled_${pid}`) === "true" ||
          localStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true" ||
          sessionStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true"
        ) {
          return true;
        }
      }
    } catch {
      // storage unavailable
    }
  }

  if (project) {
    const root = project.project ?? project.data ?? project;
    if (
      root.detailsFilled === true ||
      root.hasProjectDetails === true ||
      root.isUnlocked === true
    ) {
      return true;
    }
  }

  return false;
}

export function markProjectDetailsFilled(projectId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (projectId) {
      localStorage.setItem(`grb_details_filled_${projectId.trim()}`, "true");
      sessionStorage.setItem(`grb_details_filled_${projectId.trim()}`, "true");
    }
    localStorage.setItem("grihabandhu_project_details_filled", "true");
    sessionStorage.setItem("grihabandhu_project_details_filled", "true");
    sessionStorage.removeItem("isDemoProject");
    localStorage.removeItem("isDemoProject");
  } catch {
    // storage error
  }
}

export function markAdminCreatedProject(projectId?: string | null, projectName?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const pid = projectId?.trim();
    if (pid) {
      localStorage.setItem(`grihabandhu_admin_project_${pid}`, "true");
      sessionStorage.setItem(`grihabandhu_admin_project_${pid}`, "true");
      localStorage.removeItem(`grihabandhu_demo_form_project_${pid}`);
      sessionStorage.removeItem(`grihabandhu_demo_form_project_${pid}`);
      localStorage.setItem(`grb_details_filled_${pid}`, "true");
      sessionStorage.setItem(`grb_details_filled_${pid}`, "true");
    }
    const name = projectName?.trim().toLowerCase();
    if (name) {
      localStorage.setItem(`grihabandhu_admin_project_name_${name}`, "true");
      sessionStorage.setItem(`grihabandhu_admin_project_name_${name}`, "true");
    }
    sessionStorage.removeItem("isDemoProject");
    localStorage.removeItem("isDemoProject");
    sessionStorage.removeItem("grihabandhu_created_via_demo_form");
    localStorage.removeItem("grihabandhu_created_via_demo_form");
    sessionStorage.removeItem("grihabandhu_last_demo_form_project_id");
    localStorage.removeItem("grihabandhu_last_demo_form_project_id");
  } catch {
    // ignore
  }
}

export function isAdminCreatedProject(projectId?: string | null, project?: any): boolean {
  if (typeof window !== "undefined") {
    try {
      const pid = projectId?.trim();
      if (pid) {
        if (
          localStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true" ||
          sessionStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true" ||
          localStorage.getItem(`grb_details_filled_${pid}`) === "true" ||
          sessionStorage.getItem(`grb_details_filled_${pid}`) === "true"
        ) {
          return true;
        }
      }
      if (project) {
        const root = project.project ?? project.data ?? project;
        const name = String(root.projectName || root.project_name || root.name || "").trim().toLowerCase();
        if (name) {
          if (
            localStorage.getItem(`grihabandhu_admin_project_name_${name}`) === "true" ||
            sessionStorage.getItem(`grihabandhu_admin_project_name_${name}`) === "true"
          ) {
            return true;
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return false;
}

export function markCreatedViaDemoForm(projectId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const pid = projectId?.trim();
    if (pid) {
      sessionStorage.setItem(`grihabandhu_demo_form_project_${pid}`, "true");
      localStorage.setItem(`grihabandhu_demo_form_project_${pid}`, "true");
      sessionStorage.setItem("grihabandhu_last_demo_form_project_id", pid);
      localStorage.setItem("grihabandhu_last_demo_form_project_id", pid);
    }
    sessionStorage.setItem("grihabandhu_created_via_demo_form", "true");
  } catch {
    // ignore
  }
}

export function isCreatedViaDemoForm(projectId?: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    const pid = projectId?.trim();
    if (!pid) return false;

    if (
      sessionStorage.getItem(`grihabandhu_demo_form_project_${pid}`) === "true" ||
      localStorage.getItem(`grihabandhu_demo_form_project_${pid}`) === "true" ||
      sessionStorage.getItem("grihabandhu_last_demo_form_project_id") === pid ||
      localStorage.getItem("grihabandhu_last_demo_form_project_id") === pid
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function isDemoProject(projectId?: string | null, project?: any): boolean {
  const pid = projectId?.trim() || "";

  // 1. Explicit project_type / projectType category from backend API payload takes highest priority
  if (project) {
    const root = project.project ?? project.data ?? project;
    const rawCategory = (root.project_type ?? root.projectType ?? "").toString().trim().toUpperCase();
    if (rawCategory === "DEMO" || root.isDemo === true || root.is_demo === true) {
      if (isProjectDetailsFilled(pid, project) || isAdminCreatedProject(pid, project)) {
        return false;
      }
      return true;
    }
    if (rawCategory === "REGULAR") {
      return false;
    }
  }

  // 2. Projects created by admin or filled/unlocked by admin/user are NOT demo projects
  if (isAdminCreatedProject(projectId, project) || isProjectDetailsFilled(projectId, project)) {
    return false;
  }

  // 3. Seed demo project IDs or demo URL param or default demo name
  if (pid.toLowerCase() === "demo" || pid === "GRB-2026-0412") {
    return true;
  }

  // 4. Explicit URL query params
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("demo") === "true") {
        return true;
      }
    } catch {
      // storage unavailable
    }
  }

  // 5. Projects explicitly created using the demo form
  if (pid && isCreatedViaDemoForm(pid)) {
    return true;
  }

  // Default: when no specific project is selected, treat as demo project
  if (!pid) {
    return true;
  }

  return false;
}


