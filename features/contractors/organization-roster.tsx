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
  availabilityLabel,
  contractorPagePath,
  contractorRequest,
  contractorSchema,
  contractorWrite,
  rosterPageSchema,
  type Contractor,
} from "./api";
const fieldClass =
  "mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-2";
export default function OrganizationRoster() {
  const query = useInfiniteQuery({
    queryKey: ["contractor-roster"],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      contractorRequest(
        contractorPagePath("contractors", pageParam),
        rosterPageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section
      aria-label="Organization contractor roster"
      className="space-y-5 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Internal contractor roster</>}
      />
      <p className="text-sm text-white/65">
        Organization administrators record these entries. Availability is
        self-reported; internal review is an operator check of this record, not
        professional credential verification. No dispatch, reservation,
        invitation or contractor confirmation is sent.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        className="underline"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Refresh roster
      </Button>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading private roster…
        </p>
      ) : query.isError && !query.data ? (
        <p role="alert" className="workspace-state">
          {query.error.message} Roster management requires organization project
          administration.
        </p>
      ) : (
        <>
          <RosterForm />
          <p className="text-sm text-white/60">
            Contacts and operator notes are private to organization roster
            administrators.
          </p>
          {rows.length === 0 ? (
            <p>No contractor records have been added.</p>
          ) : (
            rows.map((row) => <RosterRow key={row.id} row={row} />)
          )}
        </>
      )}
      {query.isRefetchError && (
        <p role="alert" className="workspace-state">
          {query.error.message} Loaded records are retained; retry refreshing
          the roster.
        </p>
      )}
      {query.isFetchNextPageError && (
        <p role="alert" className="workspace-state">
          {query.error.message} Existing records are retained.
        </p>
      )}
      {query.hasNextPage && (
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
          className="underline"
        >
          Load older roster records
        </Button>
      )}
    </section>
  );
}
function RosterForm({
  row,
  onDone,
}: {
  row?: Contractor;
  onDone?: () => void;
}) {
  const client = useQueryClient();
  const key = useRef<string | null>(null);
  const [name, setName] = useState(row?.name ?? "");
  const [trade, setTrade] = useState(row?.trade ?? "");
  const [city, setCity] = useState(row?.city ?? "");
  const [contact, setContact] = useState(row?.contactDetails ?? "");
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [availability, setAvailability] = useState(
    row?.availability ?? "UNKNOWN",
  );
  const [status, setStatus] = useState(row?.status ?? "ACTIVE");
  const mutation = useMutation({
    mutationFn: () => {
      key.current ??= crypto.randomUUID();
      const data = {
        name: name.trim(),
        trade: trade.trim(),
        city: city.trim(),
        contactDetails: contact.trim(),
        notes: notes.trim(),
        availability,
        ...(row
          ? { expectedRevision: row.revision, status }
          : { requestKey: key.current }),
      };
      return contractorWrite(
        row ? `contractors/${encodeURIComponent(row.id)}` : "contractors",
        contractorSchema,
        data,
        row ? "PATCH" : "POST",
      );
    },
    onSuccess: () => {
      key.current = null;
      if (!row) {
        setName("");
        setTrade("");
        setCity("");
        setContact("");
        setNotes("");
        setAvailability("UNKNOWN");
      }
      void client.invalidateQueries({ queryKey: ["contractor-roster"] });
      void client.invalidateQueries({ queryKey: ["contractor-options"] });
      onDone?.();
    },
  });
  return (
    <form
      aria-label={row ? "Edit contractor record" : "Add contractor record"}
      className="grid gap-4 rounded-xl border border-white/15 p-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
      onChange={() => {
        key.current = null;
      }}
    >
      <label>
        Contractor name
        <input
          required
          maxLength={160}
          className={fieldClass}
          value={name}
          disabled={mutation.isPending}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Trade
        <input
          required
          maxLength={120}
          className={fieldClass}
          value={trade}
          disabled={mutation.isPending}
          onChange={(e) => setTrade(e.target.value)}
        />
      </label>
      <label>
        City
        <input
          required
          maxLength={120}
          className={fieldClass}
          value={city}
          disabled={mutation.isPending}
          onChange={(e) => setCity(e.target.value)}
        />
      </label>
      <label>
        Private contact details
        <input
          maxLength={300}
          className={fieldClass}
          value={contact}
          disabled={mutation.isPending}
          onChange={(e) => setContact(e.target.value)}
        />
      </label>
      <label>
        Reported availability
        <select
          className={fieldClass}
          value={availability}
          disabled={mutation.isPending}
          onChange={(e) =>
            setAvailability(e.target.value as Contractor["availability"])
          }
        >
          <option value="UNKNOWN">Unknown</option>
          <option value="AVAILABLE">Self-reported available</option>
          <option value="UNAVAILABLE">Self-reported unavailable</option>
        </select>
      </label>
      {row && (
        <label>
          Roster state
          <select
            className={fieldClass}
            value={status}
            disabled={mutation.isPending}
            onChange={(e) => setStatus(e.target.value as Contractor["status"])}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
      )}
      <label className="sm:col-span-2">
        Private operator notes
        <textarea
          maxLength={2000}
          className={fieldClass}
          value={notes}
          disabled={mutation.isPending}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      {row && (
        <p className="text-sm text-white/60 sm:col-span-2">
          Changing name, trade, city or contact details requires a fresh
          internal review.
        </p>
      )}
      {mutation.isError && (
        <p role="alert" className="workspace-state sm:col-span-2">
          {mutation.error.message} Your edits are retained. Refresh to check
          saved work before retrying; unchanged creation retries reuse the same
          request key.
        </p>
      )}
      <div className="flex gap-4 sm:col-span-2">
        <Button
          dark
          variant="primary"
          disabled={
            mutation.isPending || !name.trim() || !trade.trim() || !city.trim()
          }
          className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black"
        >
          {mutation.isPending
            ? "Saving…"
            : row
              ? "Save contractor record"
              : "Add contractor record"}
        </Button>
        {row && (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={mutation.isPending}
            onClick={onDone}
          >
            Cancel edit
          </Button>
        )}
      </div>
    </form>
  );
}
function RosterRow({ row }: { row: Contractor }) {
  const [editing, setEditing] = useState<Contractor | null>(null);
  const [reviewing, setReviewing] = useState<Contractor | null>(null);
  return (
    <article
      aria-label={`${row.name} roster record`}
      className="space-y-3 rounded-xl border border-white/15 p-4"
    >
      <h2 className="text-lg font-semibold">{row.name}</h2>
      <p>
        {row.trade} · {row.city} ·{" "}
        {row.status === "ACTIVE" ? "Active" : "Inactive"}
      </p>
      <p>
        {availabilityLabel(row.availability)} ·{" "}
        {row.internalReview === "REVIEWED"
          ? "Internal record review completed"
          : "Internal review not recorded"}{" "}
        · Revision {row.revision}
      </p>
      {row.contactDetails && (
        <p className="break-words">Private contact: {row.contactDetails}</p>
      )}
      {row.notes && (
        <p className="whitespace-pre-wrap">Operator notes: {row.notes}</p>
      )}
      {row.reviewNote && (
        <p className="whitespace-pre-wrap">
          Internal review note: {row.reviewNote}
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          onClick={() => {
            setEditing(row);
            setReviewing(null);
          }}
        >
          Edit roster record
        </Button>
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          onClick={() => {
            setReviewing(row);
            setEditing(null);
          }}
        >
          Record internal review
        </Button>
      </div>
      {editing && (
        <RosterForm
          key={`${editing.id}:${editing.revision}`}
          row={editing}
          onDone={() => setEditing(null)}
        />
      )}
      {reviewing && (
        <InternalReview row={reviewing} onDone={() => setReviewing(null)} />
      )}
    </article>
  );
}
function InternalReview({
  row,
  onDone,
}: {
  row: Contractor;
  onDone: () => void;
}) {
  const client = useQueryClient();
  const [note, setNote] = useState("");
  const [review, setReview] = useState("REVIEWED");
  const mutation = useMutation({
    mutationFn: () =>
      contractorWrite(
        `contractors/${encodeURIComponent(row.id)}`,
        contractorSchema,
        {
          expectedRevision: row.revision,
          internalReview: review,
          reviewNote: note.trim(),
        },
        "PATCH",
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["contractor-roster"] });
      void client.invalidateQueries({ queryKey: ["contractor-options"] });
      onDone();
    },
  });
  return (
    <form
      aria-label={`Internal review for ${row.name}`}
      className="space-y-3 border-t border-white/15 pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <p className="text-sm text-white/65">
        This records an internal operator review only. Professional credentials
        and contractor confirmation remain unverified.
      </p>
      <label>
        Internal review state
        <select
          className={fieldClass}
          value={review}
          disabled={mutation.isPending}
          onChange={(e) => setReview(e.target.value)}
        >
          <option value="REVIEWED">Internal record reviewed</option>
          <option value="NOT_REVIEWED">Review withdrawn / not recorded</option>
        </select>
      </label>
      <label>
        Internal review note
        <textarea
          required
          minLength={3}
          maxLength={2000}
          className={fieldClass}
          value={note}
          disabled={mutation.isPending}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {mutation.isError && (
        <p role="alert" className="workspace-state">
          {mutation.error.message} Your note is retained.
        </p>
      )}
      <div className="flex gap-4">
        <Button
          dark
          variant="primary"
          disabled={mutation.isPending || note.trim().length < 3}
          className="rounded-full border border-white/20 px-4 py-2"
        >
          Save internal review
        </Button>
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={mutation.isPending}
          onClick={onDone}
        >
          Cancel review
        </Button>
      </div>
    </form>
  );
}
