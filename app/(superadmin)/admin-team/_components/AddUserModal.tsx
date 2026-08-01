"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, UserPlus, X, ChevronDown } from "lucide-react";
import { TEAM_ROLES } from "./team-data";

export type NewUser = {
  name: string;
  email: string;
  phone: string;
  role: string;
  location: string;
  projectId: string;
  description: string;
};

const EMPTY: NewUser = {
  name: "", email: "", phone: "", role: "", location: "", projectId: "", description: "",
};

export default function AddUserModal({
  open, projects, onClose, onSubmit,
}: {
  open: boolean;
  projects: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (user: NewUser) => Promise<void> | void;
}) {
  const [form, setForm] = useState<NewUser>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Reset and focus each time the modal opens.
  useEffect(() => {
    if (!open) return;
    setForm(EMPTY);
    setError(null);
    setSubmitting(false);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const set = (k: keyof NewUser) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.name.trim()) return setError("Enter the user's name.");
    if (!form.email.trim()) return setError("Enter an email address.");
    if (!form.phone.trim()) return setError("Enter a phone number.");
    if (!form.role.trim()) return setError("Enter a role.");
    if (!form.location.trim()) return setError("Enter a location.");
    if (!form.projectId) return setError("Pick a project.");

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(form);
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't add this user. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Add user"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[900px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:h-auto sm:rounded-3xl">
        {/* Warm top-edge glow, matching the other modals' lit bezel. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
            {/* Illustration panel — hidden where the form needs the width. */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-6 py-7 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserPlus className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    Invite user
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">Invite team members to collaborate.</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-6">
                <img
                  src="/team-avatar-tile.webp"
                  alt=""
                  aria-hidden
                  className="pointer-events-none w-full max-w-[170px] select-none object-contain opacity-90"
                />
                <h3 className="mt-8 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  Invite Team Members
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  Grant secure access to your construction workspace.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserPlus className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">Invite user</h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">Invite team members to collaborate.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                <Field
                  label="User name" required inputRef={firstFieldRef}
                  value={form.name} onChange={set("name")}
                  placeholder="Eg:- Sankalp jha"
                />
                <Field
                  label="Email" required type="email"
                  value={form.email} onChange={set("email")}
                  placeholder="Eg:- sankalp11@gmail.com"
                />
                <Field
                  label="Phone number" required type="tel"
                  value={form.phone} onChange={set("phone")}
                  placeholder="Eg:- +91 0000 000 000"
                />
                <Field
                  label="Role" required
                  value={form.role} onChange={set("role")}
                  placeholder="Eg:- Site manager"
                  list="team-role-options"
                />
                <datalist id="team-role-options">
                  {TEAM_ROLES.map((r) => <option key={r} value={r} />)}
                </datalist>
                <Field
                  label="Location" required
                  value={form.location} onChange={set("location")}
                  placeholder="Eg:- Patna, Bihar"
                />

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Project" required />
                  <div className="relative">
                    <select
                      value={form.projectId}
                      onChange={(e) => set("projectId")(e.target.value)}
                      className="h-10 w-full appearance-none rounded-xl border border-white/[0.07] bg-[#131211] pl-3.5 pr-10 text-[13px] text-[#F3EEE6] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12 cursor-pointer"
                    >
                      <option value="" className="bg-[#1A1918]">Eg:- Grihbandhu</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id} className="bg-[#1A1918]">{p.name}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-white/50" />
                  </div>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label text="Description" />
                  <textarea
                    value={form.description}
                    onChange={(e) => set("description")(e.target.value)}
                    rows={3}
                    placeholder="Track assigned projects, progress, and responsibilities in one place"
                    className="w-full resize-none rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 py-3 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
                  />
                </div>
              </div>

              {error && <p className="mt-4 text-[13px] font-medium text-[#F04438]">{error}</p>}

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => { setForm(EMPTY); setError(null); }}
                  disabled={submitting}
                  className="h-10 rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Add User
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="text-[12.5px] font-medium text-white/85">
      {text} {required && <span className="text-[#F04438]">*</span>}
    </label>
  );
}

function Field({
  label, required, type = "text", value, onChange, placeholder, inputRef, list,
}: {
  label: string; required?: boolean; type?: string;
  value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>; list?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label text={label} required={required} />
      <input
        ref={inputRef}
        type={type}
        value={value}
        list={list}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
      />
    </div>
  );
}
