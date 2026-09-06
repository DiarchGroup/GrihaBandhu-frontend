"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Pencil, Bell, BellDot, UserRound, Building2, SlidersHorizontal } from "lucide-react";

type Props = {
  fullName: string;
  email: string;
  phone: string;
  orgName: string;
};

type Notifications = {
  paymentReminders: boolean;
  siteUpdates: boolean;
  documentApprovals: boolean;
  weeklySummary: boolean;
};

const NOTIFICATION_ITEMS: { key: keyof Notifications; label: string; desc: string }[] = [
  { key: "paymentReminders", label: "Payment reminder", desc: "Get notified 3 days before an installment is due" },
  { key: "siteUpdates", label: "Site update alerts", desc: "Email me when a site engineer posts a new update" },
  { key: "documentApprovals", label: "Document approvals", desc: "Notify me when a document needs sign-off" },
  { key: "weeklySummary", label: "Weekly summary email", desc: "A digest of all project activity every Monday" },
];

const STORE_KEY = "grb:admin-settings";

export default function SettingsView({ fullName, email, phone, orgName }: Props) {
  // Editable profile + org fields (frontend-only for now).
  const [profile, setProfile] = useState({ fullName, email, phone });
  const [org, setOrg] = useState({ name: orgName, address: "", gst: "" });
  const [notifs, setNotifs] = useState<Notifications>({
    paymentReminders: true,
    siteUpdates: true,
    documentApprovals: false,
    weeklySummary: true,
  });
  const [tab, setTab] = useState<"general" | "notifications">("general");
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Restore any locally-saved edits.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (saved?.profile) setProfile((p) => ({ ...p, ...saved.profile }));
      if (saved?.org) setOrg((o) => ({ ...o, ...saved.org }));
      if (saved?.notifs) setNotifs((n) => ({ ...n, ...saved.notifs }));
    } catch {
      /* ignore malformed storage */
    }
  }, []);

  // Submitting the form asks for confirmation first; the modal actually saves.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setConfirmOpen(true);
  };

  const doSave = () => {
    setSaving(true);
    setTimeout(() => {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({ profile, org, notifs }));
      } catch {
        /* ignore */
      }
      setSaving(false);
      setConfirmOpen(false);
      setToast("Changes saved successfully.");
      setTimeout(() => setToast(null), 3000);
    }, 600);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5">
      {toast && (
        <div className="fixed right-5 top-5 z-[9999] flex items-center gap-2.5 rounded-xl border border-[#C9A24D]/40 bg-[#141312] px-4 py-3 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]">
          <span className="grid size-5 place-items-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span className="text-[13px] font-semibold text-white">{toast}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Settings
        </h1>
        <button
          type="submit"
          className="h-11 shrink-0 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_20px_rgba(200,149,60,0.35)] transition-all hover:brightness-110 cursor-pointer"
        >
          Save changes
        </button>
      </div>

      {/* min-h keeps the panel from collapsing when the shorter tab is active. */}
      <section className="min-h-[420px] rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-3.5 py-4 sm:px-5 sm:pb-6 sm:pt-5 shadow-[0_0_26px_-6px_rgba(201,162,77,0.28)]">
        {/* General / Notification tabs — the gold inner-pill idiom. */}
        <div className="flex max-w-full overflow-x-auto scrollbar-none sm:w-fit items-center gap-1 rounded-full bg-[#141312] p-1">
          <TabButton
            active={tab === "general"}
            onClick={() => setTab("general")}
            icon={<SlidersHorizontal className="size-3.5" strokeWidth={1.75} />}
            label="General"
          />
          <TabButton
            active={tab === "notifications"}
            onClick={() => setTab("notifications")}
            icon={<Bell className="size-3.5" strokeWidth={1.75} />}
            label="Notification setting"
          />
        </div>

        {tab === "general" ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Personal — prefilled from the signed-in user, editable. */}
            <Card title="Personal" icon={<UserRound className="size-4" strokeWidth={1.75} />}>
              <Field
                label="Full name"
                value={profile.fullName}
                onChange={(v) => setProfile({ ...profile, fullName: v })}
              />
              <Field
                label="Email address"
                type="email"
                value={profile.email}
                placeholder="you@example.com"
                onChange={(v) => setProfile({ ...profile, email: v })}
              />
              <Field
                label="Phone number"
                type="tel"
                value={profile.phone}
                placeholder="+91 90000 00000"
                onChange={(v) => setProfile({ ...profile, phone: v })}
              />
            </Card>

            {/* Organization — editable (frontend-only). */}
            <Card title="Organization" icon={<Building2 className="size-4" strokeWidth={1.75} />}>
              <Field
                label="Organization name"
                value={org.name}
                onChange={(v) => setOrg({ ...org, name: v })}
              />
              <Field
                label="Organization location"
                value={org.address}
                placeholder="e.g. Whitefield, Bengaluru, Karnataka"
                onChange={(v) => setOrg({ ...org, address: v })}
              />
              <Field
                label="GST/TAX ID"
                value={org.gst}
                placeholder="e.g. 29ABCDE1234F1Z5"
                onChange={(v) => setOrg({ ...org, gst: v })}
              />
            </Card>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {NOTIFICATION_ITEMS.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-[#131211] px-4 py-4"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D]">
                  <BellDot className="size-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-white">{item.label}</p>
                  <p className="mt-0.5 text-[12px] text-white/50">{item.desc}</p>
                </div>
                <Toggle
                  on={notifs[item.key]}
                  onClick={() => setNotifs({ ...notifs, [item.key]: !notifs[item.key] })}
                  label={item.label}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 animate-[fadeIn_0.12s_ease-out]"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setConfirmOpen(false); }}
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm save changes"
        >
          <div className="w-full max-w-[400px] rounded-2xl border border-white/[0.09] bg-[#141312] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
            <h3 className="font-[Canela,serif] text-[16px] font-bold text-white!">Save changes?</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
              This will update your profile, organization details, and notification
              preferences.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
                className="h-10 rounded-full border border-white/[0.09] px-5 text-[13px] font-semibold text-white/75 transition-colors hover:bg-white/[0.05] hover:text-white disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={doSave}
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {saving ? "Saving…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function TabButton({ active, onClick, icon, label }: {
  active: boolean; onClick: () => void; icon: React.ReactNode; label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-[34px] shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-3.5 text-[12px] sm:text-[12.5px] transition-colors cursor-pointer ${
        active
          ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60"
          : "text-white hover:bg-white/[0.05]"
      }`}
    >
      {icon} {label}
    </button>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#131211] px-5 pb-6 pt-5">
      <header className="flex items-center gap-3 pb-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D]">
          {icon}
        </span>
        <h2 className="font-[Canela,serif] text-[15px] font-bold text-white!">{title}</h2>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}

// Locked by default. The pencil unlocks the input for editing; the check locks it back.
function Field({
  label, value, onChange, placeholder, type = "text",
}: {
  label: string; value: string; onChange?: (v: string) => void;
  placeholder?: string; type?: string;
}) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setEditing(true);
    // Focus after the input becomes editable.
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] text-white/50">{label}</label>
      <div className="relative">
        <input
          ref={inputRef}
          type={type}
          value={value}
          placeholder={placeholder}
          readOnly={!editing}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={() => setEditing(false)}
          className={`h-11 w-full rounded-xl border pl-3.5 pr-10 text-[13px] outline-none transition-colors ${
            editing
              ? "border-[#C9A24D]/60 bg-[#1A1918] text-white placeholder:text-white/35 ring-4 ring-[#C9A24D]/10"
              : "cursor-default border-white/[0.07] bg-[#0F0E0D] text-white/85"
          }`}
        />
        <button
          type="button"
          // onMouseDown (not onClick) so it fires before the input's onBlur closes edit mode.
          onMouseDown={(e) => { e.preventDefault(); editing ? setEditing(false) : startEdit(); }}
          aria-label={editing ? `Done editing ${label}` : `Edit ${label}`}
          className={`absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg transition-colors cursor-pointer ${
            editing
              ? "text-[#C9A24D] hover:bg-[#C9A24D]/12"
              : "text-white/35 hover:bg-white/[0.06] hover:text-white/70"
          }`}
        >
          {editing ? <Check className="size-4" strokeWidth={2.5} /> : <Pencil className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors cursor-pointer ${
        on ? "bg-[#C9A24D]" : "bg-white/[0.14]"
      }`}
    >
      <span
        className={`block size-5 rounded-full bg-white shadow-sm transition-transform ${
          on ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}
