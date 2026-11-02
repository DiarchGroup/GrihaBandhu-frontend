"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  packagePageSchema,
  packageRequest,
  priceLabel,
  publishedPackageSchema,
} from "./api";
export default function ServicePackageCatalog() {
  const query = useInfiniteQuery({
    queryKey: ["service-packages", "public"],
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      packageRequest(
        pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : "",
        packagePageSchema(publishedPackageSchema),
        undefined,
        undefined,
        true,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section
      aria-label="Published service packages"
      className="mx-auto w-full max-w-5xl space-y-6 rounded-2xl border border-white/15 bg-[#111010] p-5 text-white sm:p-8 feature-workspace"
    >
      <div className="flex flex-wrap justify-between gap-4">
        <PageHeader
          dark
          className="mb-0 min-w-0 flex-1 border-0 pb-0"
          title={<>Service packages</>}
        />
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetching}
          className="underline"
          onClick={() => void query.refetch()}
        >
          Refresh catalog
        </Button>
      </div>
      <p className="text-sm leading-relaxed text-white/65">
        Only operator-published offers appear here. Review each package’s scope,
        exclusions and terms, then request a consultation. This page does not
        collect payment, reserve capacity or create a contract.
      </p>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading published packages…
        </p>
      ) : null}
      {query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message} Refresh the catalog to retry.
        </p>
      ) : null}
      {!query.isPending && !query.isError && rows.length === 0 ? (
        <p>
          No service packages have been published. Request a consultation to
          discuss your project scope and pricing.
        </p>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2">
        {rows.map((row) => (
          <article
            key={row.id}
            aria-label={`${row.title} version ${row.version}`}
            className="space-y-4 rounded-xl border border-white/15 p-5"
          >
            <h2 className="text-xl font-semibold">{row.title}</h2>
            <p className="text-lg text-[#C9A24D]">{priceLabel(row.priceInr)}</p>
            <p className="whitespace-pre-wrap">{row.description}</p>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Scope</dt>
                <dd className="whitespace-pre-wrap text-white/70">
                  {row.scopeText}
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Exclusions</dt>
                <dd className="whitespace-pre-wrap text-white/70">
                  {row.exclusionsText ||
                    "No separate exclusions recorded; review the terms with the team."}
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Terms</dt>
                <dd className="whitespace-pre-wrap text-white/70">
                  {row.termsText}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-white/50">
              Version {row.version} · Published{" "}
              {new Date(row.publishedAt).toLocaleDateString()}
            </p>
            <Link
              href={`/contact?source=service-packages&package=${encodeURIComponent(row.id)}`}
              className="inline-block rounded-full border border-[#C9A24D]/50 px-4 py-2"
            >
              Discuss this package
            </Link>
          </article>
        ))}
      </div>
      {query.hasNextPage ? (
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetchingNextPage}
          className="underline"
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Loading more…" : "Load more packages"}
        </Button>
      ) : null}
      <Link
        href="/contact?source=service-packages"
        className="inline-block rounded-full bg-[#C9A24D] px-5 py-3 font-semibold text-black"
      >
        Request a consultation
      </Link>
    </section>
  );
}
