"use client";

import { useState } from "react";
import { ClipboardCheck, Plus, AlertCircle, Loader2, Check, Clock, ShieldCheck, HardHat, Truck, FileText, UserCheck } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type InspectionLog = {
  id: string;
  time_label: string;
  description: string;
  badge: string;
  color_key: string;
  sort_order: number;
};

export default function InspectionsPage() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [description, setDescription] = useState("");
  const [badge, setBadge] = useState("QC Pass");
  const [colorKey, setColorKey] = useState("success");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch inspections / logs
  const { data: logs, isLoading, isError } = useQuery<InspectionLog[]>({
    queryKey: ["inspections"],
    queryFn: async () => {
      const res = await fetch("/api/inspections");
      if (!res.ok) throw new Error("Failed to fetch inspections");
      return res.json();
    }
  });

  // Mutation to add inspection
  const addMutation = useMutation({
    mutationFn: async (newLog: Omit<InspectionLog, "id" | "time_label" | "sort_order">) => {
      const res = await fetch("/api/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newLog)
      });
      if (!res.ok) throw new Error("Failed to submit inspection report");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspections"] });
      setDescription("");
      setBadge("QC Pass");
      setColorKey("success");
      setShowAddForm(false);
      setErrorMessage(null);
    },
    onError: (err: any) => {
      setErrorMessage(err.message || "Failed to submit. Please try again.");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !badge) {
      setErrorMessage("Please enter a description and select a category.");
      return;
    }
    addMutation.mutate({ description, badge, color_key: colorKey });
  };

  const getBadgeIcon = (category: string) => {
    switch (category) {
      case "QC Pass":
        return <ShieldCheck className="size-4 shrink-0" />;
      case "Safety":
        return <HardHat className="size-4 shrink-0" />;
      case "Delivery":
        return <Truck className="size-4 shrink-0" />;
      case "Attendance":
        return <UserCheck className="size-4 shrink-0" />;
      default:
        return <FileText className="size-4 shrink-0" />;
    }
  };

  const getBadgeStyles = (color: string) => {
    switch (color) {
      case "success":
        return "bg-green-50 border-green-200 text-green-700";
      case "warning":
        return "bg-amber-50 border-amber-200 text-amber-700";
      case "info":
        return "bg-blue-50 border-blue-200 text-blue-700";
      default:
        return "bg-zinc-50 border-zinc-200 text-zinc-700";
    }
  };

  return (
    <div className="space-y-8 font-sans pb-12 text-[#111111] animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 px-2.5 py-0.5 rounded-full border border-[#D6A34A]/20 uppercase tracking-widest">
            QUALITY ASSURANCE
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Site Inspections</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Review structural inspections, safety compliance clearance logs, daily material challan checks, and supervisor updates.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 text-white text-xs font-bold font-inter h-10 px-4 hover:opacity-90 transition-all cursor-pointer shadow-sm"
        >
          <Plus className="size-4" />
          <span>New Inspection Log</span>
        </button>
      </div>

      {/* Add Inspection form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-4 max-w-xl animate-fadeIn">
          <h3 className="text-sm font-bold text-zinc-900">Submit Daily Inspection Report</h3>
          {errorMessage && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 text-xs p-3 rounded-xl border border-red-100">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Description / Summary</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe findings, inspection results, or items completed..."
              rows={3}
              className="w-full border border-[#E5E7EB] bg-white rounded-xl p-3 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A] resize-none"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Category Tag</label>
              <select
                value={badge}
                onChange={(e) => {
                  setBadge(e.target.value);
                  // Auto map color key
                  if (e.target.value === "QC Pass" || e.target.value === "Safety") {
                    setColorKey("success");
                  } else if (e.target.value === "Delivery") {
                    setColorKey("warning");
                  } else {
                    setColorKey("info");
                  }
                }}
                className="w-full h-10 border border-[#E5E7EB] rounded-xl px-4 text-xs font-inter text-[#111111] bg-white outline-none focus:border-[#D6A34A]"
              >
                <option value="QC Pass">QC Pass</option>
                <option value="Safety">Safety</option>
                <option value="Delivery">Delivery</option>
                <option value="Attendance">Attendance</option>
                <option value="Report">Report</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Inspection Severity</label>
              <select
                value={colorKey}
                onChange={(e) => setColorKey(e.target.value)}
                className="w-full h-10 border border-[#E5E7EB] rounded-xl px-4 text-xs font-inter text-[#111111] bg-white outline-none focus:border-[#D6A34A]"
              >
                <option value="success">Pass (Green)</option>
                <option value="info">Info / Progress (Blue)</option>
                <option value="warning">Notice / Alert (Orange)</option>
              </select>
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
              <span>Submit Report</span>
            </button>
          </div>
        </form>
      )}

      {/* Main inspection logs list */}
      <div className="max-w-4xl space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
            <Loader2 className="size-8 animate-spin text-zinc-300" />
            <p className="mt-2 text-xs font-medium">Loading inspection logs...</p>
          </div>
        ) : isError ? (
          <div className="flex items-center gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl text-red-700">
            <AlertCircle className="size-5 shrink-0" />
            <p className="text-sm font-semibold">Failed to load site activity & inspection logs.</p>
          </div>
        ) : logs && logs.length > 0 ? (
          <div className="space-y-4">
            {logs.map((log) => (
              <div 
                key={log.id} 
                className="bg-white border border-[#E5E7EB] rounded-[20px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-zinc-300 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <span className={`grid size-9 place-items-center rounded-xl border shrink-0 ${getBadgeStyles(log.color_key)}`}>
                    {getBadgeIcon(log.badge)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-zinc-900 leading-tight">
                      {log.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-[8.5px] font-extrabold border px-2 py-0.5 rounded-full uppercase tracking-wider ${getBadgeStyles(log.color_key)}`}>
                        {log.badge}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-medium">
                        Reported today at {log.time_label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-[24px] py-16 px-4 text-center">
            <ClipboardCheck className="size-8 text-zinc-300 mx-auto" />
            <h3 className="mt-3 text-sm font-bold text-zinc-900">No Reports Logged</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Create an inspection entry to log structural checks, site compliance reports, and material sign-offs.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
