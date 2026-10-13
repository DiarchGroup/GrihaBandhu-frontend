"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, X } from "lucide-react";
import { postSiteLog } from "@/lib/site-logs";

// Mirrors MAX_PHOTOS in the backend's site-logs.service.ts.
const MAX_PHOTOS = 6;
const WEATHER = ["Sunny", "Cloudy", "Rain", "Hot", "Fog"];

const field =
  "w-full rounded-xl border border-white/10 bg-[#131211] px-4 py-3 text-base text-white outline-none placeholder:text-white/30 focus:border-[#C9A24D]";
const label = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-white/50";

// Mobile-first: full-width fields, 16px text (no iOS zoom on focus), large tap
// targets, and a camera-capture input. Used on the supervisor's site page.
export default function SiteLogForm({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const [summary, setSummary] = useState("");
  const [labour, setLabour] = useState("");
  const [weather, setWeather] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [posted, setPosted] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      postSiteLog(projectId, {
        summary: summary.trim(),
        labourCount: labour === "" ? undefined : Number(labour),
        weather: weather || undefined,
        photos,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["site-logs", projectId] });
      queryClient.invalidateQueries({ queryKey: ["live-monitor", projectId] });
      setSummary("");
      setLabour("");
      setWeather("");
      setPhotos([]);
      setPosted(true);
    },
  });

  // A camera capture returns one frame per pick, so picks accumulate.
  const addPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    setPhotos((prev) => [...prev, ...picked].slice(0, MAX_PHOTOS));
    e.target.value = "";
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setPosted(false);
        mutation.mutate();
      }}
      className="space-y-4 rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] p-4 sm:p-5"
    >
      <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Today&apos;s site log</h2>

      <div>
        <label htmlFor="site-log-summary" className={label}>What happened on site</label>
        <textarea
          id="site-log-summary"
          required
          maxLength={2000}
          rows={4}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="e.g. Ground floor slab shuttering completed"
          className={field}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="site-log-labour" className={label}>Workers</label>
          <input
            id="site-log-labour"
            type="number"
            inputMode="numeric"
            min={0}
            max={10000}
            value={labour}
            onChange={(e) => setLabour(e.target.value)}
            placeholder="0"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="site-log-weather" className={label}>Weather</label>
          <select
            id="site-log-weather"
            value={weather}
            onChange={(e) => setWeather(e.target.value)}
            className={field}
          >
            <option value="">—</option>
            {WEATHER.map((w) => <option key={w}>{w}</option>)}
          </select>
        </div>
      </div>

      <div>
        <span className={label}>Photos ({photos.length}/{MAX_PHOTOS})</span>
        {photos.length > 0 && (
          <ul className="mb-3 grid grid-cols-3 gap-2">
            {photos.map((photo, i) => (
              <li key={`${photo.name}-${photo.lastModified}-${i}`} className="relative">
                <img
                  src={URL.createObjectURL(photo)}
                  onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)}
                  alt={`Selected photo ${i + 1}`}
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((_, j) => j !== i))}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/70 text-white"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {photos.length < MAX_PHOTOS && (
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C9A24D]/50 text-sm font-semibold text-[#C9A24D] focus-within:ring-2 focus-within:ring-[#C9A24D]">
            <Camera className="size-5" />
            Take photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              onChange={addPhotos}
              className="sr-only"
            />
          </label>
        )}
      </div>

      <div aria-live="polite" className="text-sm">
        {mutation.isError && <p className="text-red-400">{(mutation.error as Error).message}</p>}
        {posted && <p className="text-emerald-400">Site log posted.</p>}
      </div>

      <button
        type="submit"
        disabled={mutation.isPending || !summary.trim()}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C9A24D] text-sm font-bold text-black disabled:opacity-50"
      >
        {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
        {mutation.isPending ? "Posting…" : "Post site log"}
      </button>
    </form>
  );
}
