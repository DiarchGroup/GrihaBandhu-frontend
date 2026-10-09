import { toCamelCase } from "@/lib/utils";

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
    const pid = projectId?.trim();
    if (pid) {
      localStorage.setItem(`grb_details_filled_${pid}`, "true");
      sessionStorage.setItem(`grb_details_filled_${pid}`, "true");
      if (typeof document !== "undefined") {
        document.cookie = `grb_details_filled_${pid}=true; path=/; max-age=2592000; SameSite=Lax`;
      }
    }
    localStorage.setItem("grihabandhu_project_details_filled", "true");
    sessionStorage.setItem("grihabandhu_project_details_filled", "true");
    sessionStorage.removeItem("isDemoProject");
    localStorage.removeItem("isDemoProject");
  } catch {
    // storage error
  }
}

export function markAdminCreatedProject(
  projectId?: string | null,
  projectName?: string | null,
  customerName?: string | null,
  location?: string | null,
  totalBudgetInr?: number | null,
  clientEmail?: string | null
): void {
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
      localStorage.setItem("grihabandhu_active_project_id", pid);
      sessionStorage.setItem("grihabandhu_active_project_id", pid);
      localStorage.setItem("grb_last_admin_project", pid);
      const email = clientEmail?.trim() || undefined;
      const projectData = {
        id: pid,
        projectId: pid,
        name: toCamelCase(projectName?.trim() || ""),
        projectName: toCamelCase(projectName?.trim() || ""),
        customerName: toCamelCase(customerName?.trim() || ""),
        clientEmail: email,
        location: toCamelCase(location?.trim() || ""),
        totalBudgetInr: typeof totalBudgetInr === "number" && totalBudgetInr > 0 ? totalBudgetInr : null,
        isDemo: false,
      };
      try {
        localStorage.setItem(`grb_admin_project_data_${pid}`, JSON.stringify(projectData));
        sessionStorage.setItem(`grb_admin_project_data_${pid}`, JSON.stringify(projectData));
        localStorage.setItem("grb_last_admin_project_data", JSON.stringify(projectData));
        sessionStorage.setItem("grb_last_admin_project_data", JSON.stringify(projectData));
        if (email) {
          localStorage.setItem(`grb_admin_project_email_${pid}`, email);
          sessionStorage.setItem(`grb_admin_project_email_${pid}`, email);
        }
      } catch {}

      if (typeof document !== "undefined") {
        document.cookie = `grb_admin_project_${pid}=true; path=/; max-age=2592000; SameSite=Lax`;
        document.cookie = `grb_details_filled_${pid}=true; path=/; max-age=2592000; SameSite=Lax`;
        document.cookie = `grb_last_admin_project=${encodeURIComponent(pid)}; path=/; max-age=2592000; SameSite=Lax`;
        document.cookie = `grihabandhu_active_project_id=${encodeURIComponent(pid)}; path=/; max-age=2592000; SameSite=Lax`;
        if (projectName) {
          document.cookie = `grb_admin_project_name_${encodeURIComponent(pid)}=${encodeURIComponent(projectName)}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `grb_last_admin_project_name=${encodeURIComponent(projectName)}; path=/; max-age=2592000; SameSite=Lax`;
        }
        if (customerName) {
          document.cookie = `grb_admin_project_customer_${encodeURIComponent(pid)}=${encodeURIComponent(customerName)}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `grb_last_admin_project_customer=${encodeURIComponent(customerName)}; path=/; max-age=2592000; SameSite=Lax`;
        }
        if (email) {
          document.cookie = `grb_admin_project_email_${encodeURIComponent(pid)}=${encodeURIComponent(email)}; path=/; max-age=2592000; SameSite=Lax`;
        }
        if (location) {
          document.cookie = `grb_admin_project_location_${encodeURIComponent(pid)}=${encodeURIComponent(location)}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `grb_last_admin_project_location=${encodeURIComponent(location)}; path=/; max-age=2592000; SameSite=Lax`;
        }
        if (totalBudgetInr) {
          document.cookie = `grb_admin_project_budget_${encodeURIComponent(pid)}=${totalBudgetInr}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `grb_last_admin_project_budget=${totalBudgetInr}; path=/; max-age=2592000; SameSite=Lax`;
        }
      }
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

export function markProjectDeleted(projectId?: string | null): void {
  const pid = projectId?.trim();
  if (!pid) return;
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(`grihabandhu_admin_project_${pid}`);
      sessionStorage.removeItem(`grihabandhu_admin_project_${pid}`);
      localStorage.removeItem(`grb_details_filled_${pid}`);
      sessionStorage.removeItem(`grb_details_filled_${pid}`);
      localStorage.removeItem(`grb_admin_project_data_${pid}`);
      sessionStorage.removeItem(`grb_admin_project_data_${pid}`);

      const lastAdmin = localStorage.getItem("grb_last_admin_project") || sessionStorage.getItem("grb_last_admin_project");
      if (lastAdmin === pid) {
        localStorage.removeItem("grb_last_admin_project");
        sessionStorage.removeItem("grb_last_admin_project");
        localStorage.removeItem("grb_last_admin_project_data");
        sessionStorage.removeItem("grb_last_admin_project_data");
        localStorage.removeItem("grb_last_admin_project_name");
        sessionStorage.removeItem("grb_last_admin_project_name");
        localStorage.removeItem("grb_last_admin_project_customer");
        sessionStorage.removeItem("grb_last_admin_project_customer");
        localStorage.removeItem("grb_last_admin_project_location");
        sessionStorage.removeItem("grb_last_admin_project_location");
        localStorage.removeItem("grb_last_admin_project_budget");
        sessionStorage.removeItem("grb_last_admin_project_budget");
      }
      if (localStorage.getItem("grihabandhu_active_project_id") === pid) {
        localStorage.removeItem("grihabandhu_active_project_id");
      }
      if (sessionStorage.getItem("grihabandhu_active_project_id") === pid) {
        sessionStorage.removeItem("grihabandhu_active_project_id");
      }

      localStorage.setItem(`grb_deleted_project_${pid}`, "true");
      sessionStorage.setItem(`grb_deleted_project_${pid}`, "true");

      if (typeof document !== "undefined") {
        document.cookie = `grb_admin_project_${pid}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_details_filled_${pid}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_admin_project_name_${encodeURIComponent(pid)}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_admin_project_customer_${encodeURIComponent(pid)}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_admin_project_location_${encodeURIComponent(pid)}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_admin_project_budget_${encodeURIComponent(pid)}=; path=/; max-age=0; SameSite=Lax`;
        document.cookie = `grb_deleted_project_${encodeURIComponent(pid)}=true; path=/; max-age=86400; SameSite=Lax`;
        document.cookie = `grb_deleted_project_${pid}=true; path=/; max-age=86400; SameSite=Lax`;
        if (lastAdmin === pid || document.cookie.includes(`grb_last_admin_project=${encodeURIComponent(pid)}`)) {
          document.cookie = "grb_last_admin_project=; path=/; max-age=0; SameSite=Lax";
          document.cookie = "grb_last_admin_project_name=; path=/; max-age=0; SameSite=Lax";
          document.cookie = "grb_last_admin_project_customer=; path=/; max-age=0; SameSite=Lax";
          document.cookie = "grb_last_admin_project_location=; path=/; max-age=0; SameSite=Lax";
          document.cookie = "grb_last_admin_project_budget=; path=/; max-age=0; SameSite=Lax";
        }
        if (document.cookie.includes(`grihabandhu_active_project_id=${encodeURIComponent(pid)}`)) {
          document.cookie = "grihabandhu_active_project_id=; path=/; max-age=0; SameSite=Lax";
        }
      }

      try {
        const bc = new BroadcastChannel("grihabandhu_project_events");
        bc.postMessage({ type: "PROJECT_DELETED", projectId: pid });
        bc.close();
      } catch {}

      try {
        window.dispatchEvent(new CustomEvent("grb_project_deleted", { detail: { projectId: pid } }));
      } catch {}
    } catch {}
  }
}

