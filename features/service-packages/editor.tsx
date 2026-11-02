"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  operatorPackageSchema,
  packagePageSchema,
  packageRequest,
  priceLabel,
  type OperatorPackage,
} from "./api";
const field =
  "mt-1 block w-full rounded-lg border border-white/20 bg-black p-2 text-white";
const button =
  "rounded-full border border-white/25 px-4 py-2 disabled:opacity-50";
type Selection = {
  kind: "new" | "version" | "edit";
  row: OperatorPackage | null;
};
export default function PackageEditor() {
  const client = useQueryClient();
  const [selection, setSelection] = useState<Selection>({
    kind: "new",
    row: null,
  });
  const query = useInfiniteQuery({
    queryKey: ["service-packages", "operator"],
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      packageRequest(
        `/drafts${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ""}`,
        packagePageSchema(operatorPackageSchema),
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const latest = new Map<string, number>();
  for (const row of rows)
    latest.set(
      row.groupId,
      Math.max(latest.get(row.groupId) ?? 0, row.version),
    );
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["service-packages"] });
  };
  return (
    <section
      aria-label="Service package management"
      className="mx-auto w-full max-w-6xl space-y-6 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Service package management</>}
      />
      <p className="max-w-4xl text-sm leading-relaxed text-white/65">
        Create private drafts using actual approved commercial content.
        Publishing requires a platform operator’s explicit confirmation and
        approval reference. Published content is immutable; create a new version
        to change it. No checkout, customer message, reservation or contract is
        created.
      </p>
      <div className="flex gap-4">
        <Button
          dark
          variant="secondary"
          type="button"
          className={button}
          onClick={() => setSelection({ kind: "new", row: null })}
        >
          Start another package draft
        </Button>
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetching}
          className={button}
          onClick={() => void query.refetch()}
        >
          Refresh package versions
        </Button>
      </div>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading package versions…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message} Refresh to retry.
        </p>
      ) : (
        <>
          <PackageForm
            key={`${selection.kind}:${selection.row?.id ?? "new"}`}
            selection={selection}
            onSaved={() => {
              setSelection({ kind: "new", row: null });
              refresh();
            }}
          />
          {rows.length === 0 ? (
            <p>
              No package versions have been created. Drafts are never shown in
              the public catalog.
            </p>
          ) : null}
          <div className="space-y-5">
            {rows.map((row) => (
              <PackageRow
                key={row.id}
                row={row}
                latest={latest.get(row.groupId) === row.version}
                onEdit={() => setSelection({ kind: "edit", row })}
                onVersion={() => setSelection({ kind: "version", row })}
                onSaved={refresh}
              />
            ))}
          </div>
          {query.hasNextPage ? (
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={query.isFetchingNextPage}
              className={button}
              onClick={() => void query.fetchNextPage()}
            >
              Load older versions
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}
function PackageForm({
  selection,
  onSaved,
}: {
  selection: Selection;
  onSaved: () => void;
}) {
  const row = selection.row;
  const editing = selection.kind === "edit";
  const requestKey = useRef<string | null>(null);
  const [title, setTitle] = useState(row?.title ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [scope, setScope] = useState(row?.scopeText ?? "");
  const [exclusions, setExclusions] = useState(row?.exclusionsText ?? "");
  const [terms, setTerms] = useState(row?.termsText ?? "");
  const [quote, setQuote] = useState(row?.priceInr == null);
  const [price, setPrice] = useState(row?.priceInr?.toString() ?? "");
  const mutation = useMutation({
    mutationFn: () => {
      const numericPrice = Number(price);
      const value = quote ? null : numericPrice;
      if (
        !quote &&
        (!price.trim() ||
          !Number.isInteger(numericPrice) ||
          numericPrice < 0 ||
          numericPrice > 2147483647)
      )
        throw new Error(
          "Enter a whole INR price between zero and 2147483647, or select quote-only.",
        );
      requestKey.current ??= crypto.randomUUID();
      return packageRequest(
        editing ? `/drafts/${encodeURIComponent(row!.id)}` : "/drafts",
        operatorPackageSchema,
        {
          title: title.trim(),
          description: description.trim(),
          scopeText: scope.trim(),
          exclusionsText: exclusions.trim(),
          termsText: terms.trim(),
          priceInr: value,
          ...(editing
            ? { expectedRevision: row!.revision }
            : {
                requestKey: requestKey.current,
                ...(selection.kind === "version"
                  ? { supersedesId: row!.id }
                  : {}),
              }),
        },
        editing ? "PATCH" : "POST",
      );
    },
    onSuccess: () => {
      requestKey.current = null;
      setTitle("");
      setDescription("");
      setScope("");
      setExclusions("");
      setTerms("");
      setQuote(true);
      setPrice("");
      onSaved();
    },
  });
  const changed = () => {
    requestKey.current = null;
    mutation.reset();
  };
  return (
    <form
      aria-label={editing ? "Edit package draft" : "Create package draft"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
      className="space-y-4 rounded-2xl border border-white/15 bg-[#111010] p-5"
    >
      <h2 className="text-xl font-semibold">
        {editing
          ? `Edit ${row!.title} draft`
          : selection.kind === "version"
            ? `New version of ${row!.title}`
            : "Create a private package draft"}
      </h2>
      <fieldset
        disabled={mutation.isPending}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label>
          Package title
          <input
            required
            minLength={3}
            maxLength={200}
            className={field}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              changed();
            }}
          />
        </label>
        <label>
          Package description
          <textarea
            required
            minLength={3}
            maxLength={2000}
            rows={2}
            className={field}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              changed();
            }}
          />
        </label>
        <label className="sm:col-span-2">
          Included scope
          <textarea
            required
            minLength={3}
            maxLength={10000}
            rows={3}
            className={field}
            value={scope}
            onChange={(event) => {
              setScope(event.target.value);
              changed();
            }}
          />
        </label>
        <label className="sm:col-span-2">
          Exclusions
          <textarea
            maxLength={5000}
            rows={2}
            className={field}
            value={exclusions}
            onChange={(event) => {
              setExclusions(event.target.value);
              changed();
            }}
          />
        </label>
        <label className="sm:col-span-2">
          Commercial terms
          <textarea
            required
            minLength={10}
            maxLength={10000}
            rows={3}
            className={field}
            value={terms}
            onChange={(event) => {
              setTerms(event.target.value);
              changed();
            }}
          />
        </label>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={quote}
            onChange={(event) => {
              setQuote(event.target.checked);
              changed();
            }}
          />
          Quote-only package
        </label>
        {!quote ? (
          <label>
            Whole INR price
            <input
              required
              type="number"
              min={0}
              max={2147483647}
              step={1}
              className={field}
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                changed();
              }}
            />
          </label>
        ) : null}
      </fieldset>
      {mutation.isError ? (
        <p role="alert" className="workspace-state">
          {mutation.error.message} Your edits are retained. Refresh versions to
          check saved work after an interrupted response.
        </p>
      ) : null}
      <Button
        dark
        variant="primary"
        disabled={mutation.isPending}
        className="rounded-full bg-[#C9A24D] px-5 py-2 font-semibold text-black disabled:opacity-50"
      >
        {mutation.isPending
          ? "Saving…"
          : editing
            ? "Save draft changes"
            : "Save private draft"}
      </Button>
    </form>
  );
}
function PackageRow({
  row,
  latest,
  onEdit,
  onVersion,
  onSaved,
}: {
  row: OperatorPackage;
  latest: boolean;
  onEdit: () => void;
  onVersion: () => void;
  onSaved: () => void;
}) {
  const [approvalNote, setApprovalNote] = useState("");
  const [approved, setApproved] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiveNote, setArchiveNote] = useState("");
  const publish = useMutation({
    mutationFn: () =>
      packageRequest(
        `/drafts/${encodeURIComponent(row.id)}/publish`,
        operatorPackageSchema,
        {
          expectedRevision: row.revision,
          approvalNote: approvalNote.trim(),
          approvedForPublication: approved,
        },
      ),
    onSuccess: () => {
      setApprovalNote("");
      setApproved(false);
      onSaved();
    },
  });
  const archive = useMutation({
    mutationFn: () =>
      packageRequest(
        `/drafts/${encodeURIComponent(row.id)}/archive`,
        operatorPackageSchema,
        { expectedRevision: row.revision, note: archiveNote.trim() },
      ),
    onSuccess: () => {
      setConfirmArchive(false);
      setArchiveNote("");
      onSaved();
    },
  });
  const busy = publish.isPending || archive.isPending;
  return (
    <article
      aria-label={`${row.title} version ${row.version}`}
      className="space-y-4 rounded-xl border border-white/15 p-5"
    >
      <div className="flex flex-wrap justify-between gap-3">
        <h2 className="text-xl font-semibold">
          {row.title} · Version {row.version}
        </h2>
        <span>
          {row.status} · Revision {row.revision}
        </span>
      </div>
      <p>{priceLabel(row.priceInr)}</p>
      <p className="whitespace-pre-wrap text-sm text-white/70">
        {row.description}
      </p>
      <details>
        <summary className="cursor-pointer underline">
          Review scope, exclusions and terms
        </summary>
        <dl className="mt-3 space-y-3 whitespace-pre-wrap text-sm">
          <div>
            <dt className="font-semibold">Scope</dt>
            <dd>{row.scopeText}</dd>
          </div>
          <div>
            <dt className="font-semibold">Exclusions</dt>
            <dd>{row.exclusionsText || "None separately recorded"}</dd>
          </div>
          <div>
            <dt className="font-semibold">Terms</dt>
            <dd>{row.termsText}</dd>
          </div>
        </dl>
      </details>
      {row.approvalNote ? (
        <p className="text-sm">
          Publication approval reference: {row.approvalNote}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        {row.status === "DRAFT" ? (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={busy}
            className={button}
            onClick={onEdit}
          >
            Edit private draft
          </Button>
        ) : null}
        {latest && row.status !== "DRAFT" ? (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={busy}
            className={button}
            onClick={onVersion}
          >
            Create new version
          </Button>
        ) : null}
        {row.status !== "ARCHIVED" && !confirmArchive ? (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={busy}
            className={button}
            onClick={() => setConfirmArchive(true)}
          >
            Archive version
          </Button>
        ) : null}
      </div>
      {row.status === "DRAFT" && latest ? (
        <form
          aria-label={`Publish ${row.title} version ${row.version}`}
          className="space-y-3 rounded-xl border border-amber-400/30 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) publish.mutate();
          }}
        >
          <label className="block">
            Approval reference or review evidence
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={2}
              disabled={busy}
              className={field}
              value={approvalNote}
              onChange={(event) => setApprovalNote(event.target.value)}
            />
          </label>
          <label className="flex gap-3">
            <input
              type="checkbox"
              required
              disabled={busy}
              checked={approved}
              onChange={(event) => setApproved(event.target.checked)}
            />
            I confirm that an authorized operator approved this scope,
            exclusions, pricing and commercial terms for public publication.
          </label>
          <p className="text-sm text-white/65">
            Publishing makes this version visible in the public catalog and
            archives the previous published version. It does not start checkout
            or contact customers.
          </p>
          <Button
            dark
            variant="primary"
            disabled={busy || !approved || approvalNote.trim().length < 10}
            className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black disabled:opacity-50"
          >
            {publish.isPending ? "Publishing…" : "Publish approved package"}
          </Button>
          {publish.isError ? (
            <p role="alert" className="workspace-state">
              {publish.error.message} Approval input is retained; refresh before
              retrying a stale revision.
            </p>
          ) : null}
        </form>
      ) : null}
      {confirmArchive ? (
        <form
          aria-label={`Archive ${row.title} version ${row.version}`}
          className="space-y-3 border-t border-white/15 pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) archive.mutate();
          }}
        >
          <label className="block">
            Archive reason
            <input
              required
              minLength={3}
              maxLength={2000}
              className={field}
              disabled={busy}
              value={archiveNote}
              onChange={(event) => setArchiveNote(event.target.value)}
            />
          </label>
          <div className="flex gap-3">
            <Button dark variant="primary" disabled={busy} className={button}>
              Confirm archive version
            </Button>
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={busy}
              onClick={() => setConfirmArchive(false)}
            >
              Cancel archive
            </Button>
          </div>
          {archive.isError ? (
            <p role="alert" className="workspace-state">
              {archive.error.message}
            </p>
          ) : null}
        </form>
      ) : null}
    </article>
  );
}
