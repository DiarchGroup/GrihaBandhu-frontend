"use client";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS, hasPermission, toProjectAccess } from "@/lib/permissions";
import {
  documentDownloadPath,
  documentRequest,
  documentSchema,
  type ProjectDocument,
} from "./api";

export default function ProjectDocuments({ projectId }: { projectId: string }) {
  const context = useOptionalProjectAccess();
  const access = useQuery({
    queryKey: ["document-access", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "me"),
    enabled: !context,
    retry: false,
  });
  const permissions =
    context?.access ??
    (!isForbidden(access.data) ? toProjectAccess(access.data) : null);
  const canRead = hasPermission(permissions, PERMISSIONS.projectView);
  const query = useQuery({
    queryKey: ["documents", projectId],
    queryFn: () => documentRequest(projectId, "", z.array(documentSchema)),
    enabled: canRead,
    retry: false,
  });
  const [replacement, setReplacement] = useState<ProjectDocument | null>(null);
  if (!context && access.isPending)
    return <p role="status">Checking document access…</p>;
  if (access.isError)
    return (
      <p role="alert">
        {access.error.message}{" "}
        <button onClick={() => void access.refetch()} className="underline">
          Retry access
        </button>
      </p>
    );
  if (!canRead) return <p>Document access is unavailable for this project.</p>;
  const latest = new Map<string, number>();
  for (const row of query.data ?? [])
    latest.set(
      row.groupId,
      Math.max(latest.get(row.groupId) ?? 0, row.version),
    );
  return (
    <section
      aria-label="Project documents"
      className="space-y-5 rounded-2xl border border-white/15 bg-[#111010] p-5 text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Project documents</h2>
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="rounded-full border border-white/20 px-4 py-2"
        >
          Refresh library
        </button>
      </div>
      <p className="text-sm text-white/65">
        PDF, PNG and JPEG files up to 5 MiB. Versions and completed reviews
        remain in history. Upload a new version to request a fresh review.
      </p>
      {hasPermission(permissions, PERMISSIONS.projectEdit) && (
        <UploadForm
          key={`${projectId}:${replacement?.id ?? "new"}`}
          projectId={projectId}
          replacement={replacement}
          onSaved={() => setReplacement(null)}
          onCancel={() => setReplacement(null)}
        />
      )}
      {query.isPending ? (
        <p role="status">Loading documents…</p>
      ) : query.isError ? (
        <p role="alert">{query.error.message}</p>
      ) : query.data?.length === 0 ? (
        <p>No documents have been uploaded.</p>
      ) : (
        <div className="space-y-4">
          {query.data?.map((row) => (
            <article
              key={row.id}
              aria-label={`${row.title} version ${row.version}`}
              className="space-y-3 rounded-xl border border-white/15 p-4"
            >
              <h3 className="font-semibold">
                {row.title} · Version {row.version}
              </h3>
              <p className="text-sm text-white/65">
                {row.filename} · {Math.ceil(row.bytes / 1024)} KiB ·{" "}
                {row.status}
                {latest.get(row.groupId) !== row.version
                  ? " · Previous version"
                  : " · Latest version"}
              </p>
              {row.reviewNote && (
                <p className="text-sm">Review: {row.reviewNote}</p>
              )}
              <div className="flex flex-wrap gap-4 text-sm">
                {documentDownloadPath(projectId, row) && (
                  <a
                    className="underline"
                    href={documentDownloadPath(projectId, row)!}
                    download
                  >
                    Download {row.filename}
                  </a>
                )}
                {hasPermission(permissions, PERMISSIONS.projectEdit) &&
                  latest.get(row.groupId) === row.version && (
                    <button
                      type="button"
                      className="underline"
                      onClick={() => setReplacement(row)}
                    >
                      Upload new version
                    </button>
                  )}
              </div>
              {hasPermission(permissions, PERMISSIONS.documentApprove) &&
                row.status === "Pending" && (
                  <ReviewForm projectId={projectId} document={row} />
                )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
function UploadForm({
  projectId,
  replacement,
  onSaved,
  onCancel,
}: {
  projectId: string;
  replacement: ProjectDocument | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const client = useQueryClient();
  const [title, setTitle] = useState(replacement?.title ?? "");
  const [file, setFile] = useState<File | null>(null);
  const key = useRef<string | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      if (!file || !title.trim())
        throw new Error("Choose a file and enter its title.");
      if (
        file.size > 5 * 1024 * 1024 ||
        !["application/pdf", "image/png", "image/jpeg"].includes(file.type)
      )
        throw new Error("Choose a PDF, PNG or JPEG file up to 5 MiB.");
      key.current ??= crypto.randomUUID();
      const body = new FormData();
      body.set("file", file);
      body.set("title", title.trim());
      body.set("requestKey", key.current);
      if (replacement) body.set("supersedesId", replacement.id);
      return documentRequest(projectId, "", documentSchema, {
        method: "POST",
        body,
      });
    },
    onSuccess: () => {
      setTitle("");
      setFile(null);
      key.current = null;
      if (input.current) input.current.value = "";
      void client.invalidateQueries({ queryKey: ["documents", projectId] });
      onSaved();
    },
  });
  return (
    <form
      aria-label="Upload document"
      className="space-y-3 rounded-xl border border-white/15 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (mutation.isPending) return;
        setError("");
        mutation.mutate();
      }}
    >
      <h3>
        {replacement
          ? `New version of ${replacement.title}`
          : "Upload a document"}
      </h3>
      <label className="block text-sm">
        Document title
        <input
          required
          maxLength={200}
          value={title}
          disabled={mutation.isPending}
          onChange={(e) => {
            setTitle(e.target.value);
            key.current = null;
          }}
          className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-2"
        />
      </label>
      <label className="block text-sm">
        Document file
        <input
          ref={input}
          type="file"
          required
          accept="application/pdf,image/png,image/jpeg"
          disabled={mutation.isPending}
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            key.current = null;
          }}
          className="mt-2 block w-full text-sm"
        />
      </label>
      {(error || mutation.isError) && (
        <p role="alert">
          {error || mutation.error?.message} Refresh the library if the response
          was interrupted; retrying unchanged input reuses the upload key.
        </p>
      )}
      <div className="flex gap-3">
        <button
          disabled={mutation.isPending}
          className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black"
        >
          {mutation.isPending ? "Uploading…" : "Upload document"}
        </button>
        {replacement && (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onCancel}
          >
            Cancel new version
          </button>
        )}
      </div>
    </form>
  );
}
function ReviewForm({
  projectId,
  document,
}: {
  projectId: string;
  document: ProjectDocument;
}) {
  const client = useQueryClient();
  const [status, setStatus] = useState("Approved");
  const [note, setNote] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      documentRequest(
        projectId,
        `/${encodeURIComponent(document.id)}/review`,
        documentSchema,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status, note: note.trim() }),
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["documents", projectId] });
      void client.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
  return (
    <form
      aria-label={`Review ${document.title} version ${document.version}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
      className="space-y-3 border-t border-white/15 pt-3"
    >
      <label className="block text-sm">
        Review decision
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={mutation.isPending}
          className="ml-3 rounded border border-white/20 bg-black p-2"
        >
          <option>Approved</option>
          <option>Rejected</option>
        </select>
      </label>
      <label className="block text-sm">
        Review feedback
        <textarea
          required
          minLength={3}
          maxLength={5000}
          value={note}
          disabled={mutation.isPending}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 block w-full rounded border border-white/20 bg-black/30 p-2"
        />
      </label>
      {mutation.isError && <p role="alert">{mutation.error.message}</p>}
      <button
        disabled={mutation.isPending || note.trim().length < 3}
        className="rounded-full border border-white/20 px-4 py-2"
      >
        {mutation.isPending ? "Saving review…" : "Save document review"}
      </button>
    </form>
  );
}
