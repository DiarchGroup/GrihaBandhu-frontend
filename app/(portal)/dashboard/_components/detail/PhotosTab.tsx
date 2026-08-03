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
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="flex flex-col gap-3 px-6 py-4 border-b border-[var(--lux-line)] sm:flex-row sm:items-center sm:justify-between">
        <h2 className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--lux-deep)]">
          <Camera className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} /> Photos submitted by Site Team
        </h2>
        <Button
          type="button"
          onClick={() => alert("Upload photo — wire this to your file storage.")}
          className="h-9 gap-2 rounded-[10px] bg-[var(--lux-ink)] px-4 text-[13px] font-medium text-white hover:opacity-90 cursor-pointer shrink-0 transition-opacity"
        >
          <Upload className="size-4" strokeWidth={1.8} /> Upload Photo
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2 px-6 pt-5">
        {chips.map((c) => {
          const active = filter === c.key;
          return (
            <button
              key={c.key ?? "all"}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`rounded-[10px] border px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[var(--lux-deep)] bg-[var(--lux-deep)] text-white"
                  : "border-[var(--lux-line)] bg-white text-[var(--lux-moss)] hover:bg-[var(--lux-paper)] hover:text-[var(--lux-deep)]"
              }`}
            >
              {c.label} <span className="opacity-70 ml-1">({c.count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((photo, i) => (
          <PhotoCard key={i} photo={photo} />
        ))}
      </div>
    </section>
  );
}

function PhotoCard({ photo }: { photo: Photo }) {
  return (
    <figure className="group relative overflow-hidden rounded-[16px] border border-[var(--lux-line)] aspect-[4/3] bg-[var(--lux-paper)]">
      <img src={placeholderImage(photo.caption)} alt={photo.caption} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute left-3 top-3 rounded-md bg-[var(--lux-paper)]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--lux-deep)] backdrop-blur-md shadow-sm border border-[var(--lux-line)]">
        {photo.role}
      </span>
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-4 pt-10">
        <p className="text-[13px] font-medium text-white leading-snug">{photo.caption}</p>
      </figcaption>
    </figure>
  );
}
