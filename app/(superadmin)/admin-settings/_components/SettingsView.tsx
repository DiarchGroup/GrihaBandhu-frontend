"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Pencil } from "lucide-react";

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
  { key: "paymentReminders", label: "Payment reminders", desc: "Get notified 3 days before an installment is due" },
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
        <div className="fixed top-5 right-5 z-[9999] flex items-center gap-2.5 rounded-lg border border-[#E8EAED] bg-white px-4 py-3 shadow-[0_16px_40px_-12px_rgba(17,17,17,0.18)]">
          <span className="grid size-5 place-items-center rounded-full bg-[#2B5D97]/10 text-[#2B5D97]">
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span className="text-[13px] font-semibold text-[#111111]">{toast}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-lg border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div>
          <h1 className="text-[28px] lg:text-[34px] font-extrabold tracking-tight text-[#111111] leading-none">
            Settings
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed mt-1.5">
            Manage your account, organization, and notification preferences.
          </p>
        </div>

        <button
          type="submit"
          className="h-11 rounded-lg bg-[#2B5D97] px-6 text-[13px] font-semibold text-white hover:bg-[#254F81] cursor-pointer transition-colors shrink-0"
        >
          Save Changes
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Profile — prefilled from the signed-in user, editable. */}
        <Card title="Profile">
          <Field
            label="Full Name"
            value={profile.fullName}
            onChange={(v) => setProfile({ ...profile, fullName: v })}
          />
          <Field
            label="Email"
            type="email"
            value={profile.email}
            placeholder="you@example.com"
            onChange={(v) => setProfile({ ...profile, email: v })}
          />
          <Field
            label="Phone"
            type="tel"
            value={profile.phone}
            placeholder="+91 90000 00000"
            onChange={(v) => setProfile({ ...profile, phone: v })}
          />
        </Card>

        {/* Organization — editable (frontend-only). */}
        <Card title="Organization">
          <Field
            label="Organization Name"
            value={org.name}
            onChange={(v) => setOrg({ ...org, name: v })}
          />
          <Field
            label="Registered Address"
            value={org.address}
            placeholder="e.g. Whitefield, Bengaluru, Karnataka"
            onChange={(v) => setOrg({ ...org, address: v })}
          />
          <Field
            label="GST / Tax ID"
            value={org.gst}
            placeholder="e.g. 29ABCDE1234F1Z5"
            onChange={(v) => setOrg({ ...org, gst: v })}
          />
        </Card>
      </div>

      {/* Notifications */}
      <div className="rounded-xl border border-[#E8EAED] bg-white shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <header className="border-b border-[#F0F1F3] px-6 py-4">
          <h2 className="text-[15px] font-bold text-[#111111]">Notifications</h2>
        </header>
        <div className="divide-y divide-[#F1F2F4]">
          {NOTIFICATION_ITEMS.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#111111]">{item.label}</p>
                <p className="mt-0.5 text-[12px] text-[#6B7280]">{item.desc}</p>
              </div>
              <Toggle
                on={notifs[item.key]}
                onClick={() => setNotifs({ ...notifs, [item.key]: !notifs[item.key] })}
                label={item.label}
              />
            </div>
          ))}
        </div>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setConfirmOpen(false); }}
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm save changes"
        >
          <div className="w-full max-w-[400px] rounded-xl bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5">
            <h3 className="text-[16px] font-bold text-[#111111]">Save changes?</h3>
            <p className="mt-1.5 text-[13px] text-[#6B7280] leading-relaxed">
              This will update your profile, organization details, and notification
              preferences.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
                className="h-10 rounded-lg border border-[#E8EAED] bg-white px-4 text-[13px] font-semibold text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-60 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={doSave}
                disabled={saving}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2B5D97] px-5 text-[13px] font-semibold text-white hover:bg-[#254F81] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors"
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

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="border-b border-[#F0F1F3] px-6 py-4">
        <h2 className="text-[15px] font-bold text-[#111111]">{title}</h2>
      </header>
      <div className="flex flex-col gap-4 px-6 py-5">{children}</div>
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
      <label className="text-[12px] font-semibold text-[#6B7280]">{label}</label>
      <div className="relative">
        <input
          ref={inputRef}
          type={type}
          value={value}
          placeholder={placeholder}
          readOnly={!editing}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={() => setEditing(false)}
          className={`h-11 w-full rounded-lg border pl-3.5 pr-10 text-[13px] outline-none transition-colors ${
            editing
              ? "border-[#2B5D97] bg-white text-[#111111] placeholder:text-[#9CA3AF] ring-4 ring-[#2B5D97]/10"
              : "border-[#E8EAED] bg-[#FAFBFC] text-[#6B7280] cursor-default"
          }`}
        />
        <button
          type="button"
          // onMouseDown (not onClick) so it fires before the input's onBlur closes edit mode.
          onMouseDown={(e) => { e.preventDefault(); editing ? setEditing(false) : startEdit(); }}
          aria-label={editing ? `Done editing ${label}` : `Edit ${label}`}
          className={`absolute right-2 top-1/2 -translate-y-1/2 grid size-7 place-items-center rounded-md transition-colors cursor-pointer ${
            editing
              ? "text-[#2B5D97] hover:bg-[#EEF3FA]"
              : "text-[#9CA3AF] hover:bg-[#F0F1F3] hover:text-[#374151]"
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
        on ? "bg-[#2B5D97]" : "bg-[#D1D5DB]"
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
