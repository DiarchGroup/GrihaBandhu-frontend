"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Hash,
  User,
  Mail,
  Phone,
  Copy,
  Check,
  ChevronRight,
  CalendarDays,
  Home,
  CircleDollarSign,
  Pencil,
  Unlock,
  Loader2,
  ArrowRight,
} from "lucide-react";
import {
  fetchProjectContacts,
  invalidateProjectCache,
  type Project,
} from "@/lib/projects";
import { isDemoProject } from "@/lib/demo";
import { convertProjectToRegular } from "@/lib/convert-project";
import DemoProjectTag from "@/components/dashboard/DemoProjectTag";
import { inr, useProjectModel, TABS } from "./detail/data";
import { HeroStat, HeroProgressCard, GoldButton } from "./detail/shared";
import AddProjectModal from "./AddProjectModal";
import OverviewTab from "./detail/OverviewTab";
import MilestonesTab from "./detail/MilestonesTab";
import PaymentsTab from "./detail/PaymentsTab";
import AiPlannerTab from "./detail/AiPlannerTab";
import MaterialsTab from "./detail/MaterialsTab";
import BoqTab from "./detail/BoqTab";
import FloorPlansTab from "./detail/FloorPlansTab";
import DocumentsTab from "./detail/DocumentsTab";
import PhotosTab from "./detail/PhotosTab";
import UpdatesTab from "./detail/UpdatesTab";
import CameraTab from "./detail/CameraTab";
import { schedulePace } from "@/lib/project-insights";
import { inrInWords } from "@/lib/format-inr-words";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { PERMISSIONS } from "@/lib/permissions";
import { isFinanceUserAccess } from "@/lib/roles";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";

