"use client";

import { useMemo, useState } from "react";
import { Camera, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { placeholderImage, type Photo } from "./data";

export default function PhotosTab({ photos }: { photos: Photo[] }) {
  const [filter, setFilter] = useState<string | null>(null); // null = All

  const chips = useMemo(() => {
    const byPerson = new Map<string, { label: string; count: number }>();
    for (const p of photos) {
      const key = `${p.name}·${p.role}`;
      const prev = byPerson.get(key);
      byPerson.set(key, { label: `${p.name} · ${p.role}`, count: (prev?.count ?? 0) + 1 });
    }
    return [
      { key: null as string | null, label: "All", count: photos.length },
      ...[...byPerson.entries()].map(([key, v]) => ({ key, label: v.label, count: v.count })),
    ];
  }, [photos]);

  const visible = filter ? photos.filter((p) => `${p.name}·${p.role}` === filter) : photos;

  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="flex flex-col gap-3 px-5 py-3.5 border-b border-[#F0F1F3] sm:flex-row sm:items-center sm:justify-between">
        <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#111111]">
          <Camera className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> Photos submitted by Site Team
        </h2>
        <Button
          type="button"
          onClick={() => alert("Upload photo — wire this to your file storage.")}
          className="h-9 gap-2 rounded-md bg-[#2E6BD6] px-4 text-[13px] font-semibold text-white hover:bg-[#2559B8] cursor-pointer shrink-0"
        >
          <Upload className="size-4" strokeWidth={2} /> Upload Photo
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
        {chips.map((c) => {
          const active = filter === c.key;
          return (
            <button
              key={c.key ?? "all"}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "border-[#2E6BD6] bg-[#EFF5FF] text-[#2E6BD6]"
                  : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#FAFBFC] hover:text-[#374151]"
              }`}
            >
              {c.label} ({c.count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((photo, i) => (
          <PhotoCard key={i} photo={photo} />
        ))}
      </div>
    </section>
  );
}

function PhotoCard({ photo }: { photo: Photo }) {
  return (
    <figure className="group relative overflow-hidden rounded-lg border border-[#E8EAED] aspect-[4/3]">
      <img src={placeholderImage(photo.caption)} alt={photo.caption} className="h-full w-full object-cover" />
      <span className="absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
        {photo.role}
      </span>
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8">
        <p className="text-[13px] font-semibold text-white leading-snug">{photo.caption}</p>
      </figcaption>
    </figure>
  );
}
