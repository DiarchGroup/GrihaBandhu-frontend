"use client";
import { TabSection } from "@/components/ui/section-panel";
import { Milestone as MilestoneIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { fetchWithSessionRetry } from "@/lib/projects";
import { PERMISSIONS, hasPermission, toProjectAccess } from "@/lib/permissions";
const rowSchema = z.object({
  id: z.string(),
  title: z.string(),
  date_label: z.string(),
  status: z.string(),
  sort_order: z.number().int().nonnegative(),
});
type Milestone = z.infer<typeof rowSchema>;
async function request(projectId: string, suffix = "", init: RequestInit = {}) {
  const response = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/milestones${suffix}`,
    { credentials: "include", cache: "no-store", ...init },
  );
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(body);
    throw new Error(
      error.success && error.data.message
        ? String(error.data.message)
        : `Milestone request failed (${response.status})`,
    );
  }
  return body;
}
export default function ProjectMilestones({
  projectId,
}: {
  projectId: string;
}) {
  const access = useQuery({
    queryKey: ["milestone-access", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "me"),
    retry: false,
  });
  const permissions = !isForbidden(access.data)
    ? toProjectAccess(access.data)
    : null;
  const canRead = hasPermission(permissions, PERMISSIONS.projectView);
  const canEdit = hasPermission(permissions, PERMISSIONS.milestoneEdit);
  const query = useQuery({
    queryKey: ["construction-milestones", projectId],
    queryFn: async () => z.array(rowSchema).parse(await request(projectId)),
    enabled: canRead,
    retry: false,
  });
  const [editing, setEditing] = useState<Milestone | null>(null);
  if (access.isPending)
    return (
      <p role="status" className="workspace-state">
        Checking milestone access…
      </p>
    );
  if (access.isError)
    return (
      <p role="alert" className="workspace-state">
        {access.error.message}{" "}
        <Button
          dark
          variant="secondary"
          className="underline"
          onClick={() => void access.refetch()}
        >
          Retry milestone access
        </Button>
      </p>
    );
  if (!canRead)
    return (
      <p className="workspace-state">
        Milestone access is unavailable for this project.
      </p>
    );
  return (
    <TabSection
      aria-label="Construction milestones"
      title="Construction milestones"
      icon={<MilestoneIcon className="size-4" strokeWidth={1.75} />}
      action={
        <Button
          dark
          variant="secondary"
          className="underline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh milestones
        </Button>
      }
      className="feature-workspace"
    >
      <div className="space-y-5 px-4 pb-4 sm:px-5 sm:pb-5">
        <p className="text-sm text-white/60">
          Recorded construction stages and target dates. Payment milestones are
          managed separately under Payments.
        </p>
        {canEdit && query.data && (
          <MilestoneForm
            key={`${projectId}:${editing?.id ?? "new"}`}
            projectId={projectId}
            row={editing}
            nextOrder={
              Math.max(
                -1,
                ...(query.data?.map((row) => row.sort_order) ?? []),
              ) + 1
            }
            onSaved={() => setEditing(null)}
          />
        )}
        {query.isPending ? (
          <p role="status" className="workspace-state">
            Loading construction milestones…
          </p>
        ) : query.isError ? (
          <p role="alert" className="workspace-state">
            {query.error.message}
          </p>
        ) : !query.data?.length ? (
          <p className="workspace-empty">
            No construction milestones have been recorded.
          </p>
        ) : (
          query.data.map((row) => (
            <MilestoneRow
              key={row.id}
              row={row}
              projectId={projectId}
              canEdit={canEdit}
              onEdit={() => setEditing(row)}
            />
          ))
        )}
      </div>
    </TabSection>
  );
}
function MilestoneForm({
  projectId,
  row,
  nextOrder,
  onSaved,
}: {
  projectId: string;
  row: Milestone | null;
  nextOrder: number;
  onSaved: () => void;
}) {
  const client = useQueryClient();
  const key = useRef<string | null>(null);
  const [title, setTitle] = useState(row?.title ?? "");
  const [date, setDate] = useState(row?.date_label ?? "");
  const [status, setStatus] = useState(row?.status ?? "Upcoming");
  const [order, setOrder] = useState(row?.sort_order ?? nextOrder);
  const mutation = useMutation({
    mutationFn: async () => {
      key.current ??= crypto.randomUUID();
      return rowSchema.parse(
        await request(projectId, row ? `/${encodeURIComponent(row.id)}` : "", {
          method: row ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            date_label: date.trim(),
            status,
            sort_order: order,
            ...(!row ? { requestKey: key.current } : {}),
          }),
        }),
      );
    },
    onSuccess: () => {
      key.current = null;
      setTitle("");
      setDate("");
      setStatus("Upcoming");
      setOrder(nextOrder + 1);
      void client.invalidateQueries({
        queryKey: ["construction-milestones", projectId],
      });
      void client.invalidateQueries({ queryKey: ["project", projectId] });
      onSaved();
    },
  });
  const changed = () => {
    key.current = null;
  };
  return (
    <form
      aria-label={
        row ? "Edit construction milestone" : "Add construction milestone"
      }
      className="grid gap-4 rounded-xl border border-white/15 p-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <label>
        Milestone title
        <input
          required
          maxLength={200}
          value={title}
          disabled={mutation.isPending}
          onChange={(e) => {
            setTitle(e.target.value);
            changed();
          }}
          className="mt-1 block w-full rounded border border-white/20 bg-black p-2"
        />
      </label>
      <label>
        Target date or period
        <input
          required
          maxLength={100}
          value={date}
          disabled={mutation.isPending}
          onChange={(e) => {
            setDate(e.target.value);
            changed();
          }}
          className="mt-1 block w-full rounded border border-white/20 bg-black p-2"
        />
      </label>
      <label>
        Milestone status
        <select
          value={status}
          disabled={mutation.isPending}
          onChange={(e) => {
            setStatus(e.target.value);
            changed();
          }}
          className="mt-1 block w-full rounded border border-white/20 bg-black p-2"
        >
          {!["Done", "Active", "Upcoming"].includes(status) && (
            <option>{status}</option>
          )}
          <option>Upcoming</option>
          <option>Active</option>
          <option>Done</option>
        </select>
      </label>
      <label>
        Display order
        <input
          required
          type="number"
          min={0}
          step={1}
          value={order}
          disabled={mutation.isPending}
          onChange={(e) => {
            setOrder(e.target.valueAsNumber);
            changed();
          }}
          className="mt-1 block w-full rounded border border-white/20 bg-black p-2"
        />
      </label>
      {mutation.isError && (
        <p role="alert" className="workspace-state sm:col-span-2">
          {mutation.error.message} Your edits are retained. Refresh to check
          saved work before retrying an interrupted update.
        </p>
      )}
      <div className="flex gap-4 sm:col-span-2">
        <Button
          dark
          variant="primary"
          disabled={mutation.isPending || !title.trim() || !date.trim()}
          className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black"
        >
          {mutation.isPending
            ? "Saving…"
            : row
              ? "Save milestone"
              : "Add milestone"}
        </Button>
        {row && (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={mutation.isPending}
            onClick={onSaved}
          >
            Cancel edit
          </Button>
        )}
      </div>
    </form>
  );
}
function MilestoneRow({
  projectId,
  row,
  canEdit,
  onEdit,
}: {
  projectId: string;
  row: Milestone;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const remove = useMutation({
    mutationFn: () =>
      request(projectId, `/${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["construction-milestones", projectId],
      });
      void client.invalidateQueries({ queryKey: ["project", projectId] });
    },
  });
  return (
    <article
      aria-label={row.title}
      className="space-y-3 rounded-xl border border-white/15 p-4"
    >
      <h3 className="font-semibold">{row.title}</h3>
      <p>
        {row.date_label} · {row.status} · Order {row.sort_order}
      </p>
      {canEdit && (
        <div className="flex flex-wrap gap-4">
          <Button
            dark
            variant="secondary"
            type="button"
            className="underline"
            onClick={onEdit}
          >
            Edit milestone
          </Button>
          {confirm ? (
            <>
              <Button
                dark
                variant="destructive"
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
                className="text-red-300 underline"
              >
                Confirm delete milestone
              </Button>
              <Button
                dark
                variant="secondary"
                type="button"
                disabled={remove.isPending}
                onClick={() => setConfirm(false)}
              >
                Cancel deletion
              </Button>
            </>
          ) : (
            <Button
              dark
              variant="secondary"
              type="button"
              className="underline"
              onClick={() => setConfirm(true)}
            >
              Delete milestone
            </Button>
          )}
        </div>
      )}
      {remove.isError && (
        <p role="alert" className="workspace-state">
          {remove.error.message}
        </p>
      )}
    </article>
  );
}