export default function ProjectDetailView({
  project,
  onSaved,
  backHref = "/orgadmin-projects",
  initialTab,
}: {
  project: Project;
  // Refetches the project after an edit so the header and stats update.
  onSaved?: () => Promise<void> | void;
  // Breadcrumb target — the PM section reuses this view under /pm-projects.
  backHref?: string;
  // Tab to open on mount, for deep links like ?tab=camera. Unknown keys fall
  // back to overview rather than rendering the Camera catch-all below.
  initialTab?: string;
}) {
  const router = useRouter();
  const m = useProjectModel(project);
  const pace = schedulePace({
    progress: project.progressPercent ?? null,
    daysOnSite: m.daysOnSite,
    durationDays: m.durationDays,
  });
  const paceLabel =
    m.daysLeft < 0 && m.progress < 100
      ? "Past end date"
      : pace
        ? {
            behind: "Behind schedule",
            on: "On schedule",
            ahead: "Ahead of schedule",
          }[pace.verdict]
        : "Reported progress";

  // Null outside a ProjectAccessProvider — the org-admin section renders this
  // view without one, and an admin is not permission-gated here. Only sections
  // that provide access (PM, site supervisor, finance) get their tabs filtered.
  const access = useOptionalProjectAccess();
  const isFinance = isFinanceUserAccess(access?.access);
  const visibleTabs = access
    ? TABS.filter((t) => {
        if (isFinance) {
          return ["overview", "payments", "boq", "camera"].includes(t.key);
        }
        return !t.permission || access.can(t.permission);
      })
    : TABS;
  // Editing the project itself is never in a supervisor's set.
  const canEdit = !access || access.can(PERMISSIONS.projectEdit);

  const [tab, setTab] = useState(() => {
    const allowed = (key: string) => visibleTabs.some((t) => t.key === key);
    if (initialTab && allowed(initialTab)) return initialTab;
    // Overview is gated on dashboard:view, so it can be absent too.
    return allowed("overview")
      ? "overview"
      : (visibleTabs[0]?.key ?? "overview");
  });

  useEffect(() => {
    if (initialTab && visibleTabs.some((t) => t.key === initialTab)) {
      setTab(initialTab);
    }
  }, [initialTab, visibleTabs]);
  const [editOpen, setEditOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockedSuccess, setUnlockedSuccess] = useState(false);
  const [resolvedEmail, setResolvedEmail] = useState<string | null>(
    project.clientEmail || (m.clientEmail !== "-" ? m.clientEmail : null),
  );
  const [resolvedPhone, setResolvedPhone] = useState<string | null>(
    project.clientPhone ||
      project.customerPhone ||
      (m as any).clientPhone ||
      null,
  );

  useEffect(() => {
    let active = true;
    if (!project.id) return;
    void fetchProjectContacts(project.id, {
      clientEmail: project.clientEmail,
      customerName: project.customerName,
    }).then((c) => {
      if (active) {
        if (c.clientEmail) setResolvedEmail(c.clientEmail);
        if (c.clientPhone) setResolvedPhone(c.clientPhone);
      }
    });
    return () => {
      active = false;
    };
  }, [project.id, project.clientEmail, project.customerName]);

  const handleUnlockProject = async () => {
    if (unlocking) return;
    setUnlocking(true);
    setUnlockError(null);
    try {
      await convertProjectToRegular(project.id);
      invalidateProjectCache();
      setUnlockedSuccess(true);
      await onSaved?.();
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      setUnlockError(
        error instanceof Error
          ? error.message
          : "Couldn't convert this project. Please refresh and try again.",
      );
    } finally {
      setUnlocking(false);
    }
  };

  const formattedName = m.name
    ? m.name.replace(/\b[a-z]/g, (l) => l.toUpperCase())
    : "";
  const formattedCustomer = m.customer
    ? m.customer.replace(/\b[a-z]/g, (l) => l.toUpperCase())
    : "";
  const isDemo = isDemoProject(project.id, project) || m.projectType === "DEMO";

  return (
    <div className="flex flex-1 flex-col gap-5">
      {unlockError && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/30 p-4 text-sm text-red-400"
        >
          {unlockError}
        </p>
      )}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-[13px]"
      >
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="inline-flex items-center font-medium text-white/55 transition-colors hover:text-white cursor-pointer"
        >
          Project
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-semibold text-white capitalize">
          {formattedName}
        </span>
      </nav>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px] capitalize">
              {formattedName}
            </h1>
            {isDemo && <DemoProjectTag />}
          </div>

          <Link
            href={`/account-workflows?project=${encodeURIComponent(project.id)}`}
            className="rounded-full border border-white/20 px-4 py-2 text-sm underline"
          >
            Consultations and proposals
          </Link>
          <Link
            href={`/account-contractors?project=${encodeURIComponent(project.id)}`}
            className="rounded-full border border-white/20 px-4 py-2 text-sm underline"
          >
            Contractor planning
          </Link>
          {canEdit && (
            <GoldButton onClick={() => setEditOpen(true)}>
              <Pencil className="size-3.5" strokeWidth={2} /> Edit Project
            </GoldButton>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-white capitalize">
            <User
              className="size-3.5 shrink-0 text-[#C9A24D]"
              strokeWidth={2}
            />
            {formattedCustomer}
          </span>
          {(resolvedEmail || (m.clientEmail && m.clientEmail !== "-")) && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60">
              <Mail
                className="size-3.5 shrink-0 text-[#C9A24D]"
                strokeWidth={1.75}
              />
              {resolvedEmail || m.clientEmail}
            </span>
          )}
          {resolvedPhone?.trim() ? (
            <a
              href={`tel:${resolvedPhone.trim()}`}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60 transition-colors hover:text-white"
              title={`Call ${resolvedPhone.trim()}`}
            >
              <Phone
                className="size-3.5 shrink-0 text-[#C9A24D]"
                strokeWidth={1.75}
              />
              {resolvedPhone.trim()}
            </a>
          ) : null}
          <div className="text-[12.5px] text-white/60">
            <CopyableId id={m.projectId} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={m.progress} note={paceLabel} />
          <HeroStat
            label="Days on site"
            value={String(m.daysOnSite)}
            icon={<Home className="size-4" strokeWidth={1.75} />}
          />
          <HeroStat
            label="Days left"
            value={String(m.daysLeft)}
            icon={<CalendarDays className="size-4" strokeWidth={1.75} />}
          />
          <HeroStat
            label="Amount paid"
            value={inr(m.amountPaid)}
            note={inrInWords(m.amountPaid)}
            icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />}
          />
          <HeroStat
            label="Total budget"
            value={inr(m.totalBudget)}
            note={inrInWords(m.totalBudget)}
            icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />}
          />
        </div>
      </div>

      {m.projectType === "DEMO" && canEdit && !access && (
        <div className="w-full rounded-full border border-[#C9A24D]/35 bg-[#0F0E0D] px-4 py-2.5 shadow-[0_0_20px_rgba(201,162,77,0.12)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#C9A24D]/40 bg-[#241E12] shadow-inner">
              <Unlock className="size-4 text-[#E5C158]" strokeWidth={2} />
            </div>
            <div className="h-5 w-px bg-white/20 shrink-0" />
            <p className="text-[13px] text-white/90 truncate">
              Convert from demo to regular and unlock the{" "}
              <strong className="font-semibold text-[#E5C158]">
                full potential.
              </strong>
            </p>
          </div>

          <button
            type="button"
            disabled={unlocking || unlockedSuccess}
            onClick={handleUnlockProject}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full bg-[#E5C158] hover:bg-[#d9b44a] px-5 text-[12px] font-serif font-bold uppercase tracking-wider text-black transition-all cursor-pointer disabled:opacity-60 shadow-[0_0_15px_rgba(229,193,88,0.3)] active:scale-[0.98]"
          >
            {unlocking ? (
              <>
                <Loader2 className="size-4 animate-spin text-black" />
                <span>UNLOCKING...</span>
              </>
            ) : unlockedSuccess ? (
              <>
                <Check className="size-4 text-black" />
                <span>UNLOCKED!</span>
              </>
            ) : (
              <>
                <span>UNLOCK PROJECT</span>
                <ArrowRight className="size-4 text-black" strokeWidth={2.5} />
              </>
            )}
          </button>
        </div>
      )}

      {/* Gold capsule tab bar, mirroring the dashboard navbar's pill nav. */}
      <div className="rounded-full border border-[#C9A24D]/40 bg-[#0F0E0D] p-1.5 shadow-[0_0_26px_-8px_rgba(201,162,77,0.35)] overflow-hidden">
        {/* Single-line smooth horizontal scroll on mobile/tablet; equal full-width shares on wide screens. */}
        <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none flex-nowrap min-[1360px]:flex-wrap">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 select-none items-center justify-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer min-[1360px]:flex-1 min-[1360px]:basis-0 ${
                  active
                    ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60"
                    : "text-white/70 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon className="size-3.5 shrink-0" strokeWidth={1.75} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {tab === "overview" ? (
        <OverviewTab m={m} projectId={project.id} projectName={project.name} />
      ) : tab === "milestones" ? (
        <MilestonesTab projectId={project.id} />
      ) : tab === "payments" ? (
        <DemoRestrictedGate title="Payments" projectIdOverride={project.id}>
          <PaymentsTab projectId={project.id} />
        </DemoRestrictedGate>
      ) : tab === "ai-planner" ? (
        <AiPlannerTab projectId={project.id} />
      ) : tab === "materials" ? (
        <DemoRestrictedGate title="Material Hub" projectIdOverride={project.id}>
          <MaterialsTab projectId={project.id} />
        </DemoRestrictedGate>
      ) : tab === "boq" ? (
        <DemoRestrictedGate
          title="BOQ Estimator"
          projectIdOverride={project.id}
        >
          <BoqTab projectId={project.id} />
        </DemoRestrictedGate>
      ) : tab === "floor-plans" ? (
        <FloorPlansTab projectId={project.id} />
      ) : tab === "documents" ? (
        <DocumentsTab projectId={project.id} />
      ) : tab === "photos" ? (
        <PhotosTab projectId={project.id} />
      ) : tab === "updates" ? (
        <UpdatesTab projectId={project.id} />
      ) : // Explicit rather than a catch-all: with tabs filtered by permission, an
      // unmatched key must render nothing instead of falling through to Camera.
      tab === "camera" ? (
        <DemoRestrictedGate title="Live Monitor" projectIdOverride={project.id}>
          <CameraTab projectId={project.id} />
        </DemoRestrictedGate>
      ) : null}

      <AddProjectModal
        open={editOpen}
        editProject={project}
        onClose={() => setEditOpen(false)}
        onSaved={onSaved}
      />
    </div>
  );
}

// Monospace: an identifier read character by character, not prose.
function CopyableId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  // Nothing to copy when the model reports the id as absent.
  if (id === "-") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Hash className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> -
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <Hash className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
      <span className="font-mono text-[12px] text-white/70">{id}</span>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(id);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          } catch {
            // Unavailable over plain HTTP; the id stays selectable regardless.
          }
        }}
        aria-label={copied ? "Project id copied" : "Copy project id"}
        title={copied ? "Copied" : "Copy project id"}
        className="grid size-6 shrink-0 place-items-center rounded-md text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
      >
        {copied ? (
          <Check className="size-3.5 text-[#4ADE80]" strokeWidth={2.25} />
        ) : (
          <Copy className="size-3.5" strokeWidth={1.75} />
        )}
      </button>
    </span>
  );
}
