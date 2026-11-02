"use client";

import { Button } from "@/components/ui/button";
import RevisionRequests from "@/features/designs/revision-requests";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { hasPermission, PERMISSIONS, toProjectAccess } from "@/lib/permissions";
import {
  Ruler,
  Loader2,
  Maximize2,
  Eye,
  Download,
  Sparkles,
  Layers,
  DoorOpen,
  CircleDollarSign,
  Compass,
  Search,
  Zap,
  Droplets,
  Box,
  Home,
  RotateCcw,
} from "lucide-react";
import {
  fetchPlannerSessions,
  fetchPlannerSession,
  DRAWING_TYPE_LABELS,
  type DrawingType,
  type PlannerRoom,
} from "@/features/ai-planner/lib/api";
// api.ts re-exports the labels and the type but not the list itself.
import { DRAWING_TYPES } from "@/features/ai-planner/lib/drawing-types";
import { Tabs } from "@/components/ui/tabs";
import { TabSection, HeroStat } from "./shared";

const DRAWING_TYPE_ICONS: Record<DrawingType, typeof Layers> = {
  "floor-plan": Home,
  electrical: Zap,
  plumbing: Droplets,
  vastu: Compass,
  elevation: Box,
};

// Generated floor plans from the AI planner's latest session with a plan.
export default function FloorPlansTab({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: ["staff-floor-plan-access", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "me"),
    retry: false,
  });
  if (query.isPending)
    return (
      <p role="status" className="workspace-state">
        Checking floor-plan access…
      </p>
    );
  if (query.isError)
    return (
      <div role="alert" className="workspace-state">
        <p>{query.error.message}</p>
        <Button
          dark
          variant="secondary"
          type="button"
          className="mt-3 underline"
          onClick={() => void query.refetch()}
        >
          Retry floor-plan access
        </Button>
      </div>
    );
  const access = isForbidden(query.data) ? null : toProjectAccess(query.data);
  if (!access || !hasPermission(access, PERMISSIONS.drawingView))
    return (
      <p className="workspace-state">
        Floor-plan access is unavailable for this project.
      </p>
    );
  return (
    <ProjectAccessProvider
      key={projectId}
      projectId={projectId}
      access={access}
    >
      <FloorPlansContent projectId={projectId} />
    </ProjectAccessProvider>
  );
}