export function isProjectDeleted(projectId?: string | null): boolean {
  const pid = projectId?.trim();
  if (!pid) return false;
  if (typeof window !== "undefined") {
    try {
      if (
        localStorage.getItem(`grb_deleted_project_${pid}`) === "true" ||
        sessionStorage.getItem(`grb_deleted_project_${pid}`) === "true"
      ) {
        return true;
      }
      if (typeof document !== "undefined" && document.cookie) {
        if (document.cookie.includes(`grb_deleted_project_${encodeURIComponent(pid)}=true`)) {
          return true;
        }
      }
    } catch {}
  }
  return false;
}

export function isAdminCreatedProject(projectId?: string | null, project?: any): boolean {
  const pid = projectId?.trim();
  if (isProjectDeleted(pid)) return false;

  if (typeof window !== "undefined") {
    try {
      if (pid) {
        if (
          localStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true" ||
          sessionStorage.getItem(`grihabandhu_admin_project_${pid}`) === "true" ||
          localStorage.getItem(`grb_details_filled_${pid}`) === "true" ||
          sessionStorage.getItem(`grb_details_filled_${pid}`) === "true" ||
          Boolean(localStorage.getItem(`grb_admin_project_data_${pid}`)) ||
          Boolean(sessionStorage.getItem(`grb_admin_project_data_${pid}`))
        ) {
          return true;
        }
        if (typeof document !== "undefined" && document.cookie) {
          if (
            document.cookie.includes(`grb_admin_project_${pid}=true`) ||
            document.cookie.includes(`grb_details_filled_${pid}=true`)
          ) {
            return true;
          }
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
    const rawCategory = (root.project_type ?? root.projectType ?? root.category ?? root.type ?? "").toString().trim().toUpperCase();
    if (rawCategory === "DEMO" || root.isDemo === true || root.is_demo === true) {
      if (isProjectDetailsFilled(pid, project) || isAdminCreatedProject(pid, project)) {
        return false;
      }
      return true;
    }
    if (rawCategory === "REGULAR" || root.isDemo === false || root.is_demo === false) {
      if (pid && typeof window !== "undefined") {
        try {
          sessionStorage.removeItem(`grihabandhu_demo_form_project_${pid}`);
          localStorage.removeItem(`grihabandhu_demo_form_project_${pid}`);
          sessionStorage.removeItem("isDemoProject");
          localStorage.removeItem("isDemoProject");
          if (sessionStorage.getItem("grihabandhu_last_demo_form_project_id") === pid) {
            sessionStorage.removeItem("grihabandhu_last_demo_form_project_id");
          }
          if (localStorage.getItem("grihabandhu_last_demo_form_project_id") === pid) {
            localStorage.removeItem("grihabandhu_last_demo_form_project_id");
          }
        } catch {}
      }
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
