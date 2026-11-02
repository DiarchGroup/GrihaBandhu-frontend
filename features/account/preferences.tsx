"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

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
  if (!subject)
    return <p className="workspace-state">Account access is unavailable.</p>;
  return (
    <section
      aria-label="Account preferences"
      className="space-y-6 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Notification and privacy preferences</>}
      />
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading preferences…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}{" "}
          <Button
            dark
            variant="secondary"
            onClick={() => void query.refetch()}
            className="underline"
          >
            Retry preferences
          </Button>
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
            <p role="alert" className="workspace-state">
              {save.error.message} Your edits are retained.
            </p>
          )}
          <Button
            dark
            variant="primary"
            disabled={save.isPending || !dirty}
            className="rounded-full bg-[#C9A24D] px-5 py-2 font-semibold text-black"
          >
            {save.isPending ? "Saving…" : "Save account preferences"}
          </Button>
        </form>
      )}
      <p role="status" className="workspace-state">
        {notice}
      </p>
      <section className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-5 feature-workspace">
        <h2 className="text-lg font-semibold">Your account data</h2>
        <p className="text-sm text-white/65">
          Download your profile, preferences, notification history, optional
          activity records and erasure-review requests. The export excludes
          shared project files, financial and audit records. Changes or clearing
          history during the download may be reflected. Retry an interrupted
          download.
        </p>
        <Button asChild dark variant="secondary">
          <a href="/api/v1/account/export" download="grihabandhu-account.json">
            Download account data
          </a>
        </Button>
      </section>
      <section className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-5 feature-workspace">
        <h2 className="text-lg font-semibold">
          Clear optional activity history
        </h2>
        <p className="text-sm text-white/65">
          This removes your optional activity sessions and events. Account,
          project, financial and audit records remain.
        </p>
        {confirm ? (
          <div className="flex flex-wrap gap-4">
            <Button
              dark
              variant="destructive"
              type="button"
              disabled={clear.isPending}
              onClick={() => clear.mutate()}
              className="rounded-full border border-red-400/50 px-4 py-2"
            >
              {clear.isPending ? "Clearing…" : "Confirm clear activity"}
            </Button>
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={clear.isPending}
              onClick={() => setConfirm(false)}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            dark
            variant="secondary"
            type="button"
            onClick={() => setConfirm(true)}
            className="underline"
          >
            Clear my activity history
          </Button>
        )}
        {clear.isError && (
          <p role="alert" className="workspace-state">
            {clear.error.message}
          </p>
        )}
      </section>
      <ErasureRequests />
    </section>
  );
}
