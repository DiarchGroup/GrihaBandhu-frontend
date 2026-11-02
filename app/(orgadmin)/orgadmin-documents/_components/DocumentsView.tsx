"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
const rowsSchema = z.array(
  z.object({
    projectId: z.string(),
    projectName: z.string(),
    customerName: z.string(),
    total: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    approved: z.number().int().nonnegative(),
    rejected: z.number().int().nonnegative(),
  }),
);
export default function DocumentsView(_props: {
  myOrgId: string | null;
  orgName: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = useQuery({
    queryKey: ["document-overview"],
    queryFn: async () => {
      const response = await fetchWithSessionRetry("/api/v1/documents", {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error(`Couldn't load document counts (${response.status})`);
      return rowsSchema.parse(await response.json());
    },
    retry: false,
  });
  const rows = query.data?.filter(
    (row) =>
      `${row.projectName} ${row.customerName}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!status || row[status as "pending" | "approved" | "rejected"] > 0),
  );
  return (
    <section
      aria-label="Organization documents"
      className="space-y-5 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Documents</>}
      />
      <div className="flex flex-wrap gap-3">
        <label>
          Search projects
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ml-2 rounded border border-white/20 bg-black p-2"
          />
        </label>
        <label>
          Review status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="ml-2 rounded border border-white/20 bg-black p-2"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        <Button
          dark
          variant="secondary"
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="underline"
        >
          Refresh documents overview
        </Button>
      </div>
      {query.isPending ? (
        <p role="status">Loading document counts…</p>
      ) : query.isError ? (
        <p role="alert">{query.error.message}</p>
      ) : !rows?.length ? (
        <p>No projects match these filters.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {rows.map((row) => (
            <article
              key={row.projectId}
              className="space-y-3 rounded-xl border border-white/15 p-5"
            >
              <h2 className="text-lg font-semibold">{row.projectName}</h2>
              <p>{row.customerName}</p>
              <p>
                {row.total} versions · {row.pending} pending · {row.approved}{" "}
                approved · {row.rejected} rejected
              </p>
              <Link
                className="underline"
                href={`/orgadmin-documents/${encodeURIComponent(row.projectId)}`}
              >
                Open document library
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
