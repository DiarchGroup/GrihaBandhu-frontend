"use client";

import { useState } from "react";
import { 
  CalendarDays, 
  Check, 
  Circle, 
  Plus, 
  Clock, 
  Calendar,
  AlertCircle,
  Loader2,
  CheckCircle2
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden, writeProjectResource } from "@/lib/client/project-data";

type Milestone = {
  id: string;
  title: string;
  date_label: string;
  status: "Done" | "Active" | "Upcoming";
  sort_order: number;
};

export default function SchedulePage() {
  const { projectId } = useProjectAccess();
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const [status, setStatus] = useState<"Done" | "Active" | "Upcoming">("Upcoming");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch milestones
  const { data: milestones, isLoading, isError } = useQuery<Milestone[]>({
    queryKey: ["milestones", projectId],
    queryFn: async () => {
      const payload = await fetchProjectResource<Milestone[]>(projectId, "milestones");
      return isForbidden(payload) ? [] : payload;
    }
  });

  // Mutation to add milestone
  const addMutation = useMutation({
    mutationFn: (newMs: Omit<Milestone, "id" | "sort_order">) =>
      writeProjectResource(projectId, "milestones", {
        ...newMs,
        sort_order: (milestones?.length ?? 0) + 1
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["milestones"] });
      setTitle("");
      setDateLabel("");
      setStatus("Upcoming");
      setShowAddForm(false);
      setErrorMessage(null);
    },
    onError: (err: any) => {
      setErrorMessage(err.message || "Something went wrong.");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dateLabel) {
      setErrorMessage("Please fill out all fields.");
      return;
    }
    addMutation.mutate({ title, date_label: dateLabel, status });
  };

  return (
    <div className="space-y-8 font-sans pb-12 text-[#111111] animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 px-2.5 py-0.5 rounded-full border border-[#D6A34A]/20 uppercase tracking-widest">
            OPERATIONS TRACKING
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Schedule & Timeline</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Track construction milestones and project progression stages from site preparation to final handover.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 text-white text-xs font-bold font-inter h-10 px-4 hover:opacity-90 transition-all cursor-pointer shadow-sm"
        >
          <Plus className="size-4" />
          <span>Add Milestone</span>
        </button>
      </div>

      {/* Add Milestone Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-4 max-w-xl animate-fadeIn">
          <h3 className="text-sm font-bold text-zinc-900">Create Project Milestone</h3>
          {errorMessage && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 text-xs p-3 rounded-xl border border-red-100">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Milestone Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Plastering & finishing"
                className="w-full h-10 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Target Date Label</label>
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="e.g. Estimated 15 Aug 2026"
                className="w-full h-10 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Milestone Status</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Done", "Active", "Upcoming"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`py-2 rounded-xl text-[10px] font-bold font-inter cursor-pointer border ${
                    status === s 
                      ? "bg-zinc-900 border-transparent text-white shadow-sm" 
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-neutral-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-zinc-200 text-zinc-600 rounded-xl text-xs font-semibold hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addMutation.isPending}
              className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-semibold hover:opacity-90 disabled:opacity-60 flex items-center gap-1.5"
            >
              {addMutation.isPending && <Loader2 className="size-3 animate-spin" />}
              <span>Save Milestone</span>
            </button>
          </div>
        </form>
      )}

      {/* Main content grid */}
      <div className="max-w-4xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
            <Loader2 className="size-8 animate-spin text-zinc-300" />
            <p className="mt-2 text-xs font-medium">Loading project schedule...</p>
          </div>
        ) : isError ? (
          <div className="flex items-center gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl text-red-700">
            <AlertCircle className="size-5 shrink-0" />
            <p className="text-sm font-semibold">Failed to load schedule milestones.</p>
          </div>
        ) : milestones && milestones.length > 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
            <div className="relative border-l border-zinc-100 pl-6 ml-4 space-y-8">
              {milestones.map((m) => {
                const isDone = m.status === "Done";
                const isActive = m.status === "Active";

                return (
                  <div key={m.id} className="relative group">
                    {/* Node Dot Icon */}
                    <div className={`absolute left-[-37px] top-1 size-6 rounded-full flex items-center justify-center border-2 text-[10px] font-bold bg-white shrink-0 shadow-sm ${
                      isDone
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : isActive
                        ? "border-[#D6A34A] text-[#D6A34A] font-extrabold"
                        : "border-zinc-200 text-zinc-400"
                    }`}>
                      {isDone ? (
                        <Check className="size-3" />
                      ) : isActive ? (
                        <Clock className="size-3 animate-pulse" />
                      ) : (
                        <Circle className="size-2 text-zinc-300" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className={`text-base font-bold ${isDone ? "text-zinc-900 line-through decoration-zinc-300" : "text-zinc-900"}`}>
                          {m.title}
                        </h3>
                        <span className={`text-[8px] font-extrabold px-2 py-0.5 rounded-full border tracking-wide uppercase ${
                          isDone 
                            ? "bg-zinc-50 border-zinc-200 text-zinc-500" 
                            : isActive 
                            ? "bg-[#D6A34A]/10 border-[#D6A34A]/20 text-[#D6A34A]" 
                            : "bg-zinc-50 border-zinc-100 text-zinc-400"
                        }`}>
                          {m.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 font-medium">
                        {m.date_label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-[24px] py-16 px-4 text-center">
            <CalendarDays className="size-8 text-zinc-300 mx-auto" />
            <h3 className="mt-3 text-sm font-bold text-zinc-900">No Milestones Found</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Create a milestone stage to begin tracking your building schedule and timeline progress.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
