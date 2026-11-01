"use client";

/**
 * User Action & Behavioral Analytics Tracking Client
 *
 * Dedicated to product usage tracking (sessions, page visits, module & feature adoption).
 * Strictly separated from operational business audit logs.
 */

const SESSION_STORAGE_KEY = "grihabandhu_user_session_id";
const DEDUPE_WINDOW_MS = 1500; // Suppress duplicate identical events within 1.5s window

export interface SessionStartPayload {
  sessionId?: string;
  projectId?: string;
  organizationId?: string;
  pagePath?: string;
  moduleName?: string;
  eventType?: string;
  eventName?: string;
  featureName?: string;
  actionName?: string;
  userAgent?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

export interface ActivityPayload {
  sessionId?: string;
  projectId?: string;
  organizationId?: string;
  eventType: string;
  pagePath?: string;
  moduleName?: string;
  featureName?: string;
  actionName?: string;
  resourceType?: string;
  resourceId?: string;
  eventCategory?: string;
  metadata?: Record<string, unknown>;
}

export interface SessionEndPayload {
  sessionId?: string;
  reason?: "logout" | "window_close" | "inactivity" | string;
}

/**
 * Maps a URL pathname to a canonical module name and category.
 */
export function resolveModuleAndCategory(pathname: string): {
  moduleName: string;
  eventCategory: string;
} {
  const p = pathname.toLowerCase();

  if (
    p.startsWith("/orgadmin-projects") ||
    p.startsWith("/pm-projects") ||
    p.startsWith("/engg-projects") ||
    p.startsWith("/design-projects")
  ) {
    return { moduleName: "projects", eventCategory: "navigation" };
  }
  if (
    p.startsWith("/orgadmin-payments") ||
    p.startsWith("/finance-payments") ||
    p.startsWith("/payments")
  ) {
    return { moduleName: "payments", eventCategory: "navigation" };
  }
  if (p.startsWith("/orgadmin-documents") || p.startsWith("/designs")) {
    return { moduleName: "documents", eventCategory: "navigation" };
  }
  if (p.startsWith("/orgadmin-materials") || p.startsWith("/materials")) {
    return { moduleName: "materials", eventCategory: "navigation" };
  }
  if (
    p.startsWith("/orgadmin-team") ||
    p.startsWith("/team") ||
    p.startsWith("/contractors")
  ) {
    return { moduleName: "team", eventCategory: "navigation" };
  }
  if (p.startsWith("/orgadmin-settings") || p.startsWith("/settings")) {
    return { moduleName: "settings", eventCategory: "navigation" };
  }
  if (p.startsWith("/sitesv-sites")) {
    return { moduleName: "sites", eventCategory: "navigation" };
  }
  if (p.startsWith("/ai-planner")) {
    return { moduleName: "ai-planner", eventCategory: "ai_tool" };
  }
  if (p.startsWith("/boq")) {
    return { moduleName: "boq", eventCategory: "estimator" };
  }
  if (p.startsWith("/live-monitor")) {
    return { moduleName: "live-monitor", eventCategory: "camera" };
  }
  if (p.includes("dashboard") || p === "/" || p.includes("overview")) {
    return { moduleName: "dashboard", eventCategory: "navigation" };
  }

  // Fallback module from root segment
  const firstSegment = p.split("/").filter(Boolean)[0] || "portal";
  return { moduleName: firstSegment, eventCategory: "navigation" };
}

class UserActionTracker {
  private activeSessionId: string | null = null;
  private isStartingPromise: Promise<string | null> | null = null;
  private recentEvents = new Map<string, number>();
  private lifecycleVersion = 0;
  private startController: AbortController | null = null;
  private trackingDisabled = false;
  private accountSubject: string | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        this.activeSessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);
      } catch {
        this.activeSessionId = null;
      }
    }
  }

  /**
   * Retrieves the current session ID, synced with sessionStorage.
   */
  public getSessionId(): string | null {
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
        this.activeSessionId = stored || null;
        return this.activeSessionId;
      } catch {}
    }
    return this.activeSessionId;
  }

  /**
   * Clears in-memory caches and session for testing or teardown.
   */
  public reset(): void {
    this.lifecycleVersion += 1;
    this.startController?.abort();
    this.startController = null;
    this.trackingDisabled = false;
    this.activeSessionId = null;
    this.isStartingPromise = null;
    this.recentEvents.clear();
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {}
    }
  }

  public setAccountSubject(subject: string | null): void {
    if (subject === this.accountSubject) return;
    this.reset();
    this.accountSubject = subject;
    // The next identity must confirm its own persisted preference before any
    // optional activity can reuse or create a session.
    this.trackingDisabled = true;
  }

  public setTrackingEnabled(enabled: boolean): void {
    if (enabled && !this.trackingDisabled) return;
    this.reset();
    this.trackingDisabled = !enabled;
  }

  /**
   * Generates a random client-side session identifier if none is provided.
   */
  private generateClientSessionId(): string {
    const random = Math.random().toString(36).substring(2, 10);
    return `sess_${Date.now()}_${random}`;
  }

  /**
   * Checks if an event is a duplicate within the debounce window.
   */
  private isDuplicate(eventSignature: string): boolean {
    const now = Date.now();
    const lastTimestamp = this.recentEvents.get(eventSignature);

    // Prune stale cache entries periodically
    if (this.recentEvents.size > 100) {
      for (const [key, ts] of this.recentEvents.entries()) {
        if (now - ts > DEDUPE_WINDOW_MS * 2) {
          this.recentEvents.delete(key);
        }
      }
    }

    if (lastTimestamp && now - lastTimestamp < DEDUPE_WINDOW_MS) {
      return true;
    }

    this.recentEvents.set(eventSignature, now);
    return false;
  }

  /**
   * Starts a new user session or retrieves the active one.
   * Guaranteed to be idempotent via in-flight lock and sessionStorage cache.
   */
  public async startSession(
    payload?: Partial<SessionStartPayload>,
  ): Promise<string | null> {
    if (typeof window === "undefined" || this.trackingDisabled) return null;

    // Check if session already active in current browser session
    const existing = this.getSessionId();
    if (existing) {
      return existing;
    }

    // In-flight singleton lock prevents concurrent start calls
    if (this.isStartingPromise) {
      return this.isStartingPromise;
    }

    const version = this.lifecycleVersion;
    const controller = new AbortController();
    this.startController = controller;
    this.isStartingPromise = (async () => {
      try {
        const path = payload?.pagePath || window.location.pathname;
        const { moduleName } = resolveModuleAndCategory(path);
        const clientSessionId = this.generateClientSessionId();

        const body: SessionStartPayload = {
          sessionId: clientSessionId,
          pagePath: path,
          moduleName: payload?.moduleName || moduleName,
          eventType: payload?.eventType || "session_start",
          eventName: payload?.eventName || "session_start",
          userAgent:
            typeof navigator !== "undefined" ? navigator.userAgent : undefined,
          metadata: {
            source: "portal_load",
            ...payload?.metadata,
          },
          ...payload,
        };

        const res = await fetch("/api/v1/user-action/sessions/start", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (
          version !== this.lifecycleVersion ||
          controller.signal.aborted ||
          !res.ok
        )
          return null;
        const data: unknown = await res.json().catch(() => null);
        if (version !== this.lifecycleVersion || controller.signal.aborted)
          return null;
        if (!data || typeof data !== "object") return null;
        const record = data as Record<string, unknown>;
        if (record.tracking === false) {
          this.setTrackingEnabled(false);
          return null;
        }
        const nested =
          record.data && typeof record.data === "object"
            ? (record.data as Record<string, unknown>)
            : null;
        const assignedSessionId =
          typeof record.sessionId === "string"
            ? record.sessionId
            : typeof nested?.sessionId === "string"
              ? nested.sessionId
              : null;
        if (
          !assignedSessionId ||
          version !== this.lifecycleVersion ||
          controller.signal.aborted
        )
          return null;

        this.activeSessionId = assignedSessionId;
        try {
          sessionStorage.setItem(SESSION_STORAGE_KEY, assignedSessionId);
        } catch {}

        return assignedSessionId;
      } catch {
        // Optional tracking failures are non-blocking and do not log response data.
        return null;
      } finally {
        if (version === this.lifecycleVersion) {
          this.isStartingPromise = null;
          this.startController = null;
        }
      }
    })();

    return this.isStartingPromise;
  }

  /**
   * Records user activity (e.g. page_view, tab_switch, button_click).
   */
  public async recordActivity(activity: ActivityPayload): Promise<void> {
    if (typeof window === "undefined" || this.trackingDisabled) return;
    const version = this.lifecycleVersion;

    const path = activity.pagePath || window.location.pathname;
    const { moduleName, eventCategory } = resolveModuleAndCategory(path);

    // Deduplication signature
    const signature = `${activity.eventType}:${path}:${activity.featureName || ""}:${activity.actionName || ""}`;
    if (this.isDuplicate(signature)) {
      return;
    }

    // Ensure session is started
    let sid = this.getSessionId();
    if (!sid) {
      sid = await this.startSession({
        pagePath: path,
        moduleName: activity.moduleName || moduleName,
        projectId: activity.projectId,
        organizationId: activity.organizationId,
      });
    }

    if (!sid || version !== this.lifecycleVersion || this.trackingDisabled)
      return;

    const payload: ActivityPayload = {
      sessionId: sid,
      eventType: activity.eventType,
      pagePath: path,
      moduleName: activity.moduleName || moduleName,
      featureName: activity.featureName,
      actionName: activity.actionName,
      projectId: activity.projectId,
      organizationId: activity.organizationId,
      resourceType: activity.resourceType,
      resourceId: activity.resourceId,
      eventCategory: activity.eventCategory || eventCategory,
      metadata: activity.metadata,
    };

    try {
      const response = await fetch("/api/v1/user-action/sessions/activity", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (version !== this.lifecycleVersion) return;
      if (response.status === 404 || response.status === 409) this.reset();
      else if (response.ok) {
        const data: unknown = await response.json().catch(() => null);
        if (version !== this.lifecycleVersion) return;
        if (
          data &&
          typeof data === "object" &&
          (data as Record<string, unknown>).tracking === false
        )
          this.setTrackingEnabled(false);
      }
    } catch {
      // Non-blocking telemetry
    }
  }

  /**
   * Records high-level feature interaction (e.g. clicks, exports, modals).
   */
  public recordFeatureAction(
    featureName: string,
    actionName: string,
    metadata?: Record<string, unknown>,
    projectId?: string,
  ): void {
    void this.recordActivity({
      eventType: "feature_action",
      featureName,
      actionName,
      metadata,
      projectId,
    });
  }

  /**
   * Closes the active session cleanly.
   */
  public async endSession(
    reason: SessionEndPayload["reason"] = "logout",
  ): Promise<void> {
    if (typeof window === "undefined") return;

    const sid = this.getSessionId();
    this.reset();
    if (!sid) return;
    const payload: SessionEndPayload = { sessionId: sid, reason };

    const bodyStr = JSON.stringify(payload);

    // If unmounted or closing window, attempt sendBeacon
    if (
      reason === "window_close" &&
      typeof navigator !== "undefined" &&
      navigator.sendBeacon
    ) {
      try {
        const blob = new Blob([bodyStr], { type: "application/json" });
        navigator.sendBeacon("/api/v1/user-action/sessions/end", blob);
        return;
      } catch {}
    }

    try {
      await fetch("/api/v1/user-action/sessions/end", {
        method: "POST",
        credentials: "include",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: bodyStr,
      });
    } catch {
      // Best-effort teardown
    }
  }
}

// Global Singleton Instance
export const userActionTracker = new UserActionTracker();