function FloorPlansContent({ projectId }: { projectId: string }) {
  const [typeFilter, setTypeFilter] = useState("");
  const [query, setQuery] = useState("");

  const {
    data: sessions = [],
    isLoading,
    isError,
    refetch: reloadSessions,
  } = useQuery({
    queryKey: ["ai-planner", "sessions", projectId],
    queryFn: () => fetchPlannerSessions(projectId),
    enabled: !!projectId,
    retry: false,
  });

  // Newest session with a plan — the list is returned newest-first.
  const withPlan = sessions.filter((s) => s.hasPlan);
  const activeId = withPlan[0]?.id ?? null;

  const {
    data: session,
    isLoading: loadingSession,
    isError: sessionError,
    refetch: reloadSession,
  } = useQuery({
    queryKey: ["ai-planner", "session", projectId, activeId],
    queryFn: () => fetchPlannerSession(projectId, activeId!),
    enabled: !!projectId && !!activeId,
    retry: false,
  });

  const plan = session?.plan ?? null;

  const visibleDrawings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (plan?.drawings ?? []).filter((d) => {
      const matchesType = !typeFilter || d.drawingType === typeFilter;
      const matchesQuery =
        !q ||
        DRAWING_TYPE_LABELS[d.drawingType].toLowerCase().includes(q) ||
        d.floor.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [plan, typeFilter, query]);

  // Grouped by floor in the plan's own order; the payload lists them flat.
  const roomsByFloor = useMemo(() => {
    if (!plan) return [];
    const groups = new Map<string, PlannerRoom[]>();
    for (const room of plan.rooms) {
      const floor = room.floor?.trim() || "Unassigned";
      groups.set(floor, [...(groups.get(floor) ?? []), room]);
    }
    // plan.floors sets the order; anything not listed there trails behind it.
    const ordered = plan.floors.filter((f) => groups.has(f));
    const extra = [...groups.keys()].filter((f) => !ordered.includes(f));
    return [...ordered, ...extra].map((f) => [f, groups.get(f)!] as const);
  }, [plan]);

  return (
    <div className="space-y-6">
      <RevisionRequests projectId={projectId} />
      <TabSection
        title="Floor Plans"
        icon={<Ruler className="size-4" strokeWidth={1.75} />}
      >
        {isLoading ? (
          <Placeholder>
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Loading floor plans...
            </span>
          </Placeholder>
        ) : isError ? (
          <Placeholder tone="error">
            <span role="alert">Couldn&apos;t load floor plans.</span>
            <Button
              dark
              variant="secondary"
              type="button"
              className="mt-3 underline"
              onClick={() => void reloadSessions()}
            >
              Retry floor plans
            </Button>
          </Placeholder>
        ) : (
          <div className="px-5 pb-5">
            {loadingSession ? (
              <p className="py-8 text-center text-[13px] text-white/45">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" /> Loading plan...
                </span>
              </p>
            ) : sessionError ? (
              <div role="alert" className="py-8 text-center text-sm">
                <p>Couldn&apos;t load the saved plan.</p>
                <Button
                  dark
                  variant="secondary"
                  type="button"
                  className="mt-3 underline"
                  onClick={() => void reloadSession()}
                >
                  Retry saved plan
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <HeroStat
                    label="Floors"
                    value={
                      plan?.floors.length ? String(plan.floors.length) : "--"
                    }
                    icon={<Layers className="size-4" strokeWidth={1.75} />}
                  />
                  <HeroStat
                    label="Rooms"
                    value={
                      plan?.rooms.length ? String(plan.rooms.length) : "--"
                    }
                    icon={<DoorOpen className="size-4" strokeWidth={1.75} />}
                  />
                  <HeroStat
                    label="Estimated cost"
                    value={plan?.estimatedCost || "--"}
                    icon={
                      <CircleDollarSign className="size-4" strokeWidth={1.75} />
                    }
                  />
                  <HeroStat
                    label="Vastu score"
                    value={plan?.vastuScore || "--"}
                    icon={<Compass className="size-4" strokeWidth={1.75} />}
                  />
                </div>

                <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
                  <Tabs
                    dark
                    className="p-1 [&_button]:px-3.5 [&_button]:py-2 [&_button]:text-[12.5px]"
                    tabs={[
                      { id: "", label: "All", icon: Layers },
                      ...DRAWING_TYPES.map((t) => ({
                        id: t,
                        label: DRAWING_TYPE_LABELS[t],
                        icon: DRAWING_TYPE_ICONS[t],
                      })),
                    ]}
                    activeTab={typeFilter}
                    onChange={setTypeFilter}
                  />
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/45" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search drawings by type or floor..."
                      className="h-11 w-full rounded-full bg-[#141414] pl-11 pr-4 text-[13px] text-white outline-none transition-colors placeholder:text-white/45 focus:ring-1 focus:ring-[#C9A24D]/40"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("");
                      setQuery("");
                    }}
                    disabled={!typeFilter && !query}
                    title="Reset filters"
                    aria-label="Reset filters"
                    className="grid size-11 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-[#141414] text-[#F04438] transition-colors hover:border-[#F04438]/40 hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.09] disabled:hover:bg-[#141414] cursor-pointer"
                  >
                    <RotateCcw className="size-4" strokeWidth={2} />
                  </button>
                </div>

                {!plan || plan.drawings.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-white/45">
                    {withPlan.length === 0
                      ? "No floor plans have been generated for this project yet."
                      : "This plan has no rendered drawings."}
                  </p>
                ) : visibleDrawings.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-white/45">
                    {typeFilter && !query
                      ? `No ${DRAWING_TYPE_LABELS[typeFilter as DrawingType].toLowerCase()} drawings in this plan.`
                      : "No drawings match your filters."}
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {visibleDrawings.map((d) => {
                      const title = d.floor
                        ? `${DRAWING_TYPE_LABELS[d.drawingType]} - ${d.floor}`
                        : DRAWING_TYPE_LABELS[d.drawingType];
                      return (
                        <div
                          key={d.id}
                          className="group flex flex-col rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] p-3 shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)] transition-colors hover:border-[#C9A24D]/70"
                        >
                          {/* contain on white: cropping would cut off the
                            drawings' dimension callouts. */}
                          <div className="relative isolate mb-3 overflow-hidden rounded-xl bg-white">
                            <img
                              src={d.src}
                              alt=""
                              loading="lazy"
                              className="aspect-[4/3] w-full object-contain p-1.5 transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                            />
                            <a
                              href={d.src}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="absolute inset-0 z-[5] flex items-start justify-end bg-black/0 p-3 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100"
                            >
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#121214]/95 px-3 py-1.5 text-[11px] font-semibold text-[#C9A24D] ring-1 ring-inset ring-[#C9923B]/60 shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                                <Maximize2 className="size-3 shrink-0" /> View
                                details
                              </span>
                            </a>
                          </div>

                          <h4 className="min-h-[2.2em] font-[Canela,serif] text-[17px] font-bold leading-tight text-[#E5C158]!">
                            {title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 min-h-[2.4em] text-[12px] font-medium leading-snug text-white/55">
                            Generated in AI Studio (
                            {DRAWING_TYPE_LABELS[d.drawingType].toLowerCase()}
                            {d.floor ? ` for ${d.floor}` : ""})
                          </p>

                          <div className="mt-auto flex items-center gap-2 border-t border-white/[0.08] pt-3.5">
                            <a
                              href={d.src}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#000000" }}
                              className="flex h-9 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full bg-[#C9923B] text-[12px] font-semibold shadow-[0_4px_14px_rgba(201,146,59,0.25)] transition-colors hover:bg-[#D8A24A]"
                            >
                              <Eye className="size-3.5 shrink-0" /> Preview
                            </a>
                            <a
                              href={d.src}
                              download
                              // Inline colour: the global `a { color: inherit }`
                              // rule wins over a text-* utility.
                              style={{ color: "#ffffff" }}
                              className="flex h-9 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full border border-white/[0.09] bg-[#17161A] text-[12px] font-medium transition-colors hover:border-[#C9A24D]/45 hover:bg-[#1D1B19]"
                              title="Download"
                            >
                              <Download className="size-3.5 shrink-0" /> Save
                            </a>
                            <a
                              href={`/account-planner?project=${encodeURIComponent(projectId)}`}
                              style={{ color: "#ffffff" }}
                              className="flex h-9 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full border border-white/[0.09] bg-[#17161A] text-[12px] font-medium transition-colors hover:border-[#C9A24D]/45 hover:bg-[#1D1B19]"
                              title="Open AI Studio"
                            >
                              <Sparkles className="size-3.5 shrink-0" /> Studio
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {roomsByFloor.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">
                      Rooms
                    </p>
                    <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {roomsByFloor.map(([floor, rooms]) => (
                        <div
                          key={floor}
                          className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#0F0E0D]"
                        >
                          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
                            <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#E5C158]">
                              <Layers
                                className="size-3.5 shrink-0"
                                strokeWidth={1.75}
                              />
                              {floor}
                            </span>
                            <span className="shrink-0 text-[11.5px] text-white/40">
                              {rooms.length}{" "}
                              {rooms.length === 1 ? "room" : "rooms"}
                            </span>
                          </div>
                          {/* Chips: nth-child dividers break as columns change. */}
                          <div className="flex flex-wrap gap-2 p-3.5">
                            {rooms.map((r, i) => (
                              <span
                                key={`${r.name}-${i}`}
                                className="inline-flex items-baseline gap-2 rounded-lg border border-white/[0.07] bg-[#161514] px-3 py-1.5"
                              >
                                <span className="text-[12.5px] font-medium text-white/85">
                                  {r.name}
                                </span>
                                <span className="text-[11px] tabular-nums text-white/40">
                                  {r.size}
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(plan?.summary || plan?.extraInfo) && (
                  <div className="mt-6 rounded-xl border border-white/[0.07] bg-[#0F0E0D] px-4 py-3.5">
                    <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">
                      Concept
                    </p>
                    {plan?.summary && (
                      <p className="text-[13px] leading-relaxed text-white/70">
                        {plan.summary}
                      </p>
                    )}
                    {plan?.extraInfo && (
                      <p className="mt-3 text-[12.5px] leading-relaxed text-white/55">
                        {plan.extraInfo}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </TabSection>
    </div>
  );
}

function Placeholder({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: "error";
}) {
  return (
    <div
      className={`px-5 pb-8 pt-2 text-center text-[13px] ${tone === "error" ? "text-[#F04438]" : "text-white/45"}`}
    >
      {children}
    </div>
  );
}
