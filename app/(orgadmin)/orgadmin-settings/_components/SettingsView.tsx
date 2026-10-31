"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { organizationSettings } from "@/lib/client/organization-settings";

export default function SettingsView({
  orgName,
}: {
  fullName: string;
  email: string;
  phone: string;
  orgName: string;
}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["organization-settings"],
    queryFn: () => organizationSettings(),
    retry: false,
  });
  const [state, setState] = useState("");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (query.data && !dirty) setState(query.data.state ?? "");
  }, [query.data, dirty]);
  const mutation = useMutation({
    mutationFn: organizationSettings,
    onSuccess: (saved) => {
      queryClient.setQueryData(["organization-settings"], saved);
      setState(saved.state ?? "");
      setDirty(false);
      setNotice("Organization state saved.");
    },
  });

  return (
    <section
      className="max-w-2xl space-y-5 rounded-2xl border border-white/10 bg-[#131211] p-5 text-white sm:p-8"
      aria-label="Organization settings"
    >
      <h1 className="text-2xl font-semibold">Organization settings</h1>
      <p className="text-sm text-white/70">{query.data?.name ?? orgName}</p>
      <p className="text-sm text-white/70">
        Your registered state is compared with the project site state when
        calculating the GST split on BOQs and estimates.
      </p>
      {query.isPending ? (
        <p role="status">Loading organization settings…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>{query.error.message}</p>
          <button
            type="button"
            className="mt-3 underline"
            onClick={() => void query.refetch()}
          >
            Retry settings
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!state.trim() || mutation.isPending) return;
            setNotice("");
            mutation.mutate(state.trim());
          }}
        >
          <label className="block text-sm">
            Registered state
            <input
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setDirty(true);
                setNotice("");
              }}
              required
              maxLength={100}
              disabled={mutation.isPending}
              autoComplete="address-level1"
              className="mt-2 block w-full rounded-xl border border-white/20 bg-black/20 p-3"
            />
          </label>
          {!query.data?.state && (
            <p className="text-sm text-white/65">
              No registered state has been saved.
            </p>
          )}
          {mutation.isError && (
            <p role="alert">
              {mutation.error.message} Your edits are retained. Refresh settings
              to check whether the save completed before retrying.
            </p>
          )}
          <p role="status">{notice}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={
                mutation.isPending ||
                !state.trim() ||
                state.trim() === query.data?.state
              }
              className="rounded-full bg-[#C9A24D] px-5 py-2 font-semibold text-black disabled:opacity-50"
            >
              {mutation.isPending ? "Saving…" : "Save state"}
            </button>
            <button
              type="button"
              disabled={mutation.isPending || query.isFetching}
              onClick={() => {
                mutation.reset();
                setNotice("");
                void query.refetch().then((result) => {
                  if (result.data) {
                    setState(result.data.state ?? "");
                    setDirty(false);
                  }
                });
              }}
              className="rounded-full border border-white/20 px-5 py-2 disabled:opacity-50"
            >
              Refresh settings
            </button>
          </div>
        </form>
      )}
      <p className="text-sm text-white/65">
        Organization name is managed through your identity provider. In-app
        notifications and privacy controls are available in account preferences.
        Email and SMS delivery are not enabled.
      </p>
      <Link href="/account-operations" className="mr-5 inline-block underline">
        Operational readiness
      </Link>
      <Link href="/account-preferences" className="mr-5 inline-block underline">
        Account preferences
      </Link>
      <Link href="/orgadmin-profile" className="inline-block underline">
        Account profile
      </Link>
    </section>
  );
}
