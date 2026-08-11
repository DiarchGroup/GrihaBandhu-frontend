"use client";

import { Home, Briefcase, User, Activity, MapPin, CalendarCheck, FileText, Video, Boxes } from "lucide-react";
import { mapThumbnail } from "@/app/(superadmin)/admin-projects/_components/detail/data";
import { type ProjectModel } from "./data";
import { Card, Panel, InfoRow } from "./shared";

export default function OverviewTab({
  m,
}: {
  m: ProjectModel;
}) {
  return (
    <div className="h-full">
      <Card
        title="Project Information"
        subtitle="Overview and key details of the project"
        icon={<Home className="size-4" strokeWidth={1.75} />}
      >
        <Panel className="px-2 py-2">
          {/* Two columns split by a hairline; rows split by another. */}
          {/* Stacked below sm, so the split runs horizontally there instead. */}
          <dl className="grid grid-cols-1 divide-y divide-white/[0.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <InfoRow label="Project Name" value={m.name} icon={<Briefcase className="size-4" strokeWidth={1.75} />} />
            <InfoRow label="Customer" value={m.customer} icon={<User className="size-4" strokeWidth={1.75} />} />
          </dl>
          <div className="mx-3 h-px bg-white/[0.06]" />

          {/* Counts are numbers, so 0 is meaningful and must not be dropped —
              only a null (field absent) omits the row. */}
          <dl className="grid grid-cols-1 divide-y divide-white/[0.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <InfoRow
              label="Materials Catalogue"
              value={m.materialsCatalogCount === null ? null : String(m.materialsCatalogCount)}
              icon={<Boxes className="size-4" strokeWidth={1.75} />}
            />
            <InfoRow
              label="Live Cameras"
              value={m.liveCameraCount === null ? null : String(m.liveCameraCount)}
              icon={<Video className="size-4" strokeWidth={1.75} />}
            />
          </dl>

          {m.status && (
            <>
              <div className="mx-3 h-px bg-white/[0.06]" />
              <InfoRow label="Status" value={m.status} icon={<Activity className="size-4" strokeWidth={1.75} />} />
            </>
          )}

          {/* Full width of its own: the alert is a sentence, so it neither
              truncates nor shares a row. */}
          {m.alert && (
            <>
              <div className="mx-3 h-px bg-white/[0.06]" />
              <InfoRow
                label="Description"
                value={m.alert}
                wrap
                icon={<FileText className="size-4" strokeWidth={1.75} />}
              />
            </>
          )}

          {/* Location spans the full width and carries the map thumbnail. */}
          {m.location && (
            <>
              <div className="mx-3 h-px bg-white/[0.06]" />
              <div className="flex items-start gap-3 px-4 py-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#C9923B]/40 bg-white/[0.04] text-[#C9A24D]">
                  <MapPin className="size-4" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <dt className="text-[13px] text-white/50">Location</dt>
                  <dd className="mt-1.5 font-[Canela,serif] text-[15px] font-bold text-white!">{m.location}</dd>
                </span>
                {/* Hidden on the narrowest screens: the address needs the room
                    more than the decorative thumbnail does. */}
                <img
                  src={mapThumbnail(m.location)}
                  alt=""
                  aria-hidden
                  className="hidden min-[420px]:block h-12 w-20 sm:w-24 shrink-0 rounded-lg border border-white/[0.08] object-cover"
                />
              </div>
            </>
          )}
        </Panel>

        {m.lastUpdated && (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-2 text-[12px] text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck className="size-3.5" strokeWidth={1.75} />
              Last Updated :- <span className="font-semibold text-white/85">{m.lastUpdated}</span>
            </span>
          </div>
        )}
      </Card>
    </div>
  );
}
