"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { userActionTracker } from "@/lib/client/user-action";
import { useAccountSubject } from "./account-scope";
import ErasureRequests from "./erasure-requests";
import { accountRequest, preferencesSchema } from "./api";
export default function AccountPreferences() {
  const subject = useAccountSubject();
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const client = useQueryClient();
  const [notifications, setNotifications] = useState(true);
  const [analytics, setAnalytics] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(false);
  const query = useQuery({
    queryKey: ["account-preferences", subject],
    queryFn: () => accountRequest("account/preferences", preferencesSchema),
    enabled: !!subject,
    retry: false,
  });
  useEffect(() => {
    if (query.data && !dirty) {
      setNotifications(query.data.inAppNotifications);
      setAnalytics(query.data.analyticsEnabled);
    }
  }, [query.data, dirty]);
  const save = useMutation({
    mutationFn: () =>
      accountRequest("account/preferences", preferencesSchema, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          inAppNotifications: notifications,
          analyticsEnabled: analytics,
        }),
      }),
    onSuccess: (value) => {
      if (!active.current) return;
      client.setQueryData(["account-preferences", subject], value);
      setDirty(false);
      setNotice("Account preferences saved.");
      window.dispatchEvent(
        new CustomEvent("account-preferences-changed", { detail: value }),
      );
    },
  });
  const clear = useMutation({
    mutationFn: () =>
      accountRequest(
        "account/activity",
        z.object({
          deletedEvents: z.number().int(),
          deletedSessions: z.number().int(),
        }),
        { method: "DELETE" },
      ),
    onSuccess: (result) => {
      if (!active.current) return;
      userActionTracker.reset();
      userActionTracker.setTrackingEnabled(
        query.data?.analyticsEnabled === true,
      );
      setConfirm(false);
      setNotice(
        `Cleared ${result.deletedEvents} activity events and ${result.deletedSessions} activity sessions.`,
      );
    },
  });
  if (!subject) return <p>Account access is unavailable.</p>;
  return (
    <section aria-label="Account preferences" className="space-y-6 text-white">
      <h1 className="text-2xl font-semibold">
        Notification and privacy preferences
      </h1>
      {query.isPending ? (
        <p role="status">Loading preferences…</p>
      ) : query.isError ? (
        <p role="alert">
          {query.error.message}{" "}
          <button onClick={() => void query.refetch()} className="underline">
            Retry preferences
          </button>
        </p>
      ) : (
        <form
          className="space-y-4 rounded-xl border border-white/15 bg-[#131211] p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!save.isPending) {
              setNotice("");
              save.mutate();
            }
          }}
        >
          <label className="flex gap-3">
            <input
              type="checkbox"
              checked={notifications}
              disabled={save.isPending}
              onChange={(e) => {
                setNotifications(e.target.checked);
                setDirty(true);
              }}
            />
            Receive new in-app document and planner notifications
          </label>
          <label className="flex gap-3">
            <input
              type="checkbox"
              checked={analytics}
              disabled={save.isPending}
              onChange={(e) => {
                setAnalytics(e.target.checked);
                setDirty(true);
              }}
            />
            Allow optional account activity logging and configured account
            analytics
          </label>
          <p className="text-sm text-white/65">
            Turning activity logging off stops new optional account activity
            records and ends active activity sessions. Existing project,
            financial and audit records are retained.
          </p>
          {save.isError && (
            <p role="alert">{save.error.message} Your edits are retained.</p>
          )}
          <button
            disabled={save.isPending || !dirty}
            className="rounded-full bg-[#C9A24D] px-5 py-2 font-semibold text-black"
          >
            {save.isPending ? "Saving…" : "Save account preferences"}
          </button>
        </form>
      )}
      <p role="status">{notice}</p>
      <section className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-5">
        <h2 className="text-lg font-semibold">Your account data</h2>
        <p className="text-sm text-white/65">
          Download your profile, preferences, notification history, optional
          activity records and erasure-review requests. The export excludes
          shared project files, financial and audit records. Changes or clearing
          history during the download may be reflected. Retry an interrupted
          download.
        </p>
        <a
          className="inline-block underline"
          href="/api/v1/account/export"
          download="grihabandhu-account.json"
        >
          Download account data
        </a>
      </section>
      <section className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-5">
        <h2 className="text-lg font-semibold">
          Clear optional activity history
        </h2>
        <p className="text-sm text-white/65">
          This removes your optional activity sessions and events. Account,
          project, financial and audit records remain.
        </p>
        {confirm ? (
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              disabled={clear.isPending}
              onClick={() => clear.mutate()}
              className="rounded-full border border-red-400/50 px-4 py-2"
            >
              {clear.isPending ? "Clearing…" : "Confirm clear activity"}
            </button>
            <button
              type="button"
              disabled={clear.isPending}
              onClick={() => setConfirm(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className="underline"
          >
            Clear my activity history
          </button>
        )}
        {clear.isError && <p role="alert">{clear.error.message}</p>}
      </section>
      <ErasureRequests />
    </section>
  );
}
