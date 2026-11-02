"use client";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useProjectAccess } from "@/lib/client/project-access-context";
import {
  fetchProjectResource,
  isForbidden,
  writeProjectResource,
} from "@/lib/client/project-data";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

const requestsSchema = z.array(
  z.object({
    id: z.string(),
    drawing_type: z.string(),
    details: z.string(),
    status: z.string(),
    created_at: z.string(),
    review_note: z.string().nullable().optional(),
    reviewed_at: z.string().nullable().optional(),
  }),
);
type Revision = z.infer<typeof requestsSchema>[number];

export default function RevisionRequests({ projectId }: { projectId: string }) {
  const { access } = useProjectAccess();
  const canReview = hasPermission(access, PERMISSIONS.drawingReviewRevision);
  const query = useQuery({
    queryKey: ["design-revisions", projectId],
    queryFn: async () => {
      const result = await fetchProjectResource<unknown>(
        projectId,
        "designs/revisions",
      );
      return isForbidden(result) ? result : requestsSchema.parse(result);
    },
    enabled: Boolean(projectId),
    retry: false,
    refetchInterval: 30_000,
  });
  if (isForbidden(query.data)) return null;
  return (
    <section
      className="rounded-3xl border border-[#C9923B]/60 bg-[#121214] p-6 text-white feature-workspace"
      aria-label="Revision requests"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="font-serif text-xl">Revision requests</h2>
        <Button
          dark
          variant="secondary"
          type="button"
          className="rounded-full border border-white/20 px-4 py-2 text-sm disabled:opacity-50"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh requests
        </Button>
      </div>
      <p className="mb-4 text-sm text-white/60">
        {canReview
          ? "Review requests for this project and share feedback with the homeowner."
          : "Track your submitted requests and architect feedback here."}
      </p>
      {query.isPending ? (
        <p role="status">Loading requests…</p>
      ) : query.isError ? (
        <p role="alert">Could not load revision requests. Try refreshing.</p>
      ) : query.data?.length === 0 ? (
        <p>No revision requests yet.</p>
      ) : (
        <div className="space-y-4">
          {query.data?.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              projectId={projectId}
              canReview={canReview}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function RequestCard({
  request,
  projectId,
  canReview,
}: {
  request: Revision;
  projectId: string;
  canReview: boolean;
}) {
  const client = useQueryClient();
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("In review");
  const selectedStatus =
    request.status === "In review" && status === "In review"
      ? "Completed"
      : status;
  const [saved, setSaved] = useState(false);
  const mutation = useMutation({
    mutationFn: () =>
      writeProjectResource(
        projectId,
        `designs/revisions/${encodeURIComponent(request.id)}`,
        {
          status: selectedStatus,
          expectedStatus: request.status,
          note: note.trim(),
        },
        { method: "PATCH" },
      ),
    onSuccess: () => {
      setNote("");
      setSaved(true);
      void client.invalidateQueries({
        queryKey: ["design-revisions", projectId],
      });
    },
    onError: () => {
      void client.invalidateQueries({
        queryKey: ["design-revisions", projectId],
      });
    },
  });
  const open = request.status === "Submitted" || request.status === "In review";
  return (
    <article className="rounded-2xl border border-white/10 p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="font-semibold">{request.drawing_type}</h3>
        <span className="text-[#E5C158]">{request.status}</span>
      </div>
      <p className="break-all text-xs text-white/60">
        Request {request.id} ·{" "}
        {new Date(request.created_at).toLocaleDateString("en-IN")}
      </p>
      <p className="whitespace-pre-wrap break-words">{request.details}</p>
      {request.review_note && (
        <div className="border-l-2 border-[#C9923B] pl-3">
          <p className="text-sm text-white/60">Architect feedback</p>
          <p className="whitespace-pre-wrap break-words">
            {request.review_note}
          </p>
        </div>
      )}
      {saved && (
        <p role="status">Review saved. The homeowner can see your feedback.</p>
      )}
      {canReview && open && (
        <form
          aria-label={`Review request ${request.id}`}
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(false);
            mutation.mutate();
          }}
        >
          <label className="block text-sm">
            Review status
            <select
              aria-label="Review status"
              className="block mt-1 rounded-lg border border-white/20 bg-[#161617] p-2"
              value={selectedStatus}
              onChange={(e) => setStatus(e.target.value)}
            >
              {request.status === "Submitted" && <option>In review</option>}
              <option>Completed</option>
              <option>Rejected</option>
            </select>
          </label>
          <label className="block text-sm">
            Feedback for homeowner
            <textarea
              className="block mt-1 w-full rounded-lg border border-white/20 bg-[#161617] p-3"
              required
              minLength={3}
              maxLength={5000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <p className="text-xs text-white/60">
            For completed requests, describe the changes and where the updated
            drawing can be found.
          </p>
          <Button
            dark
            variant="primary"
            type="submit"
            disabled={mutation.isPending || note.trim().length < 3}
            className="rounded-full bg-[#C9923B] px-5 py-2 text-black disabled:opacity-50"
          >
            {mutation.isPending ? "Saving…" : "Save review"}
          </Button>
          {mutation.isError && <p role="alert">{mutation.error.message}</p>}
        </form>
      )}
    </article>
  );
}
