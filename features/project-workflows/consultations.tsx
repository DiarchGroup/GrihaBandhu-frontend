"use client";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  consultationPageSchema,
  consultationSchema,
  dateTimeInput,
  displayDate,
  isoDate,
  pagePath,
  projectWorkflowPath,
  workflowRequest,
  type Consultation,
} from "./api";
import { buttonClass, Failure, fieldClass, LoadMore, Panel } from "./ui";

export default function Consultations({
  projectId,
  canManage,
}: {
  projectId: string;
  canManage: boolean;
}) {
  const query = useInfiniteQuery({
    queryKey: ["project-consultations", projectId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      workflowRequest(
        pagePath(projectWorkflowPath(projectId, "consultations"), pageParam),
        consultationPageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const records = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <Panel title="Consultations and site assessments">
      <p className="text-sm text-white/65">
        Request a consultation or review manually recorded arrangements and
        outcomes. No calendar invitation, call, email or SMS is sent here.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        className="underline"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Refresh consultations
      </Button>
      <RequestForm projectId={projectId} />
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading consultations…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : records.length === 0 ? (
        <p>No consultations have been recorded.</p>
      ) : null}
      {records.map((row) => (
        <article
          key={row.id}
          aria-label={`Consultation ${row.mode} ${row.status}`}
          className="space-y-3 rounded-xl border border-white/15 p-4"
        >
          <h3 className="font-semibold">
            {row.mode} consultation · {row.status}
          </h3>
          <p className="whitespace-pre-wrap text-sm">{row.note}</p>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-white/60">Preferred time</dt>
              <dd>{displayDate(row.requestedAt)}</dd>
            </div>
            <div>
              <dt className="text-white/60">Recorded scheduled time</dt>
              <dd>
                {displayDate(row.scheduledAt, row.timezone)} · {row.timezone}
                {row.durationMinutes ? ` · ${row.durationMinutes} minutes` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-white/60">Location / meeting details</dt>
              <dd>{row.location || "Not recorded"}</dd>
            </div>
            <div>
              <dt className="text-white/60">Attendance (staff record)</dt>
              <dd>{row.attendance?.replace(/_/g, " ") || "Not recorded"}</dd>
            </div>
          </dl>
          {row.assessment && (
            <section
              aria-label="Recorded site assessment"
              className="space-y-2 text-sm feature-workspace"
            >
              <h4 className="font-semibold">Recorded site assessment</h4>
              {Object.entries(row.assessment)
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <p key={label} className="whitespace-pre-wrap">
                    <span className="text-white/60">{label}: </span>
                    {value}
                  </p>
                ))}
            </section>
          )}
          {canManage && ["REQUESTED", "SCHEDULED"].includes(row.status) && (
            <ManageForm
              key={`${row.id}:${row.revision}`}
              projectId={projectId}
              row={row}
            />
          )}
        </article>
      ))}
      <LoadMore
        hasNext={!!query.hasNextPage}
        pending={query.isFetchingNextPage}
        onLoad={() => void query.fetchNextPage()}
      />
    </Panel>
  );
}
function RequestForm({ projectId }: { projectId: string }) {
  const client = useQueryClient();
  const requestKey = useRef<string | null>(null);
  const [mode, setMode] = useState<Consultation["mode"]>("PHONE");
  const [requested, setRequested] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: () => {
      requestKey.current ??= crypto.randomUUID();
      return workflowRequest(
        projectWorkflowPath(projectId, "consultations"),
        consultationSchema,
        {
          requestKey: requestKey.current,
          mode,
          ...(requested ? { requestedAt: isoDate(requested) } : {}),
          ...(location.trim() ? { location: location.trim() } : {}),
          note: note.trim(),
        },
      );
    },
    onSuccess: () => {
      requestKey.current = null;
      setNote("");
      setRequested("");
      setLocation("");
      setNotice(
        "Consultation request saved. Arrangements still need to be confirmed by the team.",
      );
      void client.invalidateQueries({
        queryKey: ["project-consultations", projectId],
      });
    },
  });
  const changed = () => {
    requestKey.current = null;
    setNotice("");
  };
  return (
    <form
      aria-label="Request consultation"
      className="space-y-4 rounded-xl border border-white/15 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <h3 className="font-semibold">Request a consultation</h3>
      <fieldset
        disabled={mutation.isPending}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label>
          Consultation mode
          <select
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as Consultation["mode"]);
              changed();
            }}
            className={fieldClass}
          >
            <option value="PHONE">Phone</option>
            <option value="VIDEO">Video</option>
            <option value="SITE">Site visit</option>
          </select>
        </label>
        <label>
          Preferred time (UTC, optional)
          <input
            type="datetime-local"
            value={requested}
            onChange={(event) => {
              setRequested(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <label className="sm:col-span-2">
          Location or meeting details (optional)
          <input
            maxLength={500}
            value={location}
            onChange={(event) => {
              setLocation(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <label className="sm:col-span-2">
          Consultation request details
          <textarea
            required
            minLength={3}
            maxLength={4000}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              changed();
            }}
            className={fieldClass}
            rows={3}
          />
        </label>
        <Button
          dark
          variant="primary"
          className={`${buttonClass} justify-self-start`}
        >
          {mutation.isPending ? "Saving request…" : "Save consultation request"}
        </Button>
      </fieldset>
      <Failure error={mutation.error} />
      <p role="status" className="workspace-state text-sm">
        {notice}
      </p>
    </form>
  );
}
function ManageForm({
  projectId,
  row,
}: {
  projectId: string;
  row: Consultation;
}) {
  const client = useQueryClient();
  const [status, setStatus] = useState<Consultation["status"]>(
    row.status === "REQUESTED" ? "SCHEDULED" : "COMPLETED",
  );
  const [scheduled, setScheduled] = useState(dateTimeInput(row.scheduledAt));
  const [timezone, setTimezone] = useState(row.timezone || "UTC");
  const [duration, setDuration] = useState(row.durationMinutes ?? 60);
  const [note, setNote] = useState(row.note);
  const [attendance, setAttendance] = useState<
    NonNullable<Consultation["attendance"]>
  >(row.attendance ?? "NOT_RECORDED");
  const [siteAccess, setSiteAccess] = useState(
    row.assessment?.siteAccess ?? "",
  );
  const [measurements, setMeasurements] = useState(
    row.assessment?.measurements ?? "",
  );
  const [observations, setObservations] = useState(
    row.assessment?.observations ?? "",
  );
  const mutation = useMutation({
    mutationFn: () =>
      workflowRequest(
        projectWorkflowPath(
          projectId,
          `consultations/${encodeURIComponent(row.id)}`,
        ),
        consultationSchema,
        {
          expectedRevision: row.revision,
          status,
          note: note.trim(),
          ...(status === "SCHEDULED"
            ? {
                scheduledAt: isoDate(scheduled),
                timezone: timezone.trim(),
                durationMinutes: duration,
              }
            : {}),
          ...(status === "COMPLETED"
            ? {
                attendance,
                assessment: {
                  siteAccess: siteAccess.trim(),
                  measurements: measurements.trim(),
                  observations: observations.trim(),
                },
              }
            : {}),
        },
        "PATCH",
      ),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["project-consultations", projectId],
      });
    },
  });
  return (
    <details className="rounded-lg border border-white/15 p-3">
      <summary className="cursor-pointer font-semibold">
        Record consultation arrangement or outcome
      </summary>
      <form
        aria-label="Manage consultation"
        className="mt-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!mutation.isPending) mutation.mutate();
        }}
      >
        <p className="text-sm text-white/65">
          These are staff records. Recording an arrangement does not send an
          invitation; recording attendance does not verify it externally.
        </p>
        <fieldset
          disabled={mutation.isPending}
          className="grid gap-3 sm:grid-cols-2"
        >
          <label>
            Recorded consultation status
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as Consultation["status"])
              }
              className={fieldClass}
            >
              <option value="SCHEDULED">Scheduled arrangement</option>
              {row.status === "SCHEDULED" && (
                <option value="COMPLETED">Completed (staff record)</option>
              )}
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
          {status === "SCHEDULED" && (
            <>
              <label>
                Scheduled start time (UTC)
                <input
                  required
                  type="datetime-local"
                  value={scheduled}
                  onChange={(event) => setScheduled(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label>
                Display timezone (IANA)
                <input
                  required
                  maxLength={80}
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label>
                Duration in minutes
                <input
                  required
                  type="number"
                  min={15}
                  max={240}
                  step={1}
                  value={duration}
                  onChange={(event) => setDuration(event.target.valueAsNumber)}
                  className={fieldClass}
                />
              </label>
            </>
          )}
          {status === "COMPLETED" && (
            <>
              <label>
                Recorded attendance
                <select
                  value={attendance}
                  onChange={(event) =>
                    setAttendance(
                      event.target.value as NonNullable<
                        Consultation["attendance"]
                      >,
                    )
                  }
                  className={fieldClass}
                >
                  <option value="NOT_RECORDED">Not recorded</option>
                  <option value="PRESENT">Present (staff record)</option>
                  <option value="ABSENT">Absent (staff record)</option>
                </select>
              </label>
              <label>
                Site access notes
                <textarea
                  maxLength={2000}
                  value={siteAccess}
                  onChange={(event) => setSiteAccess(event.target.value)}
                  className={fieldClass}
                  rows={2}
                />
              </label>
              <label>
                Recorded measurements
                <textarea
                  maxLength={2000}
                  value={measurements}
                  onChange={(event) => setMeasurements(event.target.value)}
                  className={fieldClass}
                  rows={2}
                />
              </label>
              <label>
                Site observations
                <textarea
                  maxLength={2000}
                  value={observations}
                  onChange={(event) => setObservations(event.target.value)}
                  className={fieldClass}
                  rows={2}
                />
              </label>
            </>
          )}
          <label className="sm:col-span-2">
            Arrangement or outcome note
            <textarea
              required
              minLength={3}
              maxLength={4000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={fieldClass}
              rows={3}
            />
          </label>
          <Button
            dark
            variant="primary"
            className={`${buttonClass} justify-self-start`}
          >
            {mutation.isPending ? "Saving record…" : "Save consultation record"}
          </Button>
        </fieldset>
        <Failure error={mutation.error} />
      </form>
    </details>
  );
}
