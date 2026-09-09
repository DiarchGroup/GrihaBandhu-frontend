"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Undo2, AlertTriangle, Loader2, Lock, X } from "lucide-react";
import {
  fetchProjectEstimates, fetchEstimate, fetchChangeRequests,
  approveEstimate, requestEstimateChanges,
} from "@/lib/projects";
import type { EstimateSummary } from "@/lib/projects";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { PERMISSIONS } from "@/lib/permissions";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

// The client's half of the estimate flow: see the draft's total, then either
// approve it or send it back with a reason. The team's draft-building actions
// live on the admin BOQ tab instead.
//
// `bare` drops the card chrome and the heading for callers that already supply
// them — the estimator section nests this inside its own version card.
export function EstimateApproval({
  bare = false,
  estimate: providedEstimate,
}: {
  bare?: boolean;
  // BoqPanel supplies the estimate it selected after ignoring empty drafts.
  // Leaving this optional keeps the component safe for standalone callers.
  estimate?: EstimateSummary | null;
} = {}) {
  const { projectId, can } = useProjectAccess();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [showReason, setShowReason] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Approving can raise one payment request for the full amount. Opt-in: it
  // creates a real payment obligation, so it isn't the silent default.
  const [withPayment, setWithPayment] = useState(false);

  // The panel acts on the newest estimate — the one the team is negotiating.
  const { data: estimates } = useQuery({
    queryKey: ["project-estimates", projectId],
    queryFn: () => fetchProjectEstimates(projectId),
    enabled: !!projectId && providedEstimate === undefined,
    retry: false,
  });

  // React Query serves the previous project's list while the new one loads, so
  // the newest estimate can briefly belong to a project we've navigated away
  // from. Acting on that pair 404s ("estimate not found in project"), so the
  // mismatch is dropped rather than sent. The row carries no projectId on some
  // payloads; only an explicit disagreement disqualifies it.
  const newest = estimates?.[0] ?? null;
  const current =
    providedEstimate !== undefined
      ? providedEstimate
      : newest && newest.projectId && newest.projectId !== projectId
        ? null
        : newest;
  const estimateId = current?.id ?? "";

  const { data: detail } = useQuery({
    queryKey: ["estimate", projectId, estimateId],
    queryFn: () => fetchEstimate(projectId, estimateId),
    enabled: !!projectId && !!estimateId,
    retry: false,
  });

  const { data: changeRequests } = useQuery({
    queryKey: ["estimate-change-requests", projectId, estimateId],
    queryFn: () => fetchChangeRequests(projectId, estimateId),
    enabled: !!projectId && !!estimateId,
    retry: false,
  });

  // Everything the two actions touch is refetched together: approving flips the
  // status and the BOQ, requesting changes opens the banner.
  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["project-estimates", projectId] });
    queryClient.invalidateQueries({ queryKey: ["estimate", projectId, estimateId] });
    queryClient.invalidateQueries({ queryKey: ["estimate-change-requests", projectId, estimateId] });
    queryClient.invalidateQueries({ queryKey: ["project-boq", projectId] });
    // Approving may have raised a payment request, so the payments surfaces
    // are stale too.
    queryClient.invalidateQueries({ queryKey: ["project-payments", projectId] });
  }

  // Both actions capture the pair at call time and refuse an incomplete one,
  // so a mid-flight project switch can't post one project's id against
  // another's estimate.
  const approve = useMutation({
    mutationFn: () => {
      if (!projectId || !estimateId) throw new Error("No estimate to approve yet.");
      return approveEstimate(projectId, estimateId, withPayment);
    },
    onSuccess: () => { setError(null); invalidate(); },
    onError: (e: unknown) =>
      setError(e instanceof Error ? e.message : "Couldn't approve the estimate"),
  });

  const requestChanges = useMutation({
    mutationFn: () => {
      if (!projectId || !estimateId) throw new Error("No estimate to send back yet.");
      return requestEstimateChanges(projectId, estimateId, reason.trim());
    },
    onSuccess: () => {
      setError(null);
      setReason("");
      setShowReason(false);
      invalidate();
    },
    onError: (e: unknown) =>
      setError(e instanceof Error ? e.message : "Couldn't send the request"),
  });

  // Nothing to act on.
  if (!current) return null;

  // Not this user's call to make. Said plainly rather than rendering nothing —
  // a silent absence reads as a broken page when the buttons are expected.
  if (!can(PERMISSIONS.estimateApprove)) {
    return (
      <span className="inline-flex items-center gap-2 text-[12.5px] text-white/40">
        <Lock className="size-3.5" strokeWidth={1.75} />
        Only the project owner can approve this estimate
      </span>
    );
  }

  const openRequest = changeRequests?.find((c) => /open/i.test(c.status)) ?? null;
  const isApproved = /approved/i.test(current.status);
  const isPublished = /published/i.test(current.status);
  const grandTotal = detail?.grandTotal ?? detail?.totals?.grandTotal ?? current.grandTotal;
  const busy = approve.isPending || requestChanges.isPending;
  // An open request blocks approval until the team resolves it — both actions
  // grey out so the state reads as "waiting on them", not "try again".
  const locked = isApproved || !isPublished || !!openRequest;

  return (
    <div className={bare ? "" : "rounded-[24px] border border-[#C9923B]/45 bg-[#121214] p-6"}>
      {!bare && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="font-[Canela,serif] text-[17px] font-bold text-white!">
            {isApproved
              ? "Estimate approved"
              : isPublished
                ? "Approve this estimate"
                : "Preliminary estimate"}
          </h3>
          {grandTotal !== undefined && (
            <span className="text-[15px] font-semibold tabular-nums text-[#E3C077]">
              {inr(grandTotal)}
            </span>
          )}
        </div>
      )}

      {isApproved ? (
        <p className="inline-flex items-center gap-2 text-[13px] text-white/60">
          <Lock className="size-4 text-[#4ADE80]" strokeWidth={1.75} />
          Its items are locked and now appear in your BOQ.
        </p>
      ) : !isPublished && !openRequest ? (
        <div className="rounded-xl border border-[#C9A24D]/30 bg-[#C9A24D]/[0.06] px-4 py-3.5">
          <p className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-white/70">
            <Loader2 className="mt-0.5 size-4 shrink-0 text-[#C9A24D]" strokeWidth={2} />
            <span>
              <span className="font-semibold text-[#E3C077]">Awaiting admin/QS verification.</span>{" "}
              You can review the preliminary quantities now. Approval becomes available only after the verified estimate is published.
            </span>
          </p>
        </div>
      ) : openRequest ? (
        <div className="rounded-xl border border-[#FB923C]/35 bg-[#FB923C]/[0.07] px-4 py-3.5">
          <p className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-white/80">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#FB923C]" strokeWidth={2} />
            <span>
              <span className="font-semibold text-[#FB923C]">You requested changes:</span>{" "}
              &ldquo;{openRequest.reason}&rdquo;
              <span className="mt-1 block text-white/50">
                The team is working on it. You can approve once they&apos;ve responded.
              </span>
            </span>
          </p>
        </div>
      ) : (
        <>
          {/* Bare mode sits in a header row, where a paragraph would push the
              buttons out of line — the same warning rides the checkbox there. */}
          {!bare && (
            <p className="mb-4 text-[13px] leading-relaxed text-white/55">
              Approving locks every item at these rates. Send it back instead if
              something needs changing.
            </p>
          )}

          <div className={`flex flex-wrap items-center gap-3 ${bare ? "justify-end" : ""}`}>
            <button
              type="button"
              onClick={() => approve.mutate()}
              disabled={busy || locked}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#22C55E] px-3.5 text-[12.5px] font-bold text-[#04210F] transition-colors hover:bg-[#16A34A] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {approve.isPending
                ? <Loader2 className="size-3.5 animate-spin" />
                : <CheckCircle2 className="size-3.5" strokeWidth={2} />}
              Approve
            </button>

            {/* Opens the reason modal; sending happens from there. */}
            <button
              type="button"
              onClick={() => setShowReason(true)}
              disabled={busy || locked}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C9923B]/45 px-3.5 text-[12.5px] font-bold text-[#C9A24D] transition-colors hover:bg-[#C9923B]/12 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {requestChanges.isPending
                ? <Loader2 className="size-3.5 animate-spin" />
                : <Undo2 className="size-3.5" strokeWidth={2} />}
              Request changes
            </button>
          </div>

          {/* Sits under the buttons — it qualifies Approve, so it reads as a
              footnote to the action rather than a precondition above it. */}
          <label className={`mt-3.5 flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-white/60 ${bare ? "justify-end" : ""}`}>
            <input
              type="checkbox"
              checked={withPayment}
              onChange={(e) => setWithPayment(e.target.checked)}
              disabled={busy}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#22C55E]"
            />
            <span>
              Also raise a payment request for the full amount
              {grandTotal !== undefined && (
                <span className="text-white/40"> ({inr(grandTotal)})</span>
              )}
            </span>
          </label>
        </>
      )}

      {/* A failed request-changes reports inside the modal instead. */}
      {error && !requestChanges.isError && (
        <p className="mt-3 text-[12.5px] font-medium text-[#F87171]">{error}</p>
      )}

      {showReason && (
        <RequestChangesModal
          reason={reason}
          busy={requestChanges.isPending}
          // Shown in the modal rather than behind it — that's where the submit
          // that failed happened.
          error={requestChanges.isError ? error : null}
          onReasonChange={setReason}
          onCancel={() => { if (!requestChanges.isPending) { setShowReason(false); setReason(""); } }}
          onSubmit={() => { if (reason.trim()) requestChanges.mutate(); }}
        />
      )}
    </div>
  );
}

