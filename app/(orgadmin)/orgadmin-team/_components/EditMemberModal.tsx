"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, UserCog, X } from "lucide-react";

// Exactly UpdateUserDto (PATCH /users/:id). userId isn't editable — it's the
// path parameter identifying whom to update.
export type EditableUser = {
  id: string;
  name: string;
  email: string;
};

export default function EditMemberModal({
  open, member, onClose, onSubmit,
}: {
  open: boolean;
  member: EditableUser | null;
  onClose: () => void;
  onSubmit: (payload: { name: string; email: string }) => Promise<void> | void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Seed from the row each time the dialog opens. "—" is the table's placeholder
  // for a missing value, not real data, so it seeds as blank.
  useEffect(() => {
    if (!open || !member) return;
    setName(member.name === "-" ? "" : member.name);
    setEmail(member.email === "-" ? "" : member.email);
    setError(null);
    setSubmitting(false);
  }, [open, member]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || !mounted || !member) return null;

  const emailOk = email.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const changed =
    name.trim() !== (member.name === "-" ? "" : member.name) ||
    email.trim() !== (member.email === "-" ? "" : member.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim() && !email.trim()) return setError("Enter a name or an email.");
    if (!emailOk) return setError("Enter a valid email address.");
    if (!changed) return setError("Nothing changed yet.");

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), email: email.trim() });
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Edit member"
    >
      <div className="relative flex w-full max-w-[460px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:rounded-3xl">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="flex flex-col gap-5 p-5">
            <div className="flex items-center gap-3 pr-12">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                <UserCog className="size-[19px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">Edit member</h2>
                <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Update their name or email</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-white/85">Name</label>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setError(null); }}
                placeholder="Eg:- Abhishek Singh"
                className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-white/85">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null); }}
                placeholder="Eg:- name@example.com"
                className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
              />
            </div>

            {/* Shown, not editable: it's the path parameter, not a DTO field. */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-white/55">User ID</label>
              <p className="truncate rounded-xl border border-white/[0.05] bg-[#0F0E0D] px-3.5 py-2.5 font-mono text-[12px] text-white/60 select-all">
                {member.id}
              </p>
            </div>
          </div>

          {/* No flex-wrap: a long error would otherwise push the buttons onto
              their own lines and shift the actions. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-5 pb-5">
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F04438]">{error}</p>
            )}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-10 whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !changed}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
