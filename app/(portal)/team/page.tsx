"use client";

import { useState } from "react";
import { 
  UserCircle2, 
  Plus, 
  AlertCircle, 
  Loader2, 
  Phone, 
  MessageSquare,
  HardHat,
  Briefcase,
  ExternalLink
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import PermissionGate from "@/components/dashboard/PermissionGate";

type TeamMember = {
  id: string;
  initials: string;
  name: string;
  role: string;
  phone: string | null;
  sort_order: number;
};

// GET /projects/:id/members shapes vary; normalize to the row this page renders.
function toTeamMembers(raw: unknown): TeamMember[] {
  const root: any = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root)
    ? root
    : root.members ?? root.team ?? root.items ?? [];

  return list.map((mem: any, i: number) => {
    const name = String(mem?.name ?? mem?.fullName ?? mem?.email ?? "");
    const initials =
      String(mem?.initials ?? "") ||
      name.trim().split(/\s+/).map((n) => n[0]).filter(Boolean).join("").toUpperCase().slice(0, 2);
    return {
      id: String(mem?.id ?? mem?.userId ?? `member-${i}`),
      initials,
      name,
      // Display label only — gating never reads this.
      role: String(mem?.role ?? mem?.roles?.[0]?.name ?? mem?.projectRole ?? ""),
      phone: mem?.phone ?? mem?.phoneNumber ?? null,
      sort_order: Number(mem?.sort_order ?? mem?.sortOrder ?? i) || i,
    };
  });
}

export default function TeamPage() {
  return (
    <PermissionGate permission={PERMISSIONS.projectView} title="Team">
      <TeamContent />
    </PermissionGate>
  );
}

function TeamContent() {
  const { projectId } = useProjectAccess();
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Site Engineer");
  const [phone, setPhone] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Project members (needs project:view, enforced server-side).
  const { data: team, isLoading, isError } = useQuery<TeamMember[]>({
    queryKey: ["team", projectId],
    retry: false,
    queryFn: async () => {
      const payload = await fetchProjectResource<unknown>(projectId, "members");
      if (isForbidden(payload)) return [];
      return toTeamMembers(payload);
    }
  });

  // Mutation to add team member
  const addMutation = useMutation({
    mutationFn: async (newMember: Omit<TeamMember, "id" | "initials" | "sort_order">) => {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMember)
      });
      if (!res.ok) throw new Error("Failed to add team member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team"] });
      setName("");
      setRole("Site Engineer");
      setPhone("");
      setShowAddForm(false);
      setErrorMessage(null);
    },
    onError: (err: any) => {
      setErrorMessage(err.message || "Failed to add member. Please try again.");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !role) {
      setErrorMessage("Please enter a name and select a role.");
      return;
    }
    addMutation.mutate({ name, role, phone: phone || null });
  };

  return (
    <div className="space-y-8 font-sans pb-12 text-[#111111] animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 px-2.5 py-0.5 rounded-full border border-[#D6A34A]/20 uppercase tracking-widest">
            HUMAN OPERATIONS
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Team & Roles</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Review coordinates, active contact channels, and duty delegations of all engineers, architects, and contractors assigned to your site.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 text-white text-xs font-bold font-inter h-10 px-4 hover:opacity-90 transition-all cursor-pointer shadow-sm"
        >
          <Plus className="size-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* Add Team form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-4 max-w-xl animate-fadeIn">
          <h3 className="text-sm font-bold text-zinc-900">Assign New Stakeholder</h3>
          {errorMessage && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 text-xs p-3 rounded-xl border border-red-100">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Stakeholder Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Singh"
                className="w-full h-10 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Stakeholder Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-10 border border-[#E5E7EB] rounded-xl px-4 text-xs font-inter text-[#111111] bg-white outline-none focus:border-[#D6A34A]"
              >
                <option value="Project Manager">Project Manager</option>
                <option value="Site Engineer">Site Engineer</option>
                <option value="Lead Architect">Lead Architect</option>
                <option value="Civil Contractor">Civil Contractor</option>
                <option value="Electrical Contractor">Electrical Contractor</option>
                <option value="Supervisor">Supervisor</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full h-10 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
            />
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
              <span>Save Stakeholder</span>
            </button>
          </div>
        </form>
      )}

      {/* Team Cards Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
          <Loader2 className="size-8 animate-spin text-zinc-300" />
          <p className="mt-2 text-xs font-medium">Loading stakeholder profiles...</p>
        </div>
      ) : isError ? (
        <div className="flex items-center gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl text-red-700">
          <AlertCircle className="size-5 shrink-0" />
          <p className="text-sm font-semibold">Failed to load stakeholder profiles.</p>
        </div>
      ) : team && team.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <div 
              key={m.id} 
              className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-zinc-300 transition-colors gap-6"
            >
              <div className="flex items-start gap-4">
                <span className="grid size-12 place-items-center rounded-full bg-zinc-900 text-xs font-bold text-white shrink-0">
                  {m.initials}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-zinc-900 truncate leading-tight">
                    {m.name}
                  </h3>
                  <span className="inline-block mt-1.5 text-[9px] font-extrabold bg-zinc-50 border border-zinc-100 text-zinc-500 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {m.role}
                  </span>
                </div>
              </div>

              {m.phone && (
                <div className="flex items-center justify-between border-t border-zinc-50 pt-4 mt-auto">
                  <span className="text-[10px] text-zinc-400 font-mono font-semibold">{m.phone}</span>
                  <div className="flex gap-2">
                    <a 
                      href={`tel:${m.phone}`}
                      className="grid size-8 place-items-center rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
                      title="Call stake holder"
                    >
                      <Phone className="size-3.5" />
                    </a>
                    <a 
                      href={`https://wa.me/${m.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid size-8 place-items-center rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
                      title="Send message"
                    >
                      <MessageSquare className="size-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-[24px] py-16 px-4 text-center">
          <UserCircle2 className="size-8 text-zinc-300 mx-auto" />
          <h3 className="mt-3 text-sm font-bold text-zinc-900">No Stakeholders Assigned</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
            Add team roles (PMs, architects, general contractors) to assign duties to your active construction site.
          </p>
        </div>
      )}
    </div>
  );
}