// The reason for sending an estimate back. A modal rather than an inline box:
// the buttons sit in a header row, where expanding in place shifted the layout.
function RequestChangesModal({ reason, busy, error, onReasonChange, onCancel, onSubmit }: {
  reason: string; busy: boolean; error?: string | null;
  onReasonChange: (v: string) => void;
  onCancel: () => void; onSubmit: () => void;
}) {
  // Portalled to <body> so an ancestor transform can't knock the fixed overlay
  // off-centre — the same reason ConfirmDeleteModal does it.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onCancel(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px] animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Request changes to this estimate"
    >
      <div className="relative w-full max-w-[440px] rounded-[18px] border border-[#C9A24D]/40 bg-[#131211] px-6 pb-6 pt-7 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),0_0_24px_-12px_rgba(201,162,77,0.35)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 grid size-6 place-items-center rounded-full border border-white/[0.10] text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 cursor-pointer"
        >
          <X className="size-3.5" strokeWidth={2} />
        </button>

        <h3 className="font-[Canela,serif] text-[16px] font-bold leading-snug text-white!">
          What needs changing?
        </h3>
        <p className="mt-2 text-[12.5px] leading-relaxed text-white/55">
          The estimate stays a draft and goes back to the team with your note.
        </p>

        <textarea
          autoFocus
          rows={4}
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          disabled={busy}
          placeholder="Eg:- Please swap the marble flooring for tiles."
          className="mt-4 w-full resize-none rounded-xl border border-white/[0.09] bg-[#0F0F10] px-3.5 py-3 text-[13px] text-white placeholder:text-white/35 outline-none focus:border-[#C9923B]/50 disabled:opacity-60"
        />

        {error && (
          <p className="mt-3 text-[12.5px] font-medium text-[#F87171]">{error}</p>
        )}

        <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-10 flex-1 rounded-full border border-white/[0.10] bg-[#1B1A19] px-3 text-[12.5px] font-bold text-white/85 transition-colors hover:bg-[#232120] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            // An empty note gives the team nothing to act on.
            disabled={busy || !reason.trim()}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-[#C9923B]/45 bg-[#C9923B]/12 px-3 text-[12.5px] font-bold text-[#C9A24D] transition-colors hover:bg-[#C9923B]/20 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            Send request
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
