"use client";
import { TabSection } from "@/components/ui/section-panel";
import { FileText as DocumentIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS, hasPermission, toProjectAccess } from "@/lib/permissions";
import {
  documentDownloadPath,
  documentRequest,
  documentSchema,
  documentPageSchema,
  documentPageSuffix,
  type ProjectDocument,
} from "./api";

export default function ProjectDocuments({ projectId }: { projectId: string }) {
  return <ProjectDocumentLibrary key={projectId} projectId={projectId} />;
}
function ProjectDocumentLibrary({ projectId }: { projectId: string }) {
  const enclosingContext = useOptionalProjectAccess();
  const context =
    enclosingContext?.projectId === projectId ? enclosingContext : null;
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
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [history, setHistory] = useState<{ id: string; title: string } | null>(
    null,
  );
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    groupId: "",
  });
  const query = useInfiniteQuery({
    queryKey: ["documents", projectId, filters],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      documentRequest(
        projectId,
        documentPageSuffix(filters, pageParam),
        documentPageSchema,
      ),
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    enabled: canRead,
    retry: false,
  });
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const [replacement, setReplacement] = useState<ProjectDocument | null>(null);
  if (!context && access.isPending)
    return (
      <p role="status" className="workspace-state">
        Checking document access…
      </p>
    );
  if (!context && access.isError)
    return (
      <p role="alert" className="workspace-state">
        {access.error.message}{" "}
        <Button
          dark
          variant="secondary"
          onClick={() => void access.refetch()}
          className="underline"
        >
          Retry access
        </Button>
      </p>
    );
  if (!canRead)
    return (
      <p className="workspace-state">
        Document access is unavailable for this project.
      </p>
    );
  return (
    <TabSection
      aria-label="Project documents"
      title="Project documents"
      icon={<DocumentIcon className="size-4" strokeWidth={1.75} />}
      action={
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="rounded-full border border-white/20 px-4 py-2"
        >
          Refresh library
        </Button>
      }
      className="feature-workspace"
    >
      <div className="space-y-5 px-4 pb-4 sm:px-5 sm:pb-5">
        <p className="text-sm text-white/65">
          PDF, PNG and JPEG files up to 5 MiB. Versions and completed reviews
          remain in history. Upload a new version to request a fresh review.
        </p>
        <form
          aria-label="Filter document history"
          className="flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setFilters({
              search: search.trim(),
              status,
              groupId: history?.id ?? "",
            });
          }}
        >
          <label className="text-sm">
            Search title or filename
            <input
              value={search}
              maxLength={200}
              onChange={(event) => setSearch(event.target.value)}
              className="mt-1 block rounded-lg border border-white/20 bg-black/30 p-2"
            />
          </label>
          <label className="text-sm">
            Document review status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1 block rounded-lg border border-white/20 bg-black/30 p-2"
            >
              <option value="">All review statuses</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
          </label>
          <Button
            dark
            variant="primary"
            type="submit"
            className="rounded-full border border-white/20 px-4 py-2"
          >
            Apply document filters
          </Button>
          {(filters.search || filters.status || history) && (
            <Button
              dark
              variant="secondary"
              type="button"
              className="underline"
              onClick={() => {
                setSearch("");
                setStatus("");
                setHistory(null);
                setFilters({ search: "", status: "", groupId: "" });
              }}
            >
              Show all documents
            </Button>
          )}
        </form>
        {history && (
          <p role="status" className="workspace-state text-sm">
            Version history for {history.title}
          </p>
        )}
        {query.data && (
          <p className="text-sm text-white/65">
            {query.data.pages[0].total} document versions match · {rows.length}{" "}
            loaded
          </p>
        )}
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
          <p role="status" className="workspace-state">
            Loading documents…
          </p>
        ) : query.isError && !query.data ? (
          <p role="alert" className="workspace-state">
            {query.error.message}
          </p>
        ) : rows.length === 0 ? (
          <p className="workspace-empty">
            {filters.search || filters.status || history
              ? "No document versions match these filters."
              : "No documents have been uploaded."}
          </p>
        ) : (
          <div className="space-y-4">
            {rows.map((row) => (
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
                  {!row.isLatest ? " · Previous version" : " · Latest version"}
                </p>
                {row.reviewNote && (
                  <p className="text-sm">Review: {row.reviewNote}</p>
                )}
                <div className="flex flex-wrap gap-4 text-sm">
                  {documentDownloadPath(projectId, row) && (
                    <Button asChild dark variant="secondary">
                      <a href={documentDownloadPath(projectId, row)!} download>
                        Download {row.filename}
                      </a>
                    </Button>
                  )}
                  {hasPermission(permissions, PERMISSIONS.projectEdit) &&
                    row.isLatest && (
                      <Button
                        dark
                        variant="secondary"
                        type="button"
                        className="underline"
                        onClick={() => setReplacement(row)}
                      >
                        Upload new version
                      </Button>
                    )}
                  {!history && (
                    <Button
                      dark
                      variant="secondary"
                      type="button"
                      className="underline"
                      onClick={() => {
                        setSearch("");
                        setStatus("");
                        setHistory({ id: row.groupId, title: row.title });
                        setFilters({
                          search: "",
                          status: "",
                          groupId: row.groupId,
                        });
                      }}
                    >
                      View version history
                    </Button>
                  )}
                </div>
                {hasPermission(permissions, PERMISSIONS.documentApprove) &&
                  row.status === "Pending" &&
                  row.isLatest && (
                    <ReviewForm projectId={projectId} document={row} />
                  )}
              </article>
            ))}
          </div>
        )}
        {query.isRefetchError && (
          <p role="alert" className="workspace-state">
            {query.error.message} Loaded history is retained; retry refreshing
            the library.
          </p>
        )}
        {query.isFetchNextPageError && (
          <p role="alert" className="workspace-state">
            {query.error.message} Loaded history is retained; retry loading
            older versions.
          </p>
        )}
        {query.hasNextPage && (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
            className="rounded-full border border-white/20 px-4 py-2"
          >
            {query.isFetchingNextPage
              ? "Loading older versions…"
              : "Load older document versions"}
          </Button>
        )}
      </div>
    </TabSection>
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
      void client.invalidateQueries({ queryKey: ["document-overview"] });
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
      {mutation.isError && (
        <p role="alert" className="workspace-state">
          {mutation.error?.message} Refresh the library if the response was
          interrupted; retrying unchanged input reuses the upload key.
        </p>
      )}
      <div className="flex gap-3">
        <Button
          dark
          variant="primary"
          disabled={mutation.isPending}
          className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black"
        >
          {mutation.isPending ? "Uploading…" : "Upload document"}
        </Button>
        {replacement && (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={mutation.isPending}
            onClick={onCancel}
          >
            Cancel new version
          </Button>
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
      void client.invalidateQueries({ queryKey: ["document-overview"] });
      void client.invalidateQueries({ queryKey: ["notifications"] });
      void client.invalidateQueries({ queryKey: ["notification-pages"] });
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
      {mutation.isError && (
        <p role="alert" className="workspace-state">
          {mutation.error.message}
        </p>
      )}
      <Button
        dark
        variant="primary"
        disabled={mutation.isPending || note.trim().length < 3}
        className="rounded-full border border-white/20 px-4 py-2"
      >
        {mutation.isPending ? "Saving review…" : "Save document review"}
      </Button>
    </form>
  );
}
